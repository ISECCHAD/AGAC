-- =============================================================================
-- AGAC INTELLIGENCE — Foundation schema (Supabase / PostgreSQL)
-- Scope: profiles & roles, editions, media, partners (multi-edition), audit.
--
-- Security model
--  * RLS is enabled on every table.
--  * anon + ordinary users read PUBLISHED partner rows only. RLS filters rows,
--    not columns, so internal data (admin notes, evidence references) lives in
--    separate staff-only tables: partner_internal, partner_evidence.
--  * Writes require role 'editor' or 'admin' (user_roles), checked server-side.
--  * Only 'admin' publishes. Editor changes to published content send it back
--    to 'pending_validation'.
--  * A category/contribution can be marked documented only once an evidence
--    reference is on file.
-- Tested by scripts/test-db.mjs (PGlite). Apply with: supabase db push
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------- Roles & profiles -------------------------------------------------
create type app_role as enum ('learner', 'leader', 'researcher', 'expert', 'trainer', 'partner', 'editor', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  preferred_locale text not null default 'fr' check (preferred_locale in ('fr', 'en')),
  country_code char(2),
  bio text check (char_length(bio) <= 1000),
  visibility text not null default 'private' check (visibility in ('private', 'members', 'public')),
  consent_directory boolean not null default false,
  consent_messaging boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid references auth.users(id) on delete cascade,
  role app_role not null,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Every new auth user gets a private profile and the 'learner' role.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, preferred_locale)
  values (new.id,
          left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1), 'member'), 120),
          case when new.raw_user_meta_data->>'locale' = 'en' then 'en' else 'fr' end);
  insert into public.user_roles (user_id, role) values (new.id, 'learner');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- SECURITY DEFINER so policies can check roles without exposing user_roles.
create or replace function public.has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r);
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role('admin') or public.has_role('editor');
$$;
-- True for end-user API requests (PostgREST roles). Migrations / service role are exempt.
-- NOTE: never call this from a SECURITY DEFINER function — current_user would be the owner.
create or replace function public.is_end_user() returns boolean
language sql stable as $$ select current_user in ('anon', 'authenticated') $$;

-- Users may not change their own id / created_at; keep updated_at fresh.
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- ---------- Editions ----------------------------------------------------------
create table public.editions (
  id text primary key check (id ~ '^[0-9]{4}$'),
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
  -- Either an object path in Storage bucket 'logos' (e.g. 'sei/1712.png') or a
  -- site-relative static asset shipped with the front-end (starts with '/').
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),  -- no SVG: it can embed scripts
  width int, height int,
  alt_fr text, alt_en text,
  usage_permission text not null default 'to_confirm' check (usage_permission in ('to_confirm', 'authorised', 'refused')),
  uploaded_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------- Partners ----------------------------------------------------------
create type editorial_status as enum ('draft', 'pending_validation', 'published', 'archived');
create type partner_category as enum ('institutional', 'technical', 'funding', 'academic', 'media', 'implementation', 'experts');

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_fr text not null check (char_length(trim(name_fr)) > 0),
  name_en text not null check (char_length(trim(name_en)) > 0),
  short_name text,
  logo_id uuid references public.media_assets(id),
  website text check (website is null or website ~ '^https://'),
  website_verified boolean not null default false,
  description_fr text, description_en text,
  description_validated boolean not null default false,
  status editorial_status not null default 'draft',
  validated_by uuid references auth.users(id) on delete set null,
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Staff-only internal data (never exposed by public policies).
create table public.partner_internal (
  partner_id uuid primary key references public.partners(id) on delete cascade,
  admin_note text,
  logo_permission_evidence text
);

-- One row per partner × edition: history is preserved per edition.
create table public.partner_editions (
  partner_id uuid references public.partners(id) on delete cascade,
  edition_id text references public.editions(id),
  categories partner_category[] not null default '{}',
  contribution_fr text, contribution_en text,
  contribution_documented boolean not null default false,
  display_order int not null default 100,
  primary key (partner_id, edition_id),
  -- A category or contribution may exist only once documented.
  constraint documented_before_claimed check (
    contribution_documented or (cardinality(categories) = 0 and contribution_fr is null and contribution_en is null)
  )
);

-- Staff-only evidence on file for a documented relationship.
create table public.partner_evidence (
  partner_id uuid,
  edition_id text,
  evidence_reference text not null check (char_length(trim(evidence_reference)) > 0),
  recorded_by uuid references auth.users(id) on delete set null default auth.uid(),
  recorded_at timestamptz not null default now(),
  primary key (partner_id, edition_id),
  foreign key (partner_id, edition_id) references public.partner_editions(partner_id, edition_id) on delete cascade
);

-- "Documented" requires evidence on file (end-user requests only).
-- SECURITY INVOKER on purpose: is_end_user() must see the caller's role.
create or replace function public.require_evidence() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.is_end_user() and new.contribution_documented and not exists (
    select 1 from public.partner_evidence e where e.partner_id = new.partner_id and e.edition_id = new.edition_id
  ) then
    raise exception 'A documented contribution requires an evidence reference (partner_evidence)';
  end if;
  return new;
end $$;
create trigger pe_require_evidence before insert or update on public.partner_editions
  for each row execute function public.require_evidence();

-- Publication guard (applies to everyone, including the service role).
create or replace function public.guard_partner_publish() returns trigger
language plpgsql as $$
begin
  if new.status = 'published' then
    if new.logo_id is null then raise exception 'Cannot publish partner without a logo'; end if;
    if not exists (select 1 from public.partner_editions pe where pe.partner_id = new.id) then
      raise exception 'Cannot publish partner not linked to an edition';
    end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.validated_by := auth.uid(); new.validated_at := now();
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger partners_publish_guard before insert or update on public.partners
  for each row execute function public.guard_partner_publish();

-- Only admins publish; editor edits to published content go back to review.
create or replace function public.only_admin_publishes() returns trigger language plpgsql as $$
begin
  if public.is_end_user() and not public.has_role('admin') then
    if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
      raise exception 'Only administrators can publish';
    end if;
    if tg_op = 'UPDATE' and old.status = 'published' and new.status = 'published' then
      new.status := 'pending_validation';
    end if;
  end if;
  return new;
end $$;
create trigger partners_admin_publish before insert or update on public.partners
  for each row execute function public.only_admin_publishes();

-- Non-admin changes to a published partner's edition data also require review.
-- SECURITY INVOKER on purpose (see require_evidence); editors already hold
-- the partners UPDATE policy this needs.
create or replace function public.pe_requires_review() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.is_end_user() and not public.has_role('admin') then
    update public.partners set status = 'pending_validation'
     where id = coalesce(new.partner_id, old.partner_id) and status = 'published';
  end if;
  return coalesce(new, old);
end $$;
create trigger pe_review after insert or update or delete on public.partner_editions
  for each row execute function public.pe_requires_review();

-- Public projection: only safe columns, published rows, public editions.
create or replace view public.public_partners with (security_invoker = true) as
  select p.id, p.slug, p.name_fr, p.name_en, p.short_name, p.website,
         case when p.description_validated then p.description_fr end as description_fr,
         case when p.description_validated then p.description_en end as description_en,
         m.storage_path as logo_path, m.alt_fr, m.alt_en,
         pe.edition_id, pe.display_order, pe.contribution_documented,
         case when pe.contribution_documented then pe.categories else '{}'::partner_category[] end as categories,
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
declare j jsonb := coalesce(to_jsonb(new), to_jsonb(old)); rid text;
begin
  rid := case tg_table_name
           when 'partner_editions' then (j->>'partner_id') || ':' || (j->>'edition_id')
           when 'partner_evidence' then (j->>'partner_id') || ':' || (j->>'edition_id')
           when 'partner_internal' then j->>'partner_id'
           when 'user_roles'       then (j->>'user_id') || ':' || (j->>'role')
           else j->>'id' end;
  insert into public.audit_logs (table_name, row_id, action, old_data, new_data)
  values (tg_table_name, rid, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger audit after insert or update or delete on public.partners for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.partner_editions for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.partner_evidence for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.partner_internal for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.user_roles for each row execute function public.audit_row();

-- ---------- Row Level Security -----------------------------------------------
alter table public.profiles          enable row level security;
alter table public.user_roles        enable row level security;
alter table public.editions          enable row level security;
alter table public.media_assets      enable row level security;
alter table public.partners          enable row level security;
alter table public.partner_internal  enable row level security;
alter table public.partner_editions  enable row level security;
alter table public.partner_evidence  enable row level security;
alter table public.audit_logs        enable row level security;

-- Profiles: owners read/update their own (no self-insert/delete: the trigger creates them);
-- members see profiles whose owner consented; admins see all.
create policy profiles_self_read on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_directory on public.profiles for select to authenticated using (consent_directory and visibility in ('members', 'public'));
create policy profiles_admin on public.profiles for select to authenticated using (public.has_role('admin'));

-- Roles: users read their own; only admins grant/revoke, and never their own admin role away.
create policy roles_self_read on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy roles_admin_read on public.user_roles for select to authenticated using (public.has_role('admin'));
create policy roles_admin_insert on public.user_roles for insert to authenticated with check (public.has_role('admin'));
create policy roles_admin_delete on public.user_roles for delete to authenticated
  using (public.has_role('admin') and not (user_id = auth.uid() and role = 'admin'));

-- Editions
create policy editions_read on public.editions for select using (is_public or public.is_staff());
create policy editions_admin on public.editions for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));

-- Media: readable (logos are public files); staff write.
create policy media_read on public.media_assets for select using (true);
create policy media_staff_insert on public.media_assets for insert to authenticated with check (public.is_staff());
create policy media_staff_update on public.media_assets for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- Partners
create policy partners_public_read on public.partners for select using (status = 'published');
create policy partners_staff_read on public.partners for select to authenticated using (public.is_staff());
create policy partners_staff_insert on public.partners for insert to authenticated with check (public.is_staff());
create policy partners_staff_update on public.partners for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy partners_admin_delete on public.partners for delete to authenticated using (public.has_role('admin'));

create policy internal_staff on public.partner_internal for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy evidence_staff on public.partner_evidence for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy pe_public_read on public.partner_editions for select using (
  exists (select 1 from public.partners p where p.id = partner_id and p.status = 'published'));
create policy pe_staff on public.partner_editions for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy audit_admin_read on public.audit_logs for select to authenticated using (public.has_role('admin'));
-- No write policies on audit_logs: rows are written only by the SECURITY DEFINER trigger.

-- ---------- Storage -----------------------------------------------------------
-- Create a PUBLIC bucket named 'logos' (Dashboard → Storage), then:
--   create policy logos_staff_insert on storage.objects for insert to authenticated
--     with check (bucket_id = 'logos' and public.is_staff());
--   create policy logos_staff_update on storage.objects for update to authenticated
--     using (bucket_id = 'logos' and public.is_staff());
