-- ============================================================================
-- طبقة الجهات (tenants) فوق جداول demo_*
-- كل جهة (جامعة/كلية) ليها صفوفها، والـRLS بيمنع أي مستخدم من جهة يشوف صف
-- تابع لجهة تانية — حتى لو حاول يفلتر بـcollege_id بتاعها.
-- ============================================================================

create table if not exists demo_tenants (
  id        text primary key,
  name_ar   text not null,
  name_en   text,
  domain    text,
  color     text,
  is_demo   boolean not null default true
);

insert into demo_tenants (id, name_ar, name_en, domain, color, is_demo) values
  ('dwd', 'كلية DWD', 'DWD College', 'dwd.magixa.xyz', '#6C8CFF', true)
on conflict (id) do nothing;

-- عمود الجهة على كل جدول
alter table demo_colleges      add column if not exists tenant_id text;
alter table demo_programs      add column if not exists tenant_id text;
alter table demo_profiles      add column if not exists tenant_id text;
alter table demo_courses       add column if not exists tenant_id text;
alter table demo_enrollments   add column if not exists tenant_id text;
alter table demo_assignments   add column if not exists tenant_id text;
alter table demo_submissions   add column if not exists tenant_id text;
alter table demo_sessions      add column if not exists tenant_id text;
alter table demo_attendance    add column if not exists tenant_id text;
alter table demo_announcements add column if not exists tenant_id text;

-- كل الداتا الحالية تبع جهة DWD
update demo_colleges      set tenant_id = 'dwd' where tenant_id is null;
update demo_programs      set tenant_id = 'dwd' where tenant_id is null;
update demo_profiles      set tenant_id = 'dwd' where tenant_id is null;
update demo_courses       set tenant_id = 'dwd' where tenant_id is null;
update demo_enrollments   set tenant_id = 'dwd' where tenant_id is null;
update demo_assignments   set tenant_id = 'dwd' where tenant_id is null;
update demo_submissions   set tenant_id = 'dwd' where tenant_id is null;
update demo_sessions      set tenant_id = 'dwd' where tenant_id is null;
update demo_attendance    set tenant_id = 'dwd' where tenant_id is null;
update demo_announcements set tenant_id = 'dwd' where tenant_id is null;

-- ------------------------------------------------------------------ helpers
create or replace function demo_current_tenant() returns text
language sql stable security definer set search_path = public as $$
  select tenant_id from demo_profiles where id = auth.uid()
$$;

-- ------------------------------------------------------------------ policies
-- كل سياسة بقت بتشترط الجهة + الكلية
drop policy if exists demo_colleges_read on demo_colleges;
create policy demo_colleges_read on demo_colleges for select using (true);

drop policy if exists demo_programs_read on demo_programs;
create policy demo_programs_read on demo_programs for select using (true);

drop policy if exists demo_profiles_read on demo_profiles;
create policy demo_profiles_read on demo_profiles for select to authenticated
using (
  tenant_id = demo_current_tenant()
  and college_id = demo_current_college()
  and (
    id = auth.uid()
    or role = 'doctor'
    or demo_current_role() = 'admin'
    or (demo_current_role() = 'doctor' and exists (
          select 1 from demo_enrollments e join demo_courses c on c.id = e.course_id
          where e.student_id = demo_profiles.id and c.doctor_id = auth.uid()))
  )
);

drop policy if exists demo_courses_read on demo_courses;
create policy demo_courses_read on demo_courses for select to authenticated
using (tenant_id = demo_current_tenant() and college_id = demo_current_college());

drop policy if exists demo_enroll_read on demo_enrollments;
create policy demo_enroll_read on demo_enrollments for select to authenticated
using (
  tenant_id = demo_current_tenant()
  and college_id = demo_current_college()
  and (student_id = auth.uid() or demo_is_my_course(course_id) or demo_current_role() = 'admin')
);

drop policy if exists demo_assign_read on demo_assignments;
create policy demo_assign_read on demo_assignments for select to authenticated
using (
  tenant_id = demo_current_tenant()
  and college_id = demo_current_college()
  and (exists (select 1 from demo_enrollments e where e.course_id = demo_assignments.course_id and e.student_id = auth.uid())
       or demo_is_my_course(course_id) or demo_current_role() = 'admin')
);

drop policy if exists demo_subs_read on demo_submissions;
create policy demo_subs_read on demo_submissions for select to authenticated
using (
  tenant_id = demo_current_tenant()
  and college_id = demo_current_college()
  and (student_id = auth.uid()
       or exists (select 1 from demo_assignments a where a.id = demo_submissions.assignment_id and demo_is_my_course(a.course_id))
       or demo_current_role() = 'admin')
);

drop policy if exists demo_sessions_read on demo_sessions;
create policy demo_sessions_read on demo_sessions for select to authenticated
using (
  tenant_id = demo_current_tenant()
  and college_id = demo_current_college()
  and (exists (select 1 from demo_enrollments e where e.course_id = demo_sessions.course_id and e.student_id = auth.uid())
       or demo_is_my_course(course_id) or demo_current_role() = 'admin')
);

drop policy if exists demo_att_read on demo_attendance;
create policy demo_att_read on demo_attendance for select to authenticated
using (
  tenant_id = demo_current_tenant()
  and college_id = demo_current_college()
  and (student_id = auth.uid()
       or exists (select 1 from demo_sessions s where s.id = demo_attendance.session_id and demo_is_my_course(s.course_id))
       or demo_current_role() = 'admin')
);

drop policy if exists demo_ann_read on demo_announcements;
create policy demo_ann_read on demo_announcements for select using (
  college_id is null or (tenant_id = demo_current_tenant() and college_id = demo_current_college())
);

create index if not exists idx_demo_profiles_tenant on demo_profiles(tenant_id, college_id);
create index if not exists idx_demo_courses_tenant  on demo_courses(tenant_id, college_id);
