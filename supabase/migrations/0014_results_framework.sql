-- 0014 — Results framework (monitoring and evaluation).
--
-- NON-DESTRUCTIVE: creates three enums and one new table. No existing table, row,
-- view or function is changed.
--
-- One row per indicator, with the fields a results framework needs: level
-- (output, outcome, impact), definition, unit, calculation and means of
-- verification, data source, frequency, the team responsible, baseline, target,
-- latest value and its period.
--
-- Integrity rules:
--  * A target is published only once it is validated: the body that validated
--    it and a past date are recorded. Without that, the site says "to be set".
--  * A baseline or a value is published only with its source and period.
--  * An outcome or impact value is published only when independently verified
--    (organisation, past date, public https evidence). An output value (an
--    activity count) may be published as "declared", and is labelled as such.
--  * The responsible party is a team or a function, never a private person's
--    contact details.
--  * Only administrators publish; every change is audited.

create type results_level as enum ('output', 'outcome', 'impact');
create type results_value_status as enum ('declared', 'verified');
create type results_frequency as enum ('per_edition', 'annual', 'semiannual', 'quarterly');

create table public.results_indicators (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Za-z0-9]+([.-][A-Za-z0-9]+)*$' and char_length(code) <= 20),
  level results_level not null default 'output',
  display_order int not null default 0,
  name_fr text not null default '' check (char_length(name_fr) <= 200),
  name_en text not null default '' check (char_length(name_en) <= 200),
  name_ar text check (char_length(name_ar) <= 200),
  definition_fr text check (char_length(definition_fr) <= 1200),
  definition_en text check (char_length(definition_en) <= 1200),
  definition_ar text check (char_length(definition_ar) <= 1200),
  unit_fr text check (char_length(unit_fr) <= 60),
  unit_en text check (char_length(unit_en) <= 60),
  unit_ar text check (char_length(unit_ar) <= 60),
  method_fr text check (char_length(method_fr) <= 1200),                      -- calculation and means of verification
  method_en text check (char_length(method_en) <= 1200),
  method_ar text check (char_length(method_ar) <= 1200),
  data_source text check (char_length(data_source) <= 300),
  frequency results_frequency,
  owner text check (char_length(owner) <= 200 and position('@' in owner) = 0), -- a team or a function, never a person's contact
  baseline_value numeric,
  baseline_year int check (baseline_year between 2000 and 2100),
  baseline_source text check (char_length(baseline_source) <= 300),
  target_value numeric,
  target_year int check (target_year between 2000 and 2100),
  target_validated_by text check (char_length(target_validated_by) <= 200),  -- the ISEC CHAD body that validated the target
  target_validated_on date,
  latest_value numeric,
  value_period_start date,
  value_period_end date,
  value_status results_value_status,
  value_source text check (char_length(value_source) <= 300),
  verified_by text check (char_length(verified_by) <= 200),
  verified_on date,
  evidence_url text check (evidence_url is null or evidence_url ~ '^https://'),
  status editorial_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  validated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (value_period_end is null or value_period_start is null or value_period_end >= value_period_start),
  check (target_year is null or baseline_year is null or target_year >= baseline_year)
);
create index results_indicators_public_idx on public.results_indicators (status, level, display_order);

create or replace function public.guard_results_indicator_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if trim(new.name_fr) = '' or trim(new.name_en) = '' then raise exception 'Cannot publish: French and English names are required'; end if;
    if coalesce(trim(new.definition_fr), '') = '' or coalesce(trim(new.definition_en), '') = '' then raise exception 'Cannot publish: French and English definitions are required'; end if;
    if coalesce(trim(new.unit_fr), '') = '' or coalesce(trim(new.unit_en), '') = '' then raise exception 'Cannot publish: the unit is required in French and English'; end if;
    if coalesce(trim(new.method_fr), '') = '' or coalesce(trim(new.method_en), '') = '' then raise exception 'Cannot publish: the calculation and means of verification are required in French and English'; end if;
    if coalesce(trim(new.owner), '') = '' then raise exception 'Cannot publish: the responsible team or function is required'; end if;
    if new.baseline_value is not null and (new.baseline_year is null or coalesce(trim(new.baseline_source), '') = '') then
      raise exception 'Cannot publish: a baseline needs its year and source';
    end if;
    if new.target_value is not null and (new.target_year is null or coalesce(trim(new.target_validated_by), '') = ''
       or new.target_validated_on is null or new.target_validated_on > current_date) then
      raise exception 'Cannot publish: a target needs its year, the body that validated it and a past validation date';
    end if;
    if new.latest_value is not null then
      if new.value_period_end is null or new.value_period_end > current_date or new.value_status is null or coalesce(trim(new.value_source), '') = '' then
        raise exception 'Cannot publish: a value needs a completed period, a status and its source';
      end if;
      if new.level <> 'output' and new.value_status <> 'verified' then
        raise exception 'Cannot publish: an outcome or impact value must be independently verified';
      end if;
    end if;
    if new.value_status = 'verified' and (coalesce(trim(new.verified_by), '') = '' or new.verified_on is null
       or new.verified_on > current_date or new.evidence_url is null) then
      raise exception 'Cannot publish: a verified value needs the verifying organisation, a past date and an https evidence page';
    end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.published_at := coalesce(new.published_at, now());
      new.validated_by := auth.uid();
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger results_indicators_publish_guard before insert or update on public.results_indicators
  for each row execute function public.guard_results_indicator_publish();
create trigger results_indicators_admin_publish before insert or update on public.results_indicators
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.results_indicators
  for each row execute function public.audit_row();

alter table public.results_indicators enable row level security;
create policy results_public_read on public.results_indicators for select using (status = 'published');
create policy results_staff_read on public.results_indicators for select to authenticated using (public.is_staff());
create policy results_staff_insert on public.results_indicators for insert to authenticated with check (public.is_staff());
create policy results_staff_update on public.results_indicators for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy results_admin_delete on public.results_indicators for delete to authenticated using (public.has_role('admin'));
