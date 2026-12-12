-- =============================================================================
-- AGAC INTELLIGENCE — Phase 4: News & Insights, Data Lab library, account deletion
-- Same editorial model as partners: draft → pending_validation → published → archived,
-- only admins publish, editor edits to published content go back to review,
-- public sees published rows only. Tested by scripts/test-db.mjs.
-- =============================================================================

-- ---------- News & Insights --------------------------------------------------
create type article_category as enum ('news', 'announcement', 'research', 'policy', 'programme', 'expert', 'event');

-- One row per language version; versions of the same article share translation_group.
create table public.articles (
  id uuid primary key default gen_random_uuid(),
  translation_group uuid not null default gen_random_uuid(),
  locale text not null check (locale in ('fr', 'en')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(trim(title)) between 1 and 200),
  summary text check (char_length(summary) <= 400),
  body text not null default '' check (char_length(body) <= 100000),
  category article_category not null default 'news',
  tags text[] not null default '{}',
  byline text check (char_length(byline) <= 200),
  author_id uuid references auth.users(id) on delete set null default auth.uid(),
  featured boolean not null default false,
  status editorial_status not null default 'draft',
  published_at timestamptz,
  validated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (locale, slug),
  unique (translation_group, locale)
);
create index articles_public_idx on public.articles (locale, status, published_at desc);

create or replace function public.guard_article_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if char_length(trim(new.body)) = 0 then raise exception 'Cannot publish an article without a body'; end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.published_at := coalesce(new.published_at, now());
      new.validated_by := auth.uid();
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger articles_publish_guard before insert or update on public.articles
  for each row execute function public.guard_article_publish();
-- Generic: admin-only publishing + editor edits of published rows return to review.
create trigger articles_admin_publish before insert or update on public.articles
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.articles
  for each row execute function public.audit_row();

alter table public.articles enable row level security;
create policy articles_public_read on public.articles for select
  using (status = 'published' and published_at <= now());
create policy articles_staff_read on public.articles for select to authenticated using (public.is_staff());
create policy articles_staff_insert on public.articles for insert to authenticated with check (public.is_staff());
create policy articles_staff_update on public.articles for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy articles_admin_delete on public.articles for delete to authenticated using (public.has_role('admin'));

-- ---------- Data Lab: research library ---------------------------------------
create type publication_type as enum ('report', 'policy_brief', 'strategic_note', 'research_article', 'working_paper', 'guide', 'other');

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(trim(title)) between 1 and 300),
  authors text[] not null default '{}',
  publisher text,                                  -- source / publishing organisation
  published_on date,
  url text check (url is null or url ~ '^https://'),
  language text not null default 'fr' check (language ~ '^[a-z]{2}$'),  -- language of the document itself
  doc_type publication_type not null default 'report',
  themes text[] not null default '{}',
  geographies text[] not null default '{}',        -- ISO 3166 alpha-2 codes, or 'sahel' / 'africa' / 'global'
  abstract_fr text check (char_length(abstract_fr) <= 3000),
  abstract_en text check (char_length(abstract_en) <= 3000),
  references_text text check (char_length(references_text) <= 20000),
  agac_produced boolean not null default false,
  status editorial_status not null default 'draft',
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  validated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A publication may only go public with complete provenance metadata.
create or replace function public.guard_publication_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if cardinality(new.authors) = 0 then raise exception 'Cannot publish: at least one author is required'; end if;
    if new.published_on is null then raise exception 'Cannot publish: publication date is required'; end if;
    if coalesce(trim(new.publisher), '') = '' then raise exception 'Cannot publish: source / publisher is required'; end if;
    if cardinality(new.themes) = 0 then raise exception 'Cannot publish: at least one theme is required'; end if;
    if cardinality(new.geographies) = 0 then raise exception 'Cannot publish: geographic relevance is required'; end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then new.validated_by := auth.uid(); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger publications_publish_guard before insert or update on public.publications
  for each row execute function public.guard_publication_publish();
create trigger publications_admin_publish before insert or update on public.publications
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.publications
  for each row execute function public.audit_row();

alter table public.publications enable row level security;
create policy publications_public_read on public.publications for select using (status = 'published');
create policy publications_staff_read on public.publications for select to authenticated using (public.is_staff());
create policy publications_staff_insert on public.publications for insert to authenticated with check (public.is_staff());
create policy publications_staff_update on public.publications for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy publications_admin_delete on public.publications for delete to authenticated using (public.has_role('admin'));

-- ---------- Self-service account deletion ------------------------------------
-- Deletes the caller's auth user; profile and roles cascade, authored content keeps
-- its byline but loses the user link (on delete set null).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from public.user_roles where user_id = uid and role = 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'The last administrator cannot delete their account: appoint another administrator first';
  end if;
  insert into public.audit_logs (actor, table_name, row_id, action) values (uid, 'auth.users', uid::text, 'SELF_DELETE');
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
