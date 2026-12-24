-- ============================================================================
-- DWD demo college — demo_* tables (additive only)
-- كل الجداول جديدة وبادئة demo_، ومفيش أي تعديل على أي جدول موجود.
-- العزل: كل صف تابع لكلية واحدة، والـRLS بيمنع أي مستخدم يشوف صف كلية تانية.
-- ============================================================================

create table if not exists demo_colleges (
  id         text primary key,
  name_ar    text not null,
  name_en    text,
  color      text,
  tagline    text
);

create table if not exists demo_programs (
  id         text primary key,
  college_id text not null references demo_colleges(id) on delete cascade,
  name_ar    text not null
);

create table if not exists demo_profiles (
  id         uuid primary key,
  full_name  text not null,
  role       text not null check (role in ('student','doctor','admin')),
  college_id text not null references demo_colleges(id),
  program_id text references demo_programs(id),
  level      int,
  student_no text,
  email      text,
  title      text,
  initials   text,
  color      text,
  gpa        numeric(3,2)
);

create table if not exists demo_courses (
  id         uuid primary key,
  college_id text not null references demo_colleges(id),
  code       text not null,
  name_ar    text not null,
  doctor_id  uuid references demo_profiles(id),
  credits    int default 3,
  level      int,
  room       text,
  day        text,
  slot       text
);

create table if not exists demo_enrollments (
  college_id text not null references demo_colleges(id),
  student_id uuid references demo_profiles(id) on delete cascade,
  course_id  uuid references demo_courses(id) on delete cascade,
  primary key (student_id, course_id)
);

create table if not exists demo_assignments (
  id         uuid primary key,
  college_id text not null references demo_colleges(id),
  course_id  uuid references demo_courses(id) on delete cascade,
  title      text not null,
  kind       text,
  due_at     timestamptz,
  max_score  int default 20
);

create table if not exists demo_submissions (
  id            uuid primary key,
  college_id    text not null references demo_colleges(id),
  assignment_id uuid references demo_assignments(id) on delete cascade,
  student_id    uuid references demo_profiles(id) on delete cascade,
  score         numeric(5,1),
  status        text default 'تم التسليم',
  submitted_at  timestamptz default now(),
  unique (assignment_id, student_id)
);

create table if not exists demo_sessions (
  id           uuid primary key,
  college_id   text not null references demo_colleges(id),
  course_id    uuid references demo_courses(id) on delete cascade,
  session_date date not null,
  opens_at     timestamptz,
  closes_at    timestamptz,
  radius_m     int default 150
);

create table if not exists demo_attendance (
  college_id text not null references demo_colleges(id),
  session_id uuid references demo_sessions(id) on delete cascade,
  student_id uuid references demo_profiles(id) on delete cascade,
  status     text not null default 'حاضر',
  distance_m int,
  checked_at timestamptz default now(),
  primary key (session_id, student_id)
);

create table if not exists demo_announcements (
  id         uuid primary key,
  college_id text references demo_colleges(id),
  title      text not null,
  body       text,
  created_at timestamptz default now()
);

-- ------------------------------------------------------------------ helpers
create or replace function demo_current_college() returns text
language sql stable security definer set search_path = public as $$
  select college_id from demo_profiles where id = auth.uid()
$$;

create or replace function demo_current_role() returns text
language sql stable security definer set search_path = public as $$
  select role from demo_profiles where id = auth.uid()
$$;

create or replace function demo_is_my_course(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from demo_courses where id = p_course and doctor_id = auth.uid())
$$;

-- ------------------------------------------------------------------ RLS
alter table demo_colleges      enable row level security;
alter table demo_programs      enable row level security;
alter table demo_profiles      enable row level security;
alter table demo_courses       enable row level security;
alter table demo_enrollments   enable row level security;
alter table demo_assignments   enable row level security;
alter table demo_submissions   enable row level security;
alter table demo_sessions      enable row level security;
alter table demo_attendance    enable row level security;
alter table demo_announcements enable row level security;

drop policy if exists demo_colleges_read on demo_colleges;
create policy demo_colleges_read on demo_colleges for select using (true);

drop policy if exists demo_programs_read on demo_programs;
create policy demo_programs_read on demo_programs for select using (true);

drop policy if exists demo_profiles_read on demo_profiles;
create policy demo_profiles_read on demo_profiles for select to authenticated
using (
  college_id = demo_current_college()
  and (
    id = auth.uid()
    or (demo_current_role() = 'doctor' and exists (
          select 1 from demo_enrollments e join demo_courses c on c.id = e.course_id
          where e.student_id = demo_profiles.id and c.doctor_id = auth.uid()))
    or demo_current_role() = 'admin'
  )
);

drop policy if exists demo_profiles_update_self on demo_profiles;
create policy demo_profiles_update_self on demo_profiles for update to authenticated
using (id = auth.uid() and college_id = demo_current_college())
with check (id = auth.uid() and college_id = demo_current_college());

drop policy if exists demo_courses_read on demo_courses;
create policy demo_courses_read on demo_courses for select to authenticated
using (college_id = demo_current_college());

drop policy if exists demo_courses_write on demo_courses;
create policy demo_courses_write on demo_courses for all to authenticated
using (college_id = demo_current_college() and doctor_id = auth.uid())
with check (college_id = demo_current_college() and doctor_id = auth.uid());

drop policy if exists demo_enroll_read on demo_enrollments;
create policy demo_enroll_read on demo_enrollments for select to authenticated
using (
  college_id = demo_current_college()
  and (student_id = auth.uid() or demo_is_my_course(course_id) or demo_current_role() = 'admin')
);

drop policy if exists demo_assign_read on demo_assignments;
create policy demo_assign_read on demo_assignments for select to authenticated
using (
  college_id = demo_current_college()
  and (exists (select 1 from demo_enrollments e where e.course_id = demo_assignments.course_id and e.student_id = auth.uid())
       or demo_is_my_course(course_id) or demo_current_role() = 'admin')
);

drop policy if exists demo_assign_write on demo_assignments;
create policy demo_assign_write on demo_assignments for all to authenticated
using (college_id = demo_current_college() and demo_is_my_course(course_id))
with check (college_id = demo_current_college() and demo_is_my_course(course_id));

drop policy if exists demo_subs_read on demo_submissions;
create policy demo_subs_read on demo_submissions for select to authenticated
using (
  college_id = demo_current_college()
  and (student_id = auth.uid()
       or exists (select 1 from demo_assignments a where a.id = demo_submissions.assignment_id and demo_is_my_course(a.course_id))
       or demo_current_role() = 'admin')
);

drop policy if exists demo_subs_student_insert on demo_submissions;
create policy demo_subs_student_insert on demo_submissions for insert to authenticated
with check (college_id = demo_current_college() and student_id = auth.uid());

drop policy if exists demo_subs_doctor_update on demo_submissions;
create policy demo_subs_doctor_update on demo_submissions for update to authenticated
using (college_id = demo_current_college()
       and exists (select 1 from demo_assignments a where a.id = demo_submissions.assignment_id and demo_is_my_course(a.course_id)));

drop policy if exists demo_sessions_read on demo_sessions;
create policy demo_sessions_read on demo_sessions for select to authenticated
using (
  college_id = demo_current_college()
  and (exists (select 1 from demo_enrollments e where e.course_id = demo_sessions.course_id and e.student_id = auth.uid())
       or demo_is_my_course(course_id) or demo_current_role() = 'admin')
);

drop policy if exists demo_sessions_write on demo_sessions;
create policy demo_sessions_write on demo_sessions for all to authenticated
using (college_id = demo_current_college() and demo_is_my_course(course_id))
with check (college_id = demo_current_college() and demo_is_my_course(course_id));

drop policy if exists demo_att_read on demo_attendance;
create policy demo_att_read on demo_attendance for select to authenticated
using (
  college_id = demo_current_college()
  and (student_id = auth.uid()
       or exists (select 1 from demo_sessions s where s.id = demo_attendance.session_id and demo_is_my_course(s.course_id))
       or demo_current_role() = 'admin')
);

drop policy if exists demo_att_student_insert on demo_attendance;
create policy demo_att_student_insert on demo_attendance for insert to authenticated
with check (
  college_id = demo_current_college()
  and student_id = auth.uid()
  and exists (select 1 from demo_sessions s
              where s.id = demo_attendance.session_id
                and now() between s.opens_at and s.closes_at
                and exists (select 1 from demo_enrollments e where e.course_id = s.course_id and e.student_id = auth.uid()))
);

drop policy if exists demo_ann_read on demo_announcements;
create policy demo_ann_read on demo_announcements for select using (
  college_id is null or college_id = demo_current_college()
);

drop policy if exists demo_ann_write on demo_announcements;
create policy demo_ann_write on demo_announcements for all to authenticated
using (college_id = demo_current_college() and demo_current_role() in ('doctor','admin'))
with check (college_id = demo_current_college() and demo_current_role() in ('doctor','admin'));

create index if not exists idx_demo_courses_college on demo_courses(college_id);
create index if not exists idx_demo_enroll_student  on demo_enrollments(student_id);
create index if not exists idx_demo_enroll_course   on demo_enrollments(course_id);
create index if not exists idx_demo_assign_course   on demo_assignments(course_id);
create index if not exists idx_demo_subs_student    on demo_submissions(student_id);
create index if not exists idx_demo_att_student     on demo_attendance(student_id);
