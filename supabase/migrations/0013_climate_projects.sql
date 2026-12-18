-- 0013 — AGAC Climate Solutions Lab: Youth Climate Solutions Tracker.
--
-- NON-DESTRUCTIVE: creates two enums and one new table. No existing table, row,
-- view or function is changed.
--
-- Integrity rules from the brief:
--  * Distinguish proposed, active and completed projects, and keep the project's
--    own reporting apart from independently verified results.
--  * Never display unverified impact figures as established results: the
--    "verified results" text can only be published when an independent
--    organisation, a date and a public https evidence page are recorded.
--  * No personal contact data is stored: the project is identified by its team or
--    organisation name and, optionally, the team's own public https page.
--  * A project is published only with the team's recorded agreement, by an
--    administrator.

create type project_stage as enum ('proposed', 'active', 'completed');
create type project_verification as enum ('self_reported', 'independently_verified');

create table public.climate_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title_fr text not null default '' check (char_length(title_fr) <= 200),
  title_en text not null default '' check (char_length(title_en) <= 200),
  title_ar text check (char_length(title_ar) <= 200),
  summary_fr text check (char_length(summary_fr) <= 800),
  summary_en text check (char_length(summary_en) <= 800),
  summary_ar text check (char_length(summary_ar) <= 800),
  team_name text not null default '' check (char_length(team_name) <= 200),     -- team or organisation, never a private person's contact
  project_url text check (project_url is null or project_url ~ '^https://'),    -- the team's own public page, optional
  country text check (country is null or char_length(country) <= 40),          -- key from the site's geography list (ISO alpha-2 or region)
  location text check (char_length(location) <= 120),                         -- city or province, free text
  themes text[] not null default '{}',
  stage project_stage not null default 'proposed',
  started_on date,
  ended_on date,
  expected_outcomes_fr text check (char_length(expected_outcomes_fr) <= 2000), -- what the team intends, never presented as a result
  expected_outcomes_en text check (char_length(expected_outcomes_en) <= 2000),
  expected_outcomes_ar text check (char_length(expected_outcomes_ar) <= 2000),
  verification project_verification not null default 'self_reported',
  verified_by text check (char_length(verified_by) <= 200),                    -- the independent organisation that checked the results
  verified_on date,
  evidence_url text check (evidence_url is null or evidence_url ~ '^https://'),
  verified_results_fr text check (char_length(verified_results_fr) <= 2000),
  verified_results_en text check (char_length(verified_results_en) <= 2000),
  verified_results_ar text check (char_length(verified_results_ar) <= 2000),
  consent_on date,                                                             -- date the team agreed to this public listing
  status editorial_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  validated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ended_on is null or started_on is null or ended_on >= started_on)
);
create index climate_projects_public_idx on public.climate_projects (status, stage);

create or replace function public.guard_climate_project_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if trim(new.title_fr) = '' or trim(new.title_en) = '' then raise exception 'Cannot publish: French and English titles are required'; end if;
    if coalesce(trim(new.summary_fr), '') = '' or coalesce(trim(new.summary_en), '') = '' then raise exception 'Cannot publish: French and English summaries are required'; end if;
    if trim(new.team_name) = '' then raise exception 'Cannot publish: the project team or organisation is required'; end if;
    if coalesce(trim(new.country), '') = '' then raise exception 'Cannot publish: the country or region is required'; end if;
    if cardinality(new.themes) = 0 then raise exception 'Cannot publish: at least one theme is required'; end if;
    if new.stage = 'completed' and new.ended_on is null then raise exception 'Cannot publish: a completed project needs its end date'; end if;
    if new.stage = 'proposed' and new.ended_on is not null then raise exception 'Cannot publish: a proposed project cannot have an end date'; end if;
    if new.consent_on is null or new.consent_on > current_date then
      raise exception 'Cannot publish: record the date the project team agreed to the listing';
    end if;
    if new.verification = 'independently_verified' then
      if coalesce(trim(new.verified_by), '') = '' or new.evidence_url is null or new.verified_on is null or new.verified_on > current_date then
        raise exception 'Cannot publish: independent verification needs the verifying organisation, a past date and an https evidence page';
      end if;
      if new.stage = 'proposed' then raise exception 'Cannot publish: a proposed project has no results to verify'; end if;
    end if;
    if new.verification <> 'independently_verified'
       and coalesce(trim(new.verified_results_fr), '') || coalesce(trim(new.verified_results_en), '') || coalesce(trim(new.verified_results_ar), '') <> '' then
      raise exception 'Cannot publish: results can only be shown once they are independently verified';
    end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.published_at := coalesce(new.published_at, now());
      new.validated_by := auth.uid();
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger climate_projects_publish_guard before insert or update on public.climate_projects
  for each row execute function public.guard_climate_project_publish();
create trigger climate_projects_admin_publish before insert or update on public.climate_projects
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.climate_projects
  for each row execute function public.audit_row();

alter table public.climate_projects enable row level security;
create policy projects_public_read on public.climate_projects for select using (status = 'published');
create policy projects_staff_read on public.climate_projects for select to authenticated using (public.is_staff());
create policy projects_staff_insert on public.climate_projects for insert to authenticated with check (public.is_staff());
create policy projects_staff_update on public.climate_projects for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy projects_admin_delete on public.climate_projects for delete to authenticated using (public.has_role('admin'));
