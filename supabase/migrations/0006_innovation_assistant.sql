-- Phase 6: Innovation & Opportunities directory, saved opportunities, and the
-- server-side retrieval + quota used by the AGAC assistant (Edge Function `assistant`).
--
-- Integrity rules from the brief:
--  * AGAC runs no fund and no fundraising: this is a directory of opportunities offered
--    by OTHER organisations, each linked to its official page.
--  * An opportunity is published only after a staff member has checked it on the
--    organiser's official https page (source_checked_on), by an administrator.
--  * The assistant answers only from PUBLISHED platform content and cites it.

-- ---------- Opportunities ----------------------------------------------------------
create type opportunity_kind as enum
  ('call_for_projects', 'grant', 'scholarship', 'fellowship', 'training', 'award', 'technical_assistance', 'event');

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  kind opportunity_kind not null default 'call_for_projects',
  title_fr text not null default '' check (char_length(title_fr) <= 200),
  title_en text not null default '' check (char_length(title_en) <= 200),
  summary_fr text check (char_length(summary_fr) <= 600),
  summary_en text check (char_length(summary_en) <= 600),
  eligibility_fr text check (char_length(eligibility_fr) <= 4000),
  eligibility_en text check (char_length(eligibility_en) <= 4000),
  organiser text not null default '' check (char_length(organiser) <= 200),   -- the offering organisation, never AGAC's own fund
  official_url text check (official_url is null or official_url ~ '^https://'),
  deadline date,                                   -- null only when rolling
  rolling boolean not null default false,          -- open continuously, no fixed deadline
  geographies text[] not null default '{}',        -- ISO 3166 alpha-2, or 'africa' / 'sahel' / 'global'
  themes text[] not null default '{}',
  languages text[] not null default '{}',          -- application languages
  source_checked_on date,                          -- date the official page was checked by staff
  status editorial_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  validated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not (rolling and deadline is not null))
);
create index opportunities_public_idx on public.opportunities (status, deadline);

create or replace function public.guard_opportunity_publish() returns trigger language plpgsql as $$
begin
  if new.status = 'published' then
    if trim(new.title_fr) = '' or trim(new.title_en) = '' then raise exception 'Cannot publish: French and English titles are required'; end if;
    if coalesce(trim(new.summary_fr), '') = '' or coalesce(trim(new.summary_en), '') = '' then raise exception 'Cannot publish: French and English summaries are required'; end if;
    if trim(new.organiser) = '' then raise exception 'Cannot publish: the offering organisation is required'; end if;
    if new.official_url is null then raise exception 'Cannot publish: the official https page is required'; end if;
    if new.deadline is null and not new.rolling then raise exception 'Cannot publish: a deadline (or "rolling") is required'; end if;
    if cardinality(new.themes) = 0 then raise exception 'Cannot publish: at least one theme is required'; end if;
    if new.source_checked_on is null or new.source_checked_on > current_date then
      raise exception 'Cannot publish: record the date the official page was checked';
    end if;
    if new.source_checked_on < current_date - 90 then
      raise exception 'Cannot publish: the official page was checked more than 90 days ago; check it again';
    end if;
    if tg_op = 'INSERT' or old.status is distinct from 'published' then
      new.published_at := coalesce(new.published_at, now());
      new.validated_by := auth.uid();
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger opportunities_publish_guard before insert or update on public.opportunities
  for each row execute function public.guard_opportunity_publish();
create trigger opportunities_admin_publish before insert or update on public.opportunities
  for each row execute function public.only_admin_publishes();
create trigger audit after insert or update or delete on public.opportunities
  for each row execute function public.audit_row();

alter table public.opportunities enable row level security;
create policy opps_public_read on public.opportunities for select using (status = 'published');
create policy opps_staff_read on public.opportunities for select to authenticated using (public.is_staff());
create policy opps_staff_insert on public.opportunities for insert to authenticated with check (public.is_staff());
create policy opps_staff_update on public.opportunities for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy opps_admin_delete on public.opportunities for delete to authenticated using (public.has_role('admin'));

-- Saved opportunities: personal, own rows only, erased with the account, not audited.
create table public.saved_opportunities (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);
alter table public.saved_opportunities enable row level security;
create policy saved_own_read on public.saved_opportunities for select to authenticated using (user_id = auth.uid());
create policy saved_own_insert on public.saved_opportunities for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.opportunities o where o.id = opportunity_id and o.status = 'published'));
create policy saved_own_delete on public.saved_opportunities for delete to authenticated using (user_id = auth.uid());

-- ---------- Assistant retrieval ------------------------------------------------------
-- Full-text search over PUBLISHED content only. SECURITY INVOKER, so RLS applies to the
-- caller; the explicit status filters also keep drafts out when the caller is staff
-- (staff can read drafts, but the assistant must never cite them).
-- Words are OR-ed (a question rarely contains every word of a document) and ranked.
create or replace function public.assistant_search(q text, lim int default 8)
returns table (kind text, id uuid, slug text, title text, body text, lang text, rank real)
language sql stable security invoker set search_path = public as $$
  -- Keep only words that carry meaning in BOTH languages: a French function word such as
  -- "de" is not an English stop word and would otherwise match every French document.
  with kept as (
    select coalesce(string_agg(w, ' '), '') as words
      from regexp_split_to_table(lower(left(q, 500)), '[^[:alpha:][:digit:]]+') w
     where char_length(w) > 1
       and to_tsvector('french', w) <> ''::tsvector and to_tsvector('english', w) <> ''::tsvector
       and w <> all (array['les','des','une','quel','quelle','quels','quelles','comment','pourquoi','quoi','quand',
                           'est','sont','peut','faut','what','which','how','why','who','when','where','can','does'])
  ),
  qs as (
    select to_tsquery('french',  nullif(replace(plainto_tsquery('french',  words)::text, ' & ', ' | '), '')) as fr,
           to_tsquery('english', nullif(replace(plainto_tsquery('english', words)::text, ' & ', ' | '), '')) as en
      from kept
  ),
  docs as (
    select 'article'::text as kind, a.id, a.slug, a.title,
           left(concat_ws(E'\n\n', a.summary, a.body), 6000) as body, a.locale as lang
      from public.articles a
     where a.status = 'published' and a.published_at <= now()
    union all
    select 'publication', p.id, p.slug, p.title,
           left(concat_ws(E'\n\n', 'Auteurs / Authors: ' || array_to_string(p.authors, ', '), 'Source: ' || p.publisher,
                          'Date: ' || p.published_on::text, p.abstract_fr, p.abstract_en), 6000), p.language
      from public.publications p
     where p.status = 'published'
    union all
    select 'course', c.id, c.slug, coalesce(nullif(c.title_fr, ''), c.title_en),
           left(concat_ws(E'\n\n', c.summary_fr, c.summary_en, c.description_fr, c.description_en,
                          (select string_agg(concat_ws(E'\n', m.title_fr, m.title_en, m.body_fr, m.body_en), E'\n\n' order by m.position)
                             from public.course_modules m where m.course_id = c.id)), 6000), 'fr'
      from public.courses c
     where c.status = 'published'
    union all
    select 'opportunity', o.id, o.slug, coalesce(nullif(o.title_fr, ''), o.title_en),
           left(concat_ws(E'\n\n', 'Organisme / Organiser: ' || o.organiser,
                          case when o.rolling then 'Candidatures continues / Rolling applications'
                               else 'Date limite / Deadline: ' || o.deadline::text end,
                          o.summary_fr, o.summary_en, o.eligibility_fr, o.eligibility_en), 6000), 'fr'
      from public.opportunities o
     where o.status = 'published' and (o.rolling or o.deadline >= current_date)
  ),
  scored as (
    select d.*, greatest(
             case when qs.fr is not null then ts_rank(to_tsvector('french',  d.title || ' ' || d.body), qs.fr) else 0 end,
             case when qs.en is not null then ts_rank(to_tsvector('english', d.title || ' ' || d.body), qs.en) else 0 end) as rank
      from docs d, qs
     where (qs.fr is not null and to_tsvector('french',  d.title || ' ' || d.body) @@ qs.fr)
        or (qs.en is not null and to_tsvector('english', d.title || ' ' || d.body) @@ qs.en)
  )
  select kind, id, slug, title, body, lang, rank::real from scored
   order by rank desc limit least(greatest(coalesce(lim, 8), 1), 12);
$$;
revoke all on function public.assistant_search(text, int) from public, anon;
grant execute on function public.assistant_search(text, int) to authenticated;

-- ---------- Assistant quota ---------------------------------------------------------
-- One row per question: who and when, token counts and outcome. The QUESTION TEXT AND
-- THE ANSWER ARE NOT STORED. Users read their own rows; rows are written only through
-- the two functions below; erased with the account.
create table public.assistant_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  model text,
  input_tokens int,
  output_tokens int,
  sources int,
  outcome text check (outcome in ('answered', 'no_sources', 'refused', 'error'))
);
create index assistant_usage_user_idx on public.assistant_usage (user_id, created_at desc);
alter table public.assistant_usage enable row level security;
create policy usage_own_read on public.assistant_usage for select to authenticated using (user_id = auth.uid());

create or replace function public.assistant_daily_limit() returns int language sql immutable as $$ select 20 $$;

create or replace function public.assistant_remaining() returns int
language sql stable security definer set search_path = public as $$
  select greatest(public.assistant_daily_limit() - count(*)::int, 0)
    from public.assistant_usage where user_id = auth.uid() and created_at > now() - interval '24 hours';
$$;

-- Reserve one question for the caller, or refuse when the daily limit is reached.
create or replace function public.assistant_claim() returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); rid uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  perform pg_advisory_xact_lock(hashtext('assistant:' || uid::text));
  if (select count(*) from public.assistant_usage where user_id = uid and created_at > now() - interval '24 hours')
     >= public.assistant_daily_limit() then
    raise exception 'Daily assistant limit reached';
  end if;
  insert into public.assistant_usage (user_id) values (uid) returning id into rid;
  return rid;
end $$;

-- Record the outcome of the caller's own, not-yet-recorded reservation.
create or replace function public.assistant_record(rid uuid, p_model text, p_in int, p_out int, p_sources int, p_outcome text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.assistant_usage
     set model = left(p_model, 80), input_tokens = greatest(p_in, 0), output_tokens = greatest(p_out, 0),
         sources = greatest(p_sources, 0), outcome = p_outcome
   where id = rid and user_id = auth.uid() and outcome is null;
  if not found then raise exception 'Unknown or already recorded reservation'; end if;
end $$;

revoke all on function public.assistant_remaining() from public, anon;
revoke all on function public.assistant_claim() from public, anon;
revoke all on function public.assistant_record(uuid, text, int, int, int, text) from public, anon;
grant execute on function public.assistant_remaining() to authenticated;
grant execute on function public.assistant_claim() to authenticated;
grant execute on function public.assistant_record(uuid, text, int, int, int, text) to authenticated;
