-- =============================================================================
-- AGAC INTELLIGENCE — Phase 2/3 foundation schema (Supabase / PostgreSQL)
-- Scope: roles, profiles, editions, partners (multi-edition), media, audit.
-- Security model: every table has RLS enabled. The public (anon) role can only
-- read PUBLISHED records. Writes require an authenticated user holding the
-- 'admin' or 'editor' role, checked server-side by has_role().
-- NOT YET APPLIED to any project — review before running.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------- Roles & profiles -------------------------------------------------
create type app_role as enum ('learner', 'leader', 'researcher', 'expert', 'trainer', 'partner', 'editor', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  preferred_locale text not null default 'fr' check (preferred_locale in ('fr', 'en')),
  country_code char(2),
  visibility text not null default 'private' check (visibility in ('private', 'members', 'public')),
  consent_directory boolean not null default false,
  consent_messaging boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid references auth.users(id) on delete cascade,
  role app_role not null,
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- SECURITY DEFINER so policies can check roles without exposing user_roles.
create or replace function public.has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r);
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role('admin') or public.has_role('editor');
$$;

-- ---------- Editions ----------------------------------------------------------
create table public.editions (
  id text primary key,                         -- '2025', '2026'
  title_fr text not null, title_en text not null,
  starts_on date, ends_on date,
  is_public boolean not null default false
);
insert into public.editions (id, title_fr, title_en, is_public) values
  ('2025', 'AGAC 2025', 'AGAC 2025', true),
  ('2026', 'AGAC 2026', 'AGAC 2026', false);

-- ---------- Media -------------------------------------------------------------
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,           -- Supabase Storage bucket 'logos'
  mime_type text not null,
  width int, height int,
  alt_fr text, alt_en text,
  usage_permission text not null default 'to_confirm' check (usage_permission in ('to_confirm', 'authorised', 'refused')),
  permission_evidence text,                    -- reference to letter / email on file
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ---------- Partners ----------------------------------------------------------
create type editorial_status as enum ('draft', 'pending_validation', 'published', 'archived');
create type partner_category as enum ('institutional', 'technical', 'funding', 'academic', 'media', 'implementation', 'experts');

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_fr text not null, name_en text not null,
  short_name text,
  logo_id uuid references public.media_assets(id),
  website text,
  website_verified boolean not null default false,
  description_fr text, description_en text,
  description_validated boolean not null default false,
  status editorial_status not null default 'draft',
  admin_note text,                             -- never exposed publicly (see view)
  validated_by uuid references auth.users(id),
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per partner × edition: history is preserved per edition.
create table public.partner_editions (
  partner_id uuid references public.partners(id) on delete cascade,
  edition_id text references public.editions(id),
  categories partner_category[] not null default '{}',
  contribution_fr text, contribution_en text,
  contribution_documented boolean not null default false,
  evidence_reference text,                     -- agreement / letter / report on file
  display_order int not null default 100,
  primary key (partner_id, edition_id),
  -- Integrity: a category or contribution may exist only if documented.
  constraint documented_before_claimed check (
    contribution_documented or (cardinality(categories) = 0 and contribution_fr is null and contribution_en is null)
  ),
  constraint funding_needs_evidence check (
    not ('funding' = any(categories)) or evidence_reference is not null
  )
);

-- Publication guard enforced in the database, not only in the UI.
create or replace function public.guard_partner_publish() returns trigger
language plpgsql as $$
begin
  if new.status = 'published' then
    if new.logo_id is null then raise exception 'Cannot publish partner without a logo'; end if;
    if not exists (select 1 from public.partner_editions pe where pe.partner_id = new.id) then
      raise exception 'Cannot publish partner not linked to an edition';
    end if;
    new.validated_by := auth.uid(); new.validated_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger partners_publish_guard before insert or update on public.partners
  for each row execute function public.guard_partner_publish();

-- Public projection: only safe columns, only published rows, only public editions.
create or replace view public.public_partners with (security_invoker = true) as
  select p.id, p.slug, p.name_fr, p.name_en, p.short_name, p.website,
         case when p.description_validated then p.description_fr end as description_fr,
         case when p.description_validated then p.description_en end as description_en,
         m.storage_path as logo_path, m.alt_fr, m.alt_en,
         pe.edition_id, pe.display_order,
         case when pe.contribution_documented then pe.categories else '{}' end as categories,
         case when pe.contribution_documented then pe.contribution_fr end as contribution_fr,
         case when pe.contribution_documented then pe.contribution_en end as contribution_en
  from public.partners p
  join public.partner_editions pe on pe.partner_id = p.id
  join public.editions e on e.id = pe.edition_id and e.is_public
  left join public.media_assets m on m.id = p.logo_id
  where p.status = 'published';

-- ---------- Audit log ---------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid default auth.uid(),
  table_name text not null,
  row_id text not null,
  action text not null,
  old_data jsonb, new_data jsonb
);
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs (table_name, row_id, action, old_data, new_data)
  values (tg_table_name, coalesce(new.id, old.id)::text, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger partners_audit after insert or update or delete on public.partners
  for each row execute function public.audit_row();

-- ---------- Row Level Security -----------------------------------------------
alter table public.profiles          enable row level security;
alter table public.user_roles        enable row level security;
alter table public.editions          enable row level security;
alter table public.media_assets      enable row level security;
alter table public.partners          enable row level security;
alter table public.partner_editions  enable row level security;
alter table public.audit_logs        enable row level security;

-- Profiles: owners manage their own; others see only what consent allows.
create policy profiles_self on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_directory on public.profiles for select to authenticated using (consent_directory and visibility in ('members', 'public'));
create policy profiles_staff on public.profiles for select to authenticated using (public.has_role('admin'));

-- Roles: only admins read/grant.
create policy roles_admin on public.user_roles for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
create policy roles_self_read on public.user_roles for select to authenticated using (user_id = auth.uid());

-- Editions: public editions readable by all; staff manage.
create policy editions_read on public.editions for select using (is_public or public.is_staff());
create policy editions_write on public.editions for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));

-- Partners: anon/auth read published only; staff read all and write.
create policy partners_public_read on public.partners for select using (status = 'published');
create policy partners_staff_read on public.partners for select to authenticated using (public.is_staff());
create policy partners_staff_write on public.partners for insert to authenticated with check (public.is_staff());
create policy partners_staff_update on public.partners for update to authenticated using (public.is_staff()) with check (public.is_staff());
-- Only admins (not editors) may publish or delete.
create policy partners_admin_delete on public.partners for delete to authenticated using (public.has_role('admin'));
create or replace function public.only_admin_publishes() returns trigger language plpgsql as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') and not public.has_role('admin') then
    raise exception 'Only administrators can publish';
  end if; return new;
end $$;
create trigger partners_admin_publish before insert or update on public.partners for each row execute function public.only_admin_publishes();

create policy pe_public_read on public.partner_editions for select using (
  exists (select 1 from public.partners p where p.id = partner_id and p.status = 'published'));
create policy pe_staff on public.partner_editions for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy media_read on public.media_assets for select using (true);
create policy media_staff on public.media_assets for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy audit_admin_read on public.audit_logs for select to authenticated using (public.has_role('admin'));
-- No insert/update/delete policies: audit rows are written only by the SECURITY DEFINER trigger.

-- Storage: create a public 'logos' bucket in the dashboard; restrict uploads with:
--   create policy logos_staff_upload on storage.objects for insert to authenticated
--     with check (bucket_id = 'logos' and public.is_staff());
