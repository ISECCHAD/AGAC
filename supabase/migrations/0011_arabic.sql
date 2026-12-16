-- 0011 — Arabic as a third language.
--
-- NON-DESTRUCTIVE: only adds nullable columns, widens two CHECK constraints and
-- replaces views/functions with versions that also return the Arabic fields.
-- No row is updated or deleted. Arabic is OPTIONAL everywhere: publishing rules
-- still require French and English only, and the site falls back to French
-- (marked lang="fr") when an Arabic field is empty.

-- ---------- Arabic columns ------------------------------------------------------
alter table public.editions       add column if not exists title_ar text check (char_length(title_ar) <= 200);
alter table public.media_assets   add column if not exists alt_ar text check (char_length(alt_ar) <= 500);
alter table public.partners       add column if not exists name_ar text check (char_length(name_ar) <= 300),
                                  add column if not exists description_ar text check (char_length(description_ar) <= 3000);
alter table public.partner_editions add column if not exists contribution_ar text check (char_length(contribution_ar) <= 3000);
alter table public.publications   add column if not exists abstract_ar text check (char_length(abstract_ar) <= 3000);
alter table public.courses        add column if not exists title_ar text check (char_length(title_ar) <= 200),
                                  add column if not exists summary_ar text check (char_length(summary_ar) <= 400),
                                  add column if not exists description_ar text check (char_length(description_ar) <= 50000),
                                  add column if not exists prerequisites_ar text check (char_length(prerequisites_ar) <= 2000);
alter table public.course_modules add column if not exists title_ar text check (char_length(title_ar) <= 200),
                                  add column if not exists body_ar text check (char_length(body_ar) <= 100000);
alter table public.communities    add column if not exists name_ar text check (char_length(name_ar) <= 120),
                                  add column if not exists description_ar text check (char_length(description_ar) <= 2000);
alter table public.opportunities  add column if not exists title_ar text check (char_length(title_ar) <= 200),
                                  add column if not exists summary_ar text check (char_length(summary_ar) <= 600),
                                  add column if not exists eligibility_ar text check (char_length(eligibility_ar) <= 4000);
alter table public.quiz_questions add column if not exists prompt_ar text check (char_length(prompt_ar) <= 1000);
alter table public.quiz_options   add column if not exists label_ar text check (char_length(label_ar) <= 500);
alter table public.certificates   add column if not exists course_title_ar text;

-- ---------- Locales: allow 'ar' (widening only) ---------------------------------
alter table public.articles drop constraint if exists articles_locale_check;
alter table public.articles add constraint articles_locale_check check (locale in ('fr', 'en', 'ar'));
alter table public.profiles drop constraint if exists profiles_preferred_locale_check;
alter table public.profiles add constraint profiles_preferred_locale_check check (preferred_locale in ('fr', 'en', 'ar'));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, preferred_locale)
  values (new.id,
          left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1), 'member'), 120),
          case when new.raw_user_meta_data->>'locale' in ('en', 'ar') then new.raw_user_meta_data->>'locale' else 'fr' end);
  insert into public.user_roles (user_id, role) values (new.id, 'learner');
  return new;
end $$;

-- ---------- Views: same columns, Arabic appended at the end ---------------------
create or replace view public.public_partners with (security_invoker = true) as
  select p.id, p.slug, p.name_fr, p.name_en, p.short_name, p.website,
         case when p.description_validated then p.description_fr end as description_fr,
         case when p.description_validated then p.description_en end as description_en,
         m.storage_path as logo_path, m.alt_fr, m.alt_en,
         pe.edition_id, pe.display_order, pe.contribution_documented,
         case when pe.contribution_documented then pe.categories else '{}'::partner_category[] end as categories,
         case when pe.contribution_documented then pe.contribution_fr end as contribution_fr,
         case when pe.contribution_documented then pe.contribution_en end as contribution_en,
         p.name_ar,
         case when p.description_validated then p.description_ar end as description_ar,
         m.alt_ar,
         case when pe.contribution_documented then pe.contribution_ar end as contribution_ar
  from public.partners p
  join public.partner_editions pe on pe.partner_id = p.id
  join public.editions e on e.id = pe.edition_id and e.is_public
  left join public.media_assets m on m.id = p.logo_id
  where p.status = 'published';

create or replace view public.community_overview with (security_invoker = false) as
  select c.id, c.slug, c.name_fr, c.name_en, c.description_fr, c.description_en, c.theme,
         (select count(*) from public.community_members m where m.community_id = c.id)::int as member_count,
         c.name_ar, c.description_ar
  from public.communities c where c.status = 'published';

-- ---------- Quizzes: the editor saves the Arabic prompt and options too ----------
create or replace function public.save_quiz(p_module_id uuid, p_payload jsonb) returns uuid
language plpgsql set search_path = public as $$
declare
  qid uuid;
  q jsonb; o jsonb;
  qn int := 0; onum int;
  question_id uuid; option_id uuid;
begin
  if not public.is_staff() then raise exception 'Only staff can edit quizzes'; end if;
  if jsonb_typeof(p_payload -> 'questions') <> 'array' or jsonb_array_length(p_payload -> 'questions') = 0 then
    raise exception 'A quiz needs at least one question';
  end if;
  select id into qid from public.quizzes where module_id = p_module_id;
  if qid is null then
    insert into public.quizzes (module_id, pass_mark, max_attempts)
    values (p_module_id, coalesce((p_payload ->> 'pass_mark')::int, 70), coalesce((p_payload ->> 'max_attempts')::int, 3))
    returning id into qid;
  else
    update public.quizzes set pass_mark = coalesce((p_payload ->> 'pass_mark')::int, pass_mark),
                              max_attempts = coalesce((p_payload ->> 'max_attempts')::int, max_attempts)
     where id = qid;
    delete from public.quiz_questions where quiz_id = qid;
  end if;
  for q in select * from jsonb_array_elements(p_payload -> 'questions') loop
    qn := qn + 1;
    if jsonb_typeof(q -> 'options') <> 'array' or jsonb_array_length(q -> 'options') < 2 then
      raise exception 'Question %: at least two options are required', qn;
    end if;
    if not exists (select 1 from jsonb_array_elements(q -> 'options') x where (x ->> 'is_correct')::boolean) then
      raise exception 'Question %: mark at least one correct option', qn;
    end if;
    if not coalesce((q ->> 'multiple')::boolean, false)
       and (select count(*) from jsonb_array_elements(q -> 'options') x where (x ->> 'is_correct')::boolean) > 1 then
      raise exception 'Question %: a single-answer question has exactly one correct option', qn;
    end if;
    insert into public.quiz_questions (quiz_id, position, prompt_fr, prompt_en, prompt_ar, multiple)
    values (qid, qn, coalesce(trim(q ->> 'prompt_fr'), ''), coalesce(trim(q ->> 'prompt_en'), ''),
            nullif(trim(q ->> 'prompt_ar'), ''), coalesce((q ->> 'multiple')::boolean, false))
    returning id into question_id;
    onum := 0;
    for o in select * from jsonb_array_elements(q -> 'options') loop
      onum := onum + 1;
      insert into public.quiz_options (question_id, position, label_fr, label_en, label_ar)
      values (question_id, onum, coalesce(trim(o ->> 'label_fr'), ''), coalesce(trim(o ->> 'label_en'), ''), nullif(trim(o ->> 'label_ar'), ''))
      returning id into option_id;
      insert into public.quiz_option_keys (option_id, is_correct) values (option_id, coalesce((o ->> 'is_correct')::boolean, false));
    end loop;
  end loop;
  return qid;
end $$;
revoke all on function public.save_quiz(uuid, jsonb) from public, anon;
grant execute on function public.save_quiz(uuid, jsonb) to authenticated;

-- ---------- Certificates: keep the Arabic course title on the certificate --------
create or replace function public.request_certificate(p_course_id uuid, p_holder_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.courses;
  nm text := regexp_replace(trim(coalesce(p_holder_name, '')), '\s+', ' ', 'g');
  missing int;
  v_existing text;
  v_code text;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if char_length(nm) < 2 or char_length(nm) > 120 or nm ~ '[[:cntrl:]<>]' then
    raise exception 'Enter your full name as it should appear (2 to 120 characters)';
  end if;
  select * into c from public.courses where id = p_course_id and status = 'published';
  if not found then raise exception 'Course not available'; end if;
  if not c.certificate_enabled then raise exception 'This course does not issue certificates'; end if;
  if not exists (select 1 from public.enrolments e where e.user_id = uid and e.course_id = c.id) then
    raise exception 'Enrol in the course first';
  end if;
  if not public.course_certifiable(c.id) then raise exception 'Certification requirements are incomplete for this course'; end if;
  select count(*) into missing from public.course_modules m
   where m.course_id = c.id and not exists (
     select 1 from public.quizzes q join public.quiz_attempts a on a.quiz_id = q.id
      where q.module_id = m.id and a.user_id = uid and a.passed);
  if missing > 0 then raise exception 'Completion not verified: % module quiz(zes) not passed yet', missing; end if;

  select ce.code into v_existing from public.certificates ce where ce.user_id = uid and ce.course_id = c.id and ce.revoked_at is null;
  if v_existing is not null then return v_existing; end if;

  loop
    v_code := public.new_certificate_code();
    exit when not exists (select 1 from public.certificates ce where ce.code = v_code);
  end loop;
  insert into public.certificates (code, user_id, course_id, holder_name, course_title_fr, course_title_en, course_title_ar, duration_hours)
  values (v_code, uid, c.id, nm, c.title_fr, c.title_en, nullif(c.title_ar, ''), c.duration_hours);
  return v_code;
end $$;
revoke all on function public.request_certificate(uuid, text) from public, anon;
grant execute on function public.request_certificate(uuid, text) to authenticated;

-- The result type gains a column, which CREATE OR REPLACE cannot do: the function
-- (not any data) is dropped and recreated with the same rights.
drop function if exists public.verify_certificate(text);
create function public.verify_certificate(p_code text)
returns table (code text, holder_name text, course_title_fr text, course_title_en text, duration_hours numeric,
               issued_at timestamptz, revoked boolean, revoked_at timestamptz, course_title_ar text)
language sql stable security definer set search_path = public as $$
  select ce.code, ce.holder_name, ce.course_title_fr, ce.course_title_en, ce.duration_hours, ce.issued_at,
         ce.revoked_at is not null, ce.revoked_at, ce.course_title_ar
    from public.certificates ce
   where ce.code = upper(trim(p_code));
$$;
revoke all on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- ---------- Assistant search: Arabic content is searchable too ------------------
-- Arabic words pass the "kept" filter unchanged (neither French nor English drops
-- them), so adding the Arabic fields to each document is enough for them to match.
create or replace function public.assistant_search(q text, lim int default 8)
returns table (kind text, id uuid, slug text, title text, body text, lang text, rank real)
language sql stable security invoker set search_path = public as $$
  with kept as (
    select coalesce(string_agg(w, ' '), '') as words
      from regexp_split_to_table(lower(left(q, 500)), '[^[:alpha:][:digit:]]+') w
     where char_length(w) > 1
       and to_tsvector('french', w) <> ''::tsvector and to_tsvector('english', w) <> ''::tsvector
       and w <> all (array['les','des','une','quel','quelle','quels','quelles','comment','pourquoi','quoi','quand',
                           'est','sont','peut','faut','what','which','how','why','who','when','where','can','does',
                           'ما','ماذا','كيف','لماذا','متى','أين','من','هل','في','على','إلى','عن','التي','الذي'])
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
                          'Date: ' || p.published_on::text, p.abstract_fr, p.abstract_en, p.abstract_ar), 6000), p.language
      from public.publications p
     where p.status = 'published'
    union all
    select 'course', c.id, c.slug, coalesce(nullif(c.title_fr, ''), c.title_en),
           left(concat_ws(E'\n\n', c.title_ar, c.summary_fr, c.summary_en, c.summary_ar, c.description_fr, c.description_en, c.description_ar,
                          (select string_agg(concat_ws(E'\n', m.title_fr, m.title_en, m.title_ar, m.body_fr, m.body_en, m.body_ar), E'\n\n' order by m.position)
                             from public.course_modules m where m.course_id = c.id)), 6000), 'fr'
      from public.courses c
     where c.status = 'published'
    union all
    select 'opportunity', o.id, o.slug, coalesce(nullif(o.title_fr, ''), o.title_en),
           left(concat_ws(E'\n\n', o.title_ar, 'Organisme / Organiser: ' || o.organiser,
                          case when o.rolling then 'Candidatures continues / Rolling applications'
                               else 'Date limite / Deadline: ' || o.deadline::text end,
                          o.summary_fr, o.summary_en, o.summary_ar, o.eligibility_fr, o.eligibility_en, o.eligibility_ar), 6000), 'fr'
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
