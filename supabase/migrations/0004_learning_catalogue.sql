-- =============================================================================
-- AGAC INTELLIGENCE — Phase 4 (cont.): AGAC Formation learning catalogue
-- Courses and their modules follow the same editorial model as other content
-- (draft → pending_validation → published → archived; only admins publish;
-- editor changes to published content go back to review).
-- Learners enrol in open, published courses and record their own progress.
-- Self-recorded progress is NOT a certificate: certificates are out of scope here
-- and will only be issued against verified completion requirements.
-- Tested by scripts/test-db.mjs.
-- =============================================================================

create type course_level as enum ('introductory', 'intermediate', 'advanced');
create type course_format as enum ('self_paced', 'cohort', 'in_person', 'hybrid');

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title_fr text not null default '' check (char_length(title_fr) <= 200),
  title_en text not null default '' check (char_length(title_en) <= 200),
  summary_fr text check (char_length(summary_fr) <= 400),
  summary_en text check (char_length(summary_en) <= 400),
  description_fr text not null default '' check (char_length(description_fr) <= 50000),
  description_en text not null default '' check (char_length(description_en) <= 50000),
  prerequisites_fr text check (char_length(prerequisites_fr) <= 2000),
  prerequisites_en text check (char_length(prerequisites_en) <= 2000),
  level course_level not null default 'introductory',
  format course_format not null default 'self_paced',
  duration_hours numeric(5,1) check (duration_hours is null or duration_hours > 0),
  languages text[] not null default '{fr}',          -- teaching language(s), ISO 639-1
  themes text[] not null default '{}',
  enrolment_open boolean not null default false,
  external_url text check (external_url is null or external_url ~ '^https://'),
  status editorial_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  validated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (title_fr <> '' or title_en <> '')
);

create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  position int not null default 1 check (position > 0),
  title_fr text not null default '' check (char_length(title_fr) <= 200),
  title_en text not null default '' check (char_length(title_en) <= 200),
  body_fr text not null default '' check (char_length(body_fr) <= 100000),
  body_en text not null default '' check (char_length(body_en) <= 100000),
  resource_url text check (resource_url is null or resource_url ~ '^https://'),
  duration_minutes int check (duration_minutes is null or duration_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (title_fr <> '' or title_en <> '')
);
create index course_modules_course_idx on public.course_modules (course_id, position);

-- A course goes public only when complete in BOTH languages and with a syllabus.
-- SECURITY INVOKER: the module count is read with the publishing admin's rights.
create or replace function public.guard_course_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if trim(new.title_fr) = '' or trim(new.title_en) = '' then raise exception 'Cannot publish: French and English titles are required'; end if;
    if coalesce(trim(new.summary_fr), '') = '' or coalesce(trim(new.summary_en), '') = '' then raise exception 'Cannot publish: French and English summaries are required'; end if;
    if new.duration_hours is null then raise exception 'Cannot publish: duration is required'; end if;
    if cardinality(new.languages) = 0 then raise exception 'Cannot publish: teaching language is required'; end if;
    if cardinality(new.themes) = 0 then raise exception 'Cannot publish: at least one theme is required'; end if;
    if not exists (select 1 from public.course_modules m where m.course_id = new.id) then
      raise exception 'Cannot publish: the course needs at least one module';
    end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.published_at := coalesce(new.published_at, now());
      new.validated_by := auth.uid();
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger courses_publish_guard before insert or update on public.courses
  for each row execute function public.guard_course_publish();
create trigger courses_admin_publish before insert or update on public.courses
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.courses
  for each row execute function public.audit_row();

-- Non-admin changes to a published course's modules send the course back to review.
create or replace function public.module_requires_review() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.is_end_user() and not public.has_role('admin') then
    update public.courses set status = 'pending_validation'
     where id = coalesce(new.course_id, old.course_id) and status = 'published';
  end if;
  if tg_op <> 'DELETE' then new.updated_at := now(); end if;
  return coalesce(new, old);
end $$;
create trigger module_review before insert or update or delete on public.course_modules
  for each row execute function public.module_requires_review();
create trigger audit after insert or update or delete on public.course_modules
  for each row execute function public.audit_row();

alter table public.courses enable row level security;
create policy courses_public_read on public.courses for select using (status = 'published');
create policy courses_staff_read on public.courses for select to authenticated using (public.is_staff());
create policy courses_staff_insert on public.courses for insert to authenticated with check (public.is_staff());
create policy courses_staff_update on public.courses for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy courses_admin_delete on public.courses for delete to authenticated using (public.has_role('admin'));

alter table public.course_modules enable row level security;
-- Course content is open access once the course is published (low-bandwidth, no paywall).
create policy modules_public_read on public.course_modules for select
  using (exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy modules_staff_read on public.course_modules for select to authenticated using (public.is_staff());
create policy modules_staff_write on public.course_modules for insert to authenticated with check (public.is_staff());
create policy modules_staff_update on public.course_modules for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy modules_staff_delete on public.course_modules for delete to authenticated using (public.is_staff());

-- ---------- Enrolments and self-recorded progress -----------------------------
-- Personal learning data: visible to the learner and to administrators only,
-- deleted with the account (on delete cascade), and not copied to the audit log.
create table public.enrolments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);
alter table public.enrolments enable row level security;
create policy enrol_own_read on public.enrolments for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));
-- Enrolment requires a published course with enrolment open (checked here, not in the UI).
create policy enrol_own_insert on public.enrolments for insert to authenticated
  with check (user_id = auth.uid() and exists (
    select 1 from public.courses c where c.id = course_id and c.status = 'published' and c.enrolment_open));
create policy enrol_own_delete on public.enrolments for delete to authenticated using (user_id = auth.uid());
-- No UPDATE policy: an enrolment cannot be moved to another user or course.

create table public.module_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  module_id uuid not null references public.course_modules(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, module_id)
);
alter table public.module_progress enable row level security;
create policy progress_own_read on public.module_progress for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));
create policy progress_own_insert on public.module_progress for insert to authenticated
  with check (user_id = auth.uid() and exists (
    select 1 from public.course_modules m join public.enrolments e on e.course_id = m.course_id
    where m.id = module_id and e.user_id = auth.uid()));
create policy progress_own_delete on public.module_progress for delete to authenticated using (user_id = auth.uid());

-- Unenrolling also clears that course's progress.
create or replace function public.clear_progress_on_unenrol() returns trigger
language plpgsql set search_path = public as $$
begin
  delete from public.module_progress p using public.course_modules m
   where p.module_id = m.id and m.course_id = old.course_id and p.user_id = old.user_id;
  return old;
end $$;
create trigger enrolment_cleanup after delete on public.enrolments
  for each row execute function public.clear_progress_on_unenrol();
