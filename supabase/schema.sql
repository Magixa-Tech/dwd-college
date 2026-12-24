-- ============================================================================
-- DWD — schema متعدد الكليات (multi-tenant)
-- كل كلية tenant مستقل، والـRLS بيمنع أي مستخدم يشوف صف مش تابع لكلّيته.
-- كل البيانات تجريبية.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------ tenant
create table if not exists colleges (
  id          text primary key,          -- computing | engineering | business
  name_ar     text not null,
  name_en     text,
  color       text,
  tagline     text,
  created_at  timestamptz not null default now()
);

create table if not exists programs (
  id          text primary key,
  college_id  text not null references colleges(id) on delete cascade,
  name_ar     text not null
);

-- ------------------------------------------------------------------ people
create table if not exists profiles (
  id          uuid primary key,                 -- = auth.users.id
  full_name   text not null,
  role        text not null check (role in ('student','doctor','admin')),
  college_id  text not null references colleges(id),   -- الـtenant بتاع المستخدم
  program_id  text references programs(id),
  level       int,
  student_no  text,
  email       text,
  title       text,
  initials    text,
  color       text,
  gpa         numeric(3,2),
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------------ courses
create table if not exists courses (
  id          uuid primary key,
  college_id  text not null references colleges(id),
  code        text not null,
  name_ar     text not null,
  doctor_id   uuid references profiles(id),
  credits     int default 3,
  level       int,
  room        text,
  day         text,
  slot        text
);

create table if not exists enrollments (
  college_id  text not null references colleges(id),
  student_id  uuid references profiles(id) on delete cascade,
  course_id   uuid references courses(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (student_id, course_id)
);

create table if not exists assignments (
  id          uuid primary key,
  college_id  text not null references colleges(id),
  course_id   uuid references courses(id) on delete cascade,
  title       text not null,
  kind        text,
  due_at      timestamptz,
  max_score   int default 20,
  created_at  timestamptz not null default now()
);

create table if not exists submissions (
  id            uuid primary key,
  college_id    text not null references colleges(id),
  assignment_id uuid references assignments(id) on delete cascade,
  student_id    uuid references profiles(id) on delete cascade,
  score         numeric(5,1),
  status        text default 'تم التسليم',
  submitted_at  timestamptz default now(),
  unique (assignment_id, student_id)
);

create table if not exists attendance_sessions (
  id            uuid primary key,
  college_id    text not null references colleges(id),
  course_id     uuid references courses(id) on delete cascade,
  session_date  date not null,
  opens_at      timestamptz,
  closes_at     timestamptz,
  radius_m      int default 150,
  created_at    timestamptz not null default now()
);

create table if not exists attendance_records (
  college_id  text not null references colleges(id),
  session_id  uuid references attendance_sessions(id) on delete cascade,
  student_id  uuid references profiles(id) on delete cascade,
  status      text not null default 'حاضر',
  distance_m  int,
  checked_at  timestamptz default now(),
  primary key (session_id, student_id)
);

create table if not exists announcements (
  id          uuid primary key,
  college_id  text references colleges(id),   -- null = إعلان لكل الكليات
  title       text not null,
  body        text,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------------ helpers
-- كلية المستخدم الحالي — الأساس اللي كل سياسة عزل بتقارن بيه
create or replace function current_college() returns text
language sql stable security definer set search_path = public as $$
  select college_id from profiles where id = auth.uid()
$$;

create or replace function current_role_name() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

-- هل المادة دي بتاعتي كدكتور؟
create or replace function is_my_course(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from courses where id = p_course and doctor_id = auth.uid())
$$;

-- هل الطالب مسجّل في المادة دي؟
create or replace function is_my_enrollment(p_course uuid, p_student uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from enrollments where course_id = p_course and student_id = p_student)
$$;

-- ------------------------------------------------------------------ RLS
alter table colleges            enable row level security;
alter table programs            enable row level security;
alter table profiles            enable row level security;
alter table courses             enable row level security;
alter table enrollments         enable row level security;
alter table assignments         enable row level security;
alter table submissions         enable row level security;
alter table attendance_sessions enable row level security;
alter table attendance_records  enable row level security;
alter table announcements       enable row level security;

-- الكتالوج العام: بيتقرأ من صفحات التسويق (أسماء كليات وبرامج بس، مفيش بيانات شخصية)
drop policy if exists colleges_read on colleges;
create policy colleges_read on colleges for select using (true);

drop policy if exists programs_read on programs;
create policy programs_read on programs for select using (true);

-- profiles: المستخدم يشوف نفسه، والدكتور يشوف طلبة مواده، وكلهم في نفس الكلية
drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select to authenticated
using (
  college_id = current_college()
  and (
    id = auth.uid()
    or current_role_name() = 'doctor'
       and exists (
         select 1 from enrollments e join courses c on c.id = e.course_id
         where e.student_id = profiles.id and c.doctor_id = auth.uid()
       )
    or current_role_name() = 'admin'
  )
);

drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles for update to authenticated
using (id = auth.uid() and college_id = current_college())
with check (id = auth.uid() and college_id = current_college());

-- courses: كل كلية بتشوف موادها
drop policy if exists courses_read on courses;
create policy courses_read on courses for select to authenticated
using (college_id = current_college());

drop policy if exists courses_write on courses;
create policy courses_write on courses for all to authenticated
using (college_id = current_college() and doctor_id = auth.uid())
with check (college_id = current_college() and doctor_id = auth.uid());

-- enrollments
drop policy if exists enroll_read on enrollments;
create policy enroll_read on enrollments for select to authenticated
using (
  college_id = current_college()
  and (student_id = auth.uid() or is_my_course(course_id) or current_role_name() = 'admin')
);

-- assignments
drop policy if exists assign_read on assignments;
create policy assign_read on assignments for select to authenticated
using (
  college_id = current_college()
  and (is_my_enrollment(course_id, auth.uid()) or is_my_course(course_id) or current_role_name() = 'admin')
);

drop policy if exists assign_write on assignments;
create policy assign_write on assignments for all to authenticated
using (college_id = current_college() and is_my_course(course_id))
with check (college_id = current_college() and is_my_course(course_id));

-- submissions
drop policy if exists subs_read on submissions;
create policy subs_read on submissions for select to authenticated
using (
  college_id = current_college()
  and (
    student_id = auth.uid()
    or exists (select 1 from assignments a where a.id = submissions.assignment_id and is_my_course(a.course_id))
    or current_role_name() = 'admin'
  )
);

drop policy if exists subs_student_insert on submissions;
create policy subs_student_insert on submissions for insert to authenticated
with check (college_id = current_college() and student_id = auth.uid());

drop policy if exists subs_doctor_update on submissions;
create policy subs_doctor_update on submissions for update to authenticated
using (
  college_id = current_college()
  and exists (select 1 from assignments a where a.id = submissions.assignment_id and is_my_course(a.course_id))
);

-- attendance sessions
drop policy if exists sessions_read on attendance_sessions;
create policy sessions_read on attendance_sessions for select to authenticated
using (
  college_id = current_college()
  and (is_my_enrollment(course_id, auth.uid()) or is_my_course(course_id) or current_role_name() = 'admin')
);

drop policy if exists sessions_write on attendance_sessions;
create policy sessions_write on attendance_sessions for all to authenticated
using (college_id = current_college() and is_my_course(course_id))
with check (college_id = current_college() and is_my_course(course_id));

-- attendance records
drop policy if exists att_read on attendance_records;
create policy att_read on attendance_records for select to authenticated
using (
  college_id = current_college()
  and (
    student_id = auth.uid()
    or exists (
      select 1 from attendance_sessions s
      where s.id = attendance_records.session_id and is_my_course(s.course_id)
    )
    or current_role_name() = 'admin'
  )
);

-- الطالب يسجّل حضوره هو بس، وفي جلسة مفتوحة ومسجّل فيها
drop policy if exists att_student_insert on attendance_records;
create policy att_student_insert on attendance_records for insert to authenticated
with check (
  college_id = current_college()
  and student_id = auth.uid()
  and exists (
    select 1 from attendance_sessions s
    where s.id = attendance_records.session_id
      and now() between s.opens_at and s.closes_at
      and is_my_enrollment(s.course_id, auth.uid())
  )
);

drop policy if exists att_doctor_update on attendance_records;
create policy att_doctor_update on attendance_records for update to authenticated
using (
  college_id = current_college()
  and exists (
    select 1 from attendance_sessions s
    where s.id = attendance_records.session_id and is_my_course(s.course_id)
  )
);

-- announcements: إعلانات كليتي + الإعلانات العامة
drop policy if exists ann_read on announcements;
create policy ann_read on announcements for select using (
  college_id is null or college_id = current_college()
);

drop policy if exists ann_write on announcements;
create policy ann_write on announcements for all to authenticated
using (college_id = current_college() and current_role_name() in ('doctor','admin'))
with check (college_id = current_college() and current_role_name() in ('doctor','admin'));

-- ------------------------------------------------------------------ indexes
create index if not exists idx_courses_college   on courses(college_id);
create index if not exists idx_enroll_course     on enrollments(course_id);
create index if not exists idx_enroll_student    on enrollments(student_id);
create index if not exists idx_assign_course     on assignments(course_id);
create index if not exists idx_subs_student      on submissions(student_id);
create index if not exists idx_sessions_course   on attendance_sessions(course_id);
create index if not exists idx_records_student   on attendance_records(student_id);
