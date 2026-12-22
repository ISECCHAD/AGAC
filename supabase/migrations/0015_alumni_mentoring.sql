-- 0015 — AGAC alumni network and mentoring (structure only).
--
-- NON-DESTRUCTIVE: creates four enums, five new tables, four views and a few
-- functions. No existing table, row, view or function is changed.
--
-- The programme stays CLOSED until ISEC CHAD records two validated documents:
-- a consent policy for the alumni network and a child-protection
-- (safeguarding) policy. Until both are in force:
--  * nobody can ask to join the alumni network or offer to mentor;
--  * the alumni and mentor directories return no row;
--  * no mentorship request can be sent or accepted.
-- No personal data is collected before the rules that govern it exist.
--
-- Integrity and safeguarding rules:
--  * A policy record names the ISEC CHAD body that validated it, a past date
--    and a public https document. Records are never rewritten: a new version
--    retires the previous one.
--  * Alumni status is confirmed by an administrator, never self-declared.
--  * Listing in the alumni directory needs the member's own consent to the
--    consent policy in force. Consent to a retired version lapses: the member
--    must consent again. Only the member gives or withdraws consent.
--  * This version accepts adults only: every participant attests being 18 or
--    older. Minors are not admitted until the child-protection policy defines
--    how (parental consent, supervision).
--  * A mentor is approved by an administrator, must be a confirmed alumnus or
--    hold the expert or trainer role, and commits to the child-protection
--    policy in force. Editing the offer sends it back for review.
--  * Directories are visible to signed-in members only, never to visitors, and
--    show no e-mail address or contact detail. Messages may not contain any.
--    After a mentor accepts, the AGAC team makes the introduction.
--  * Anyone can file a safeguarding report; only administrators read them.
--  * Personal data is visible to the person concerned and to administrators,
--    not to editors. Every change is audited.

create type programme_policy_kind as enum ('alumni_consent', 'child_protection');
create type alumni_status as enum ('requested', 'confirmed', 'declined');
create type mentor_status as enum ('pending', 'approved', 'suspended');
create type mentorship_status as enum ('pending', 'accepted', 'declined', 'withdrawn', 'closed');

-- ---------- Validated policies: the gate ------------------------------------------
create table public.programme_policies (
  id uuid primary key default gen_random_uuid(),
  kind programme_policy_kind not null,
  version text not null check (char_length(trim(version)) between 1 and 20),
  title text not null check (char_length(trim(title)) between 3 and 200),
  document_url text not null check (document_url ~ '^https://'),
  validated_by text not null check (char_length(trim(validated_by)) between 2 and 200 and position('@' in validated_by) = 0),
  validated_on date not null,
  retired_on date,
  recorded_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (kind, version),
  check (retired_on is null or retired_on >= validated_on)
);
create unique index programme_policies_one_open on public.programme_policies (kind) where retired_on is null;

create or replace function public.guard_programme_policy() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.validated_on > current_date then raise exception 'A policy can be recorded only once validated: the validation date cannot be in the future'; end if;
    return new;
  end if;
  if (new.kind, new.version, new.title, new.document_url, new.validated_by, new.validated_on, new.recorded_by, new.created_at)
     is distinct from (old.kind, old.version, old.title, old.document_url, old.validated_by, old.validated_on, old.recorded_by, old.created_at) then
    raise exception 'A validated policy is never rewritten: record a new version and retire this one';
  end if;
  if old.retired_on is not null and new.retired_on is distinct from old.retired_on then
    raise exception 'A retired policy stays retired';
  end if;
  return new;
end $$;
create trigger programme_policies_guard before insert or update on public.programme_policies
  for each row execute function public.guard_programme_policy();

-- The policy of a kind in force today, or null.
create or replace function public.policy_in_force(k programme_policy_kind) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.programme_policies
   where kind = k and validated_on <= current_date and (retired_on is null or retired_on > current_date)
   order by validated_on desc, created_at desc limit 1;
$$;
create or replace function public.alumni_programme_open() returns boolean
language sql stable security definer set search_path = public as $$
  select public.policy_in_force('alumni_consent') is not null and public.policy_in_force('child_protection') is not null;
$$;

-- ---------- Alumni ----------------------------------------------------------------
create table public.alumni_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade default auth.uid(),
  edition_id text not null references public.editions(id),
  status alumni_status not null default 'requested',
  adult_attested boolean not null check (adult_attested),
  consent_listing boolean not null default false,
  consent_policy_id uuid references public.programme_policies(id),
  consent_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.guard_alumni_member() returns trigger language plpgsql as $$
declare admin boolean := public.has_role('admin');
begin
  if public.is_end_user() then
    if tg_op = 'INSERT' then
      if not public.alumni_programme_open() then
        raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
      end if;
      new.status := 'requested'; new.decided_by := null; new.decided_at := null;
    else
      if new.user_id is distinct from old.user_id or new.edition_id is distinct from old.edition_id or new.created_at is distinct from old.created_at then
        raise exception 'This change is not allowed';
      end if;
      if new.status is distinct from old.status then
        if not admin then raise exception 'Only administrators confirm alumni status'; end if;
        if new.status = 'confirmed' and not public.alumni_programme_open() then
          raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
        end if;
        new.decided_by := auth.uid(); new.decided_at := now();
      else
        new.decided_by := old.decided_by; new.decided_at := old.decided_at;
      end if;
      if new.consent_listing is distinct from old.consent_listing and auth.uid() is distinct from new.user_id then
        raise exception 'Only the member gives or withdraws consent';
      end if;
    end if;
    -- Consent is recorded against the policy in force, never set by hand.
    if new.consent_listing then
      if tg_op = 'INSERT' or not old.consent_listing then
        if not public.alumni_programme_open() then
          raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
        end if;
        new.consent_policy_id := public.policy_in_force('alumni_consent'); new.consent_at := now();
      else
        new.consent_policy_id := old.consent_policy_id; new.consent_at := old.consent_at;
      end if;
    else
      new.consent_policy_id := null; new.consent_at := null;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger alumni_members_guard before insert or update on public.alumni_members
  for each row execute function public.guard_alumni_member();

-- ---------- Mentors ----------------------------------------------------------------
create table public.mentor_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade default auth.uid(),
  topics text[] not null check (cardinality(topics) between 1 and 8),
  languages text[] not null check (cardinality(languages) between 1 and 8),
  statement text not null check (char_length(trim(statement)) between 20 and 600),
  capacity smallint not null default 1 check (capacity between 1 and 5),
  adult_attested boolean not null check (adult_attested),
  status mentor_status not null default 'pending',
  commitment_policy_id uuid references public.programme_policies(id),  -- child-protection policy the mentor committed to
  committed_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (statement !~ '[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+' and statement !~ '(\+?[0-9][ .-]?){8,}')
);

create or replace function public.guard_mentor_profile() returns trigger language plpgsql as $$
declare admin boolean := public.has_role('admin'); review boolean := false;
begin
  if public.is_end_user() then
    if tg_op = 'INSERT' then
      if not public.alumni_programme_open() then
        raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
      end if;
      new.status := 'pending'; new.decided_by := null; new.decided_at := null;
      new.commitment_policy_id := public.policy_in_force('child_protection'); new.committed_at := now();
    else
      if new.user_id is distinct from old.user_id or new.created_at is distinct from old.created_at then
        raise exception 'This change is not allowed';
      end if;
      if auth.uid() = new.user_id then
        -- The mentor's own edit renews the commitment and, for a changed offer, sends it back for review.
        if old.status = 'approved' and new.status = 'approved'
           and (new.statement is distinct from old.statement or new.topics is distinct from old.topics) then
          new.status := 'pending'; review := true;
        end if;
        if not public.alumni_programme_open() then
          raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
        end if;
        new.commitment_policy_id := public.policy_in_force('child_protection'); new.committed_at := now();
      else
        new.commitment_policy_id := old.commitment_policy_id; new.committed_at := old.committed_at;
      end if;
      if review then
        new.decided_by := null; new.decided_at := null;
      elsif new.status is distinct from old.status then
        if not admin then raise exception 'Only administrators approve mentors'; end if;
        if new.status = 'approved' then
          if not public.alumni_programme_open() then
            raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
          end if;
          if not exists (select 1 from public.alumni_members a where a.user_id = new.user_id and a.status = 'confirmed')
             and not exists (select 1 from public.user_roles r where r.user_id = new.user_id and r.role in ('expert', 'trainer')) then
            raise exception 'A mentor must be a confirmed alumnus or hold the expert or trainer role';
          end if;
          if new.commitment_policy_id is distinct from public.policy_in_force('child_protection') then
            raise exception 'The mentor must commit to the child-protection policy in force before approval';
          end if;
        end if;
        new.decided_by := auth.uid(); new.decided_at := now();
      else
        new.decided_by := old.decided_by; new.decided_at := old.decided_at;
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger mentor_profiles_guard before insert or update on public.mentor_profiles
  for each row execute function public.guard_mentor_profile();

-- Helpers for policies and triggers. They read past RLS, so they return only what a party may know.
create or replace function public.mentor_user(m uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select user_id from public.mentor_profiles where id = m;
$$;
revoke all on function public.mentor_user(uuid) from public, anon;
grant execute on function public.mentor_user(uuid) to authenticated;

-- ---------- Mentorship requests -------------------------------------------------------
create table public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentor_profiles(id) on delete cascade,
  mentee_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  message text not null check (char_length(trim(message)) between 20 and 800),
  mentee_adult_attested boolean not null check (mentee_adult_attested),
  status mentorship_status not null default 'pending',
  decided_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (message !~ '[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+' and message !~ '(\+?[0-9][ .-]?){8,}')
);
create unique index mentorship_one_open_per_pair on public.mentorship_requests (mentor_id, mentee_id) where status in ('pending', 'accepted');

create or replace function public.mentor_open_slots(m uuid) returns int
language sql stable security definer set search_path = public as $$
  select greatest(0, p.capacity - (select count(*)::int from public.mentorship_requests q where q.mentor_id = p.id and q.status = 'accepted'))
    from public.mentor_profiles p where p.id = m;
$$;

create or replace function public.mentor_is_open(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mentor_profiles p where p.id = m and p.status = 'approved'
                   and p.commitment_policy_id = public.policy_in_force('child_protection'))
     and public.alumni_programme_open();
$$;

revoke all on function public.mentor_open_slots(uuid) from public, anon;
grant execute on function public.mentor_open_slots(uuid) to authenticated;
revoke all on function public.mentor_is_open(uuid) from public, anon;
grant execute on function public.mentor_is_open(uuid) to authenticated;

create or replace function public.guard_mentorship_request() returns trigger language plpgsql as $$
declare me uuid := auth.uid(); mentor uuid; admin boolean := public.has_role('admin');
begin
  if not public.is_end_user() then new.updated_at := now(); return new; end if;
  mentor := public.mentor_user(new.mentor_id);
  if tg_op = 'INSERT' then
    if not public.alumni_programme_open() then
      raise exception 'The alumni programme is not open: the consent and child-protection policies must be validated first';
    end if;
    if not public.mentor_is_open(new.mentor_id) then raise exception 'This mentor is not available'; end if;
    if mentor = new.mentee_id then raise exception 'You cannot request mentoring from yourself'; end if;
    if (select count(*) from public.mentorship_requests where mentee_id = new.mentee_id and status = 'pending') >= 3 then
      raise exception 'You already have three pending requests';
    end if;
    new.status := 'pending'; new.decided_at := null; new.closed_at := null;
    new.updated_at := now();
    return new;
  end if;
  if (new.mentor_id, new.mentee_id, new.message, new.mentee_adult_attested, new.created_at)
     is distinct from (old.mentor_id, old.mentee_id, old.message, old.mentee_adult_attested, old.created_at) then
    raise exception 'This change is not allowed';
  end if;
  if new.status is distinct from old.status then
    if me = mentor and old.status = 'pending' and new.status = 'accepted' then
      if not public.mentor_is_open(new.mentor_id) then raise exception 'This mentor is not available'; end if;
      if public.mentor_open_slots(new.mentor_id) < 1 then raise exception 'No mentoring place left: close a mentorship or raise the capacity first'; end if;
      new.decided_at := now();
    elsif me = mentor and old.status = 'pending' and new.status = 'declined' then
      new.decided_at := now();
    elsif me = new.mentee_id and old.status = 'pending' and new.status = 'withdrawn' then
      new.closed_at := now();
    elsif (me = mentor or me = new.mentee_id or admin) and old.status in ('pending', 'accepted') and new.status = 'closed' then
      new.closed_at := now();
    else
      raise exception 'This change is not allowed';
    end if;
  else
    new.decided_at := old.decided_at; new.closed_at := old.closed_at;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger mentorship_requests_guard before insert or update on public.mentorship_requests
  for each row execute function public.guard_mentorship_request();

-- ---------- Safeguarding reports -------------------------------------------------------
create table public.safeguarding_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null default auth.uid(),
  request_id uuid references public.mentorship_requests(id) on delete set null,
  reason text not null check (char_length(trim(reason)) between 10 and 1000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  resolution_note text check (char_length(resolution_note) <= 500)
);

create or replace function public.guard_safeguarding_report() returns trigger language plpgsql as $$
begin
  if public.is_end_user() and tg_op = 'UPDATE' then
    if (new.reporter_id, new.request_id, new.reason, new.created_at) is distinct from (old.reporter_id, old.request_id, old.reason, old.created_at) then
      raise exception 'A report is never rewritten';
    end if;
    if new.resolved_at is not null and old.resolved_at is null then new.resolved_by := auth.uid(); new.resolved_at := now(); end if;
  end if;
  return new;
end $$;
create trigger safeguarding_reports_guard before update on public.safeguarding_reports
  for each row execute function public.guard_safeguarding_report();

-- ---------- Directories (owner views: the WHERE clause IS the access rule) ---------------
create view public.programme_status with (security_invoker = false) as
  select public.alumni_programme_open() as open,
         public.policy_in_force('alumni_consent') is not null as consent_policy_in_force,
         public.policy_in_force('child_protection') is not null as child_protection_policy_in_force;
revoke all on public.programme_status from public;
grant select on public.programme_status to anon, authenticated;

create view public.alumni_directory with (security_invoker = false) as
  select a.id, p.display_name, a.edition_id, p.headline, p.organisation, p.country_code
    from public.alumni_members a join public.profiles p on p.id = a.user_id
   where a.status = 'confirmed' and a.consent_listing
     and a.consent_policy_id = public.policy_in_force('alumni_consent')
     and public.alumni_programme_open() and auth.uid() is not null;
revoke all on public.alumni_directory from public, anon;
grant select on public.alumni_directory to authenticated;

create view public.mentor_directory with (security_invoker = false) as
  select m.id, p.display_name, m.topics, m.languages, m.statement, public.mentor_open_slots(m.id) as open_slots,
         (select a.edition_id from public.alumni_members a where a.user_id = m.user_id and a.status = 'confirmed') as alumni_edition
    from public.mentor_profiles m join public.profiles p on p.id = m.user_id
   where m.status = 'approved' and m.commitment_policy_id = public.policy_in_force('child_protection')
     and public.alumni_programme_open() and auth.uid() is not null;
revoke all on public.mentor_directory from public, anon;
grant select on public.mentor_directory to authenticated;

-- A party sees their own mentorships with the other party's display name; admins see all.
create view public.mentorship_overview with (security_invoker = false) as
  select q.id, q.mentor_id, q.status, q.message, q.created_at, q.decided_at, q.closed_at,
         case when q.mentee_id = auth.uid() then 'mentee' when m.user_id = auth.uid() then 'mentor' else 'admin' end as my_role,
         pm.display_name as mentor_name, pe.display_name as mentee_name
    from public.mentorship_requests q
    join public.mentor_profiles m on m.id = q.mentor_id
    join public.profiles pm on pm.id = m.user_id
    join public.profiles pe on pe.id = q.mentee_id
   where q.mentee_id = auth.uid() or m.user_id = auth.uid() or public.has_role('admin');
revoke all on public.mentorship_overview from public, anon;
grant select on public.mentorship_overview to authenticated;

-- ---------- Audit -----------------------------------------------------------------------
create trigger audit after insert or update or delete on public.programme_policies for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.alumni_members for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.mentor_profiles for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.mentorship_requests for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.safeguarding_reports for each row execute function public.audit_row();

-- ---------- Row Level Security --------------------------------------------------------------
alter table public.programme_policies enable row level security;
alter table public.alumni_members enable row level security;
alter table public.mentor_profiles enable row level security;
alter table public.mentorship_requests enable row level security;
alter table public.safeguarding_reports enable row level security;

-- Policies are public: anyone can check which rules are in force.
create policy policies_public_read on public.programme_policies for select using (true);
create policy policies_admin_insert on public.programme_policies for insert to authenticated with check (public.has_role('admin'));
create policy policies_admin_update on public.programme_policies for update to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));

create policy alumni_self_read on public.alumni_members for select to authenticated using (user_id = auth.uid() or public.has_role('admin'));
create policy alumni_self_insert on public.alumni_members for insert to authenticated with check (user_id = auth.uid());
create policy alumni_update on public.alumni_members for update to authenticated
  using (user_id = auth.uid() or public.has_role('admin')) with check (user_id = auth.uid() or public.has_role('admin'));
create policy alumni_delete on public.alumni_members for delete to authenticated using (user_id = auth.uid() or public.has_role('admin'));

create policy mentors_self_read on public.mentor_profiles for select to authenticated using (user_id = auth.uid() or public.has_role('admin'));
create policy mentors_self_insert on public.mentor_profiles for insert to authenticated with check (user_id = auth.uid());
create policy mentors_update on public.mentor_profiles for update to authenticated
  using (user_id = auth.uid() or public.has_role('admin')) with check (user_id = auth.uid() or public.has_role('admin'));
create policy mentors_delete on public.mentor_profiles for delete to authenticated using (user_id = auth.uid() or public.has_role('admin'));

create policy mentorship_party_read on public.mentorship_requests for select to authenticated
  using (mentee_id = auth.uid() or public.mentor_user(mentor_id) = auth.uid() or public.has_role('admin'));
create policy mentorship_mentee_insert on public.mentorship_requests for insert to authenticated with check (mentee_id = auth.uid());
create policy mentorship_party_update on public.mentorship_requests for update to authenticated
  using (mentee_id = auth.uid() or public.mentor_user(mentor_id) = auth.uid() or public.has_role('admin'))
  with check (mentee_id = auth.uid() or public.mentor_user(mentor_id) = auth.uid() or public.has_role('admin'));
-- No delete policy: requests are kept for safeguarding, and erased with the account.

create policy reports_insert on public.safeguarding_reports for insert to authenticated
  with check (reporter_id = auth.uid() and (request_id is null or exists (
    select 1 from public.mentorship_requests q where q.id = request_id
      and (q.mentee_id = auth.uid() or public.mentor_user(q.mentor_id) = auth.uid()))));
create policy reports_read on public.safeguarding_reports for select to authenticated using (reporter_id = auth.uid() or public.has_role('admin'));
create policy reports_admin_update on public.safeguarding_reports for update to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
