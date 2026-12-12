-- =============================================================================
-- AGAC INTELLIGENCE — Phase 5: AGAC Connect (member & expert directory, communities)
-- Principles:
--  * Opt-in only: a profile is listed only with consent_directory AND visibility
--    'members' (signed-in readers) or 'public' (everyone).
--  * The directory exposes a fixed set of safe columns through a view; e-mail and
--    consent flags are never exposed.
--  * "Verified expert" is a role granted by an administrator, never self-declared.
--  * Community posts are visible to community members only, can be reported, and
--    moderators/admins can hide them. Posts are erased with the author's account.
-- Tested by scripts/test-db.mjs.
-- =============================================================================

-- ---------- Directory fields on profiles ---------------------------------------
alter table public.profiles
  add column headline text check (char_length(headline) <= 160),
  add column organisation text check (char_length(organisation) <= 160),
  add column expertise text[] not null default '{}' check (cardinality(expertise) <= 12),
  add column languages text[] not null default '{}' check (cardinality(languages) <= 8);

-- The old policy let members read every column of consenting profiles; the directory
-- view below replaces it with a fixed column list.
drop policy if exists profiles_directory on public.profiles;

-- Owner-privileged view (security_invoker = false on purpose): it reads profiles past
-- RLS, so the WHERE clause IS the access rule. Keep the column list minimal.
create view public.directory with (security_invoker = false) as
  select p.id, p.display_name, p.headline, p.organisation, p.country_code, p.bio, p.expertise, p.languages,
         exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'expert') as verified_expert,
         array(select r.role::text from public.user_roles r where r.user_id = p.id
               and r.role in ('leader', 'researcher', 'expert', 'trainer', 'partner') order by r.role) as public_roles
  from public.profiles p
  where p.consent_directory
    and (p.visibility = 'public' or (p.visibility = 'members' and auth.uid() is not null));
revoke all on public.directory from public;
grant select on public.directory to anon, authenticated;

-- ---------- Communities --------------------------------------------------------
create table public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name_fr text not null check (char_length(trim(name_fr)) between 1 and 120),
  name_en text not null check (char_length(trim(name_en)) between 1 and 120),
  description_fr text check (char_length(description_fr) <= 2000),
  description_en text check (char_length(description_en) <= 2000),
  theme text,
  status editorial_status not null default 'draft',
  validated_by uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create or replace function public.guard_community_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if coalesce(trim(new.description_fr), '') = '' or coalesce(trim(new.description_en), '') = '' then
      raise exception 'Cannot publish: French and English descriptions are required';
    end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then new.validated_by := auth.uid(); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger communities_publish_guard before insert or update on public.communities
  for each row execute function public.guard_community_publish();
create trigger communities_admin_publish before insert or update on public.communities
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.communities
  for each row execute function public.audit_row();

create type community_role as enum ('member', 'moderator');
create table public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role community_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

-- Membership helpers. SECURITY DEFINER so policies on community_members can use them
-- without recursing into their own RLS. They only answer about the CALLER (auth.uid()).
create or replace function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.community_members m where m.community_id = cid and m.user_id = auth.uid())
$$;
create or replace function public.can_moderate(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role('admin') or exists (
    select 1 from public.community_members m where m.community_id = cid and m.user_id = auth.uid() and m.role = 'moderator')
$$;
revoke all on function public.is_member(uuid), public.can_moderate(uuid) from public;
grant execute on function public.is_member(uuid), public.can_moderate(uuid) to anon, authenticated;

alter table public.communities enable row level security;
create policy communities_public_read on public.communities for select using (status = 'published');
create policy communities_staff_read on public.communities for select to authenticated using (public.is_staff());
create policy communities_staff_insert on public.communities for insert to authenticated with check (public.is_staff());
create policy communities_staff_update on public.communities for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy communities_admin_delete on public.communities for delete to authenticated using (public.has_role('admin'));

alter table public.community_members enable row level security;
-- Members see their own membership; moderators/admins see the community's member list.
create policy cm_read on public.community_members for select to authenticated
  using (user_id = auth.uid() or public.can_moderate(community_id));
-- Joining: only yourself, only as 'member', only a published community.
create policy cm_join on public.community_members for insert to authenticated
  with check (user_id = auth.uid() and role = 'member'
              and exists (select 1 from public.communities c where c.id = community_id and c.status = 'published'));
-- Leaving: yourself; removing someone: moderators/admins.
create policy cm_leave on public.community_members for delete to authenticated
  using (user_id = auth.uid() or public.can_moderate(community_id));
-- Changing roles (appointing moderators): administrators only.
create policy cm_admin_update on public.community_members for update to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
-- Role changes (moderator appointments) are audited; joining/leaving is not logged.
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := coalesce(to_jsonb(new), to_jsonb(old)); rid text;
begin
  rid := case tg_table_name
           when 'partner_editions'  then (j->>'partner_id') || ':' || (j->>'edition_id')
           when 'partner_evidence'  then (j->>'partner_id') || ':' || (j->>'edition_id')
           when 'partner_internal'  then j->>'partner_id'
           when 'user_roles'        then (j->>'user_id') || ':' || (j->>'role')
           when 'community_members' then (j->>'community_id') || ':' || (j->>'user_id')
           else coalesce(j->>'id', '?') end;
  insert into public.audit_logs (table_name, row_id, action, old_data, new_data)
  values (tg_table_name, rid, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger audit after update on public.community_members
  for each row execute function public.audit_row();

-- Public overview with member counts (counts only — no member identities).
create view public.community_overview with (security_invoker = false) as
  select c.id, c.slug, c.name_fr, c.name_en, c.description_fr, c.description_en, c.theme,
         (select count(*) from public.community_members m where m.community_id = c.id)::int as member_count
  from public.communities c where c.status = 'published';
revoke all on public.community_overview from public;
grant select on public.community_overview to anon, authenticated;

-- ---------- Posts, reports and moderation -------------------------------------
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  hidden boolean not null default false,
  hidden_reason text check (char_length(hidden_reason) <= 300),
  hidden_by uuid references auth.users(id) on delete set null
);
create index community_posts_feed_idx on public.community_posts (community_id, created_at desc);

-- Authors may edit their text; only moderators may change visibility. Moderation
-- actions are logged (without the post body).
-- SECURITY DEFINER only so it can write the moderation entry to audit_logs; it decides
-- with auth.uid() and can_moderate(), never with is_end_user().
create or replace function public.guard_post_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.community_id <> old.community_id or new.author_id <> old.author_id or new.created_at <> old.created_at then
    raise exception 'Post community, author and date cannot change';
  end if;
  if new.body is distinct from old.body then
    if old.author_id <> auth.uid() then raise exception 'Only the author can edit a post'; end if;
    new.edited_at := now();
  end if;
  if (new.hidden, new.hidden_reason) is distinct from (old.hidden, old.hidden_reason) then
    if not public.can_moderate(old.community_id) then raise exception 'Only moderators can hide or restore posts'; end if;
    new.hidden_by := case when new.hidden then auth.uid() end;
    if not new.hidden then new.hidden_reason := null; end if;
    insert into public.audit_logs (table_name, row_id, action, new_data)
    values ('community_posts', old.id::text, case when new.hidden then 'HIDE' else 'RESTORE' end,
            jsonb_build_object('community_id', old.community_id, 'reason', new.hidden_reason));
  else
    new.hidden_by := old.hidden_by;
  end if;
  return new;
end $$;
create trigger posts_guard before update on public.community_posts
  for each row execute function public.guard_post_update();

alter table public.community_posts enable row level security;
-- Members read visible posts; authors also see their own hidden posts; moderators see all.
create policy posts_read on public.community_posts for select to authenticated
  using ((public.is_member(community_id) and (not hidden or author_id = auth.uid())) or public.can_moderate(community_id));
create policy posts_write on public.community_posts for insert to authenticated
  with check (author_id = auth.uid() and not hidden and public.is_member(community_id));
create policy posts_update on public.community_posts for update to authenticated
  using (author_id = auth.uid() or public.can_moderate(community_id))
  with check (author_id = auth.uid() or public.can_moderate(community_id));
create policy posts_delete on public.community_posts for delete to authenticated
  using (author_id = auth.uid() or public.has_role('admin'));

-- Feed with author names. Owner-privileged so names show even for authors who are not
-- in the public directory — but ONLY to readers allowed to see the post (same rule as
-- posts_read, repeated here because the view bypasses RLS).
create view public.community_feed with (security_invoker = false) as
  select p.id, p.community_id, p.author_id, pr.display_name as author_name, p.body, p.created_at, p.edited_at,
         p.hidden, case when public.can_moderate(p.community_id) or p.author_id = auth.uid() then p.hidden_reason end as hidden_reason
  from public.community_posts p
  left join public.profiles pr on pr.id = p.author_id
  where auth.uid() is not null
    and ((public.is_member(p.community_id) and (not p.hidden or p.author_id = auth.uid())) or public.can_moderate(p.community_id));
revoke all on public.community_feed from public;
grant select on public.community_feed to authenticated;

create table public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 3 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (post_id, reporter_id)
);
alter table public.post_reports enable row level security;
create policy reports_insert on public.post_reports for insert to authenticated
  with check (reporter_id = auth.uid() and exists (
    select 1 from public.community_posts p where p.id = post_id and public.is_member(p.community_id)));
create policy reports_read on public.post_reports for select to authenticated
  using (reporter_id = auth.uid() or exists (select 1 from public.community_posts p where p.id = post_id and public.can_moderate(p.community_id)));
create policy reports_resolve on public.post_reports for update to authenticated
  using (exists (select 1 from public.community_posts p where p.id = post_id and public.can_moderate(p.community_id)))
  with check (exists (select 1 from public.community_posts p where p.id = post_id and public.can_moderate(p.community_id)));
