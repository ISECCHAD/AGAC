-- =============================================================================
-- AGAC INTELLIGENCE — AGAC Formation: module quizzes and certificates
--
-- Principles
-- - A quiz belongs to one module. Questions and options are public once the course
--   is published; the ANSWER KEY is a separate table that only staff can read.
-- - Learners never write attempts directly: submit_quiz_attempt() grades on the
--   server, against the key, and records the result. Attempts are limited.
-- - A certificate is issued ONLY by request_certificate(), which checks verified
--   completion: the course offers certificates, the learner is enrolled, and every
--   module has a quiz that the learner has passed. Self-recorded progress never counts.
-- - Anyone can check a certificate with its code (verify_certificate), which returns
--   only the holder's name as printed, the course, the date and its status.
-- - Administrators can revoke a certificate, with a reason; the revocation is logged.
-- Non-destructive: new tables, one new column (courses.certificate_enabled, default false).
-- Tested by scripts/test-db.mjs.
-- =============================================================================

-- ---------- Quizzes ----------------------------------------------------------
create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null unique references public.course_modules(id) on delete cascade,
  pass_mark int not null default 70 check (pass_mark between 50 and 100),   -- percent
  max_attempts int not null default 3 check (max_attempts between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  position int not null default 1 check (position > 0),
  prompt_fr text not null default '' check (char_length(prompt_fr) <= 1000),
  prompt_en text not null default '' check (char_length(prompt_en) <= 1000),
  multiple boolean not null default false,          -- true: several answers may be right
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (prompt_fr <> '' or prompt_en <> '')
);
create index quiz_questions_quiz_idx on public.quiz_questions (quiz_id, position);

create table public.quiz_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  position int not null default 1 check (position > 0),
  label_fr text not null default '' check (char_length(label_fr) <= 500),
  label_en text not null default '' check (char_length(label_en) <= 500),
  created_at timestamptz not null default now(),
  check (label_fr <> '' or label_en <> '')
);
create index quiz_options_question_idx on public.quiz_options (question_id, position);

-- Answer key: staff only. Kept apart so no public query can ever reach it.
create table public.quiz_option_keys (
  option_id uuid primary key references public.quiz_options(id) on delete cascade,
  is_correct boolean not null default false
);

-- Staff edits to a published course's quiz send the course back to review (same rule as modules).
create or replace function public.quiz_requires_review() returns trigger
language plpgsql set search_path = public as $$
declare mid uuid;
begin
  if public.is_end_user() and not public.has_role('admin') then
    if tg_table_name = 'quizzes' then mid := coalesce(new.module_id, old.module_id);
    elsif tg_table_name = 'quiz_questions' then
      select q.module_id into mid from public.quizzes q where q.id = coalesce(new.quiz_id, old.quiz_id);
    elsif tg_table_name = 'quiz_options' then
      select q.module_id into mid from public.quiz_questions qq join public.quizzes q on q.id = qq.quiz_id where qq.id = coalesce(new.question_id, old.question_id);
    else
      select q.module_id into mid from public.quiz_options o join public.quiz_questions qq on qq.id = o.question_id join public.quizzes q on q.id = qq.quiz_id
       where o.id = coalesce(new.option_id, old.option_id);
    end if;
    update public.courses c set status = 'pending_validation'
      from public.course_modules m where m.id = mid and c.id = m.course_id and c.status = 'published';
  end if;
  if tg_op = 'UPDATE' and tg_table_name in ('quizzes', 'quiz_questions') then new.updated_at := now(); end if;
  return coalesce(new, old);
end $$;
create trigger quiz_review before insert or update or delete on public.quizzes for each row execute function public.quiz_requires_review();
create trigger quiz_review before insert or update or delete on public.quiz_questions for each row execute function public.quiz_requires_review();
create trigger quiz_review before insert or update or delete on public.quiz_options for each row execute function public.quiz_requires_review();
create trigger quiz_review before insert or update or delete on public.quiz_option_keys for each row execute function public.quiz_requires_review();
create trigger audit after insert or update or delete on public.quizzes for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.quiz_questions for each row execute function public.audit_row();
create trigger audit after insert or update or delete on public.quiz_options for each row execute function public.audit_row();

alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options enable row level security;
alter table public.quiz_option_keys enable row level security;

create or replace function public.quiz_is_public(qid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.quizzes q join public.course_modules m on m.id = q.module_id
                 join public.courses c on c.id = m.course_id where q.id = qid and c.status = 'published');
$$;
grant execute on function public.quiz_is_public(uuid) to anon, authenticated;

create policy quizzes_public_read on public.quizzes for select using (public.quiz_is_public(id));
create policy quizzes_staff_all on public.quizzes for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy questions_public_read on public.quiz_questions for select using (public.quiz_is_public(quiz_id));
create policy questions_staff_all on public.quiz_questions for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy options_public_read on public.quiz_options for select
  using (exists (select 1 from public.quiz_questions qq where qq.id = question_id and public.quiz_is_public(qq.quiz_id)));
create policy options_staff_all on public.quiz_options for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy keys_staff_all on public.quiz_option_keys for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Saves a module's whole quiz in one transaction. SECURITY INVOKER: runs with the caller's
-- rights, so RLS (staff only) and the review triggers apply as for direct edits.
-- payload: {"pass_mark": 70, "max_attempts": 3, "questions": [{"prompt_fr", "prompt_en", "multiple",
--           "options": [{"label_fr", "label_en", "is_correct"}]}]}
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
    insert into public.quiz_questions (quiz_id, position, prompt_fr, prompt_en, multiple)
    values (qid, qn, coalesce(trim(q ->> 'prompt_fr'), ''), coalesce(trim(q ->> 'prompt_en'), ''), coalesce((q ->> 'multiple')::boolean, false))
    returning id into question_id;
    onum := 0;
    for o in select * from jsonb_array_elements(q -> 'options') loop
      onum := onum + 1;
      insert into public.quiz_options (question_id, position, label_fr, label_en)
      values (question_id, onum, coalesce(trim(o ->> 'label_fr'), ''), coalesce(trim(o ->> 'label_en'), ''))
      returning id into option_id;
      insert into public.quiz_option_keys (option_id, is_correct) values (option_id, coalesce((o ->> 'is_correct')::boolean, false));
    end loop;
  end loop;
  return qid;
end $$;
revoke all on function public.save_quiz(uuid, jsonb) from public, anon;
grant execute on function public.save_quiz(uuid, jsonb) to authenticated;

-- ---------- Attempts (graded on the server) -------------------------------------
-- Personal learning data: own rows and administrators only; deleted with the account.
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  score_pct int not null check (score_pct between 0 and 100),
  passed boolean not null,
  answers jsonb not null default '{}',
  submitted_at timestamptz not null default now()
);
create index quiz_attempts_user_idx on public.quiz_attempts (user_id, quiz_id);
alter table public.quiz_attempts enable row level security;
create policy attempts_own_read on public.quiz_attempts for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));
-- No insert / update / delete policy: only submit_quiz_attempt() writes here.

-- answers: {"<question_id>": ["<option_id>", ...], ...}
-- A question counts as right only when the chosen set equals the set of correct options.
create or replace function public.submit_quiz_attempt(p_quiz_id uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  qz public.quizzes;
  cid uuid;
  used int;
  total int := 0;
  right_n int := 0;
  q record;
  chosen uuid[];
  correct uuid[];
  result jsonb := '{}'::jsonb;
  pct int;
  ok boolean;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'Invalid answers'; end if;
  select * into qz from public.quizzes where id = p_quiz_id;
  if not found then raise exception 'Quiz not found'; end if;
  select m.course_id into cid from public.course_modules m join public.courses c on c.id = m.course_id
   where m.id = qz.module_id and c.status = 'published';
  if cid is null then raise exception 'Quiz not available'; end if;
  if not exists (select 1 from public.enrolments e where e.user_id = uid and e.course_id = cid) then
    raise exception 'Enrol in the course to take this quiz';
  end if;
  if exists (select 1 from public.quiz_attempts a where a.user_id = uid and a.quiz_id = qz.id and a.passed) then
    raise exception 'Quiz already passed';
  end if;
  select count(*) into used from public.quiz_attempts a where a.user_id = uid and a.quiz_id = qz.id;
  if used >= qz.max_attempts then raise exception 'No attempts left'; end if;

  for q in select id from public.quiz_questions where quiz_id = qz.id order by position, id loop
    total := total + 1;
    select coalesce(array_agg(distinct x::uuid order by x::uuid), '{}') into chosen
      from jsonb_array_elements_text(case when jsonb_typeof(p_answers -> q.id::text) = 'array' then p_answers -> q.id::text else '[]'::jsonb end) x
     where x ~ '^[0-9a-fA-F-]{36}$';
    select coalesce(array_agg(o.id order by o.id), '{}') into correct
      from public.quiz_options o join public.quiz_option_keys k on k.option_id = o.id
     where o.question_id = q.id and k.is_correct;
    ok := cardinality(correct) > 0 and chosen = correct;
    if ok then right_n := right_n + 1; end if;
    result := result || jsonb_build_object(q.id::text, ok);
  end loop;
  if total = 0 then raise exception 'This quiz has no questions yet'; end if;

  pct := floor(right_n * 100.0 / total);
  insert into public.quiz_attempts (user_id, quiz_id, score_pct, passed, answers)
  values (uid, qz.id, pct, pct >= qz.pass_mark, p_answers);
  return jsonb_build_object('score_pct', pct, 'passed', pct >= qz.pass_mark, 'pass_mark', qz.pass_mark,
    'attempts_left', qz.max_attempts - used - 1, 'questions', result);
end $$;
revoke all on function public.submit_quiz_attempt(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz_attempt(uuid, jsonb) to authenticated;

-- An administrator may grant a learner a fresh set of attempts (deletes failed attempts only).
create or replace function public.reset_quiz_attempts(p_user_id uuid, p_quiz_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.has_role('admin') then raise exception 'Only administrators can reset attempts'; end if;
  delete from public.quiz_attempts where user_id = p_user_id and quiz_id = p_quiz_id and not passed;
  get diagnostics n = row_count;
  insert into public.audit_logs (actor, table_name, row_id, action) values (auth.uid(), 'quiz_attempts', p_quiz_id::text, 'RESET');
  return n;
end $$;
revoke all on function public.reset_quiz_attempts(uuid, uuid) from public, anon;
grant execute on function public.reset_quiz_attempts(uuid, uuid) to authenticated;

-- ---------- Certificates ------------------------------------------------------------
alter table public.courses add column certificate_enabled boolean not null default false;

-- A course may offer certificates only if every module has a quiz with at least one
-- question, and every question has at least one correct option.
create or replace function public.course_certifiable(p_course_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.course_modules where course_id = p_course_id)
     and not exists (
       select 1 from public.course_modules m
        where m.course_id = p_course_id and (
          not exists (select 1 from public.quizzes q join public.quiz_questions qq on qq.quiz_id = q.id where q.module_id = m.id)
          or exists (select 1 from public.quizzes q join public.quiz_questions qq on qq.quiz_id = q.id
                      where q.module_id = m.id and not exists (
                        select 1 from public.quiz_options o join public.quiz_option_keys k on k.option_id = o.id
                         where o.question_id = qq.id and k.is_correct))));
$$;
revoke all on function public.course_certifiable(uuid) from public, anon;
grant execute on function public.course_certifiable(uuid) to authenticated;

create or replace function public.guard_certificate_enabled() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.certificate_enabled and (tg_op = 'INSERT' or not old.certificate_enabled) then
    if public.is_end_user() and not public.has_role('admin') then
      raise exception 'Only administrators can enable certificates';
    end if;
    if not public.course_certifiable(new.id) then
      raise exception 'Cannot enable certificates: every module needs a quiz with an answer key';
    end if;
  end if;
  return new;
end $$;
create trigger courses_certificate_guard before insert or update on public.courses
  for each row execute function public.guard_certificate_enabled();

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^AGAC-[0-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  holder_name text not null check (char_length(holder_name) between 2 and 120),
  course_title_fr text not null,
  course_title_en text not null,
  duration_hours numeric(5,1),
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_reason text check (revoked_reason is null or char_length(revoked_reason) <= 500),
  revoked_by uuid references auth.users(id) on delete set null
);
-- one valid certificate per learner and course
create unique index certificates_one_valid on public.certificates (user_id, course_id) where revoked_at is null;
alter table public.certificates enable row level security;
create policy certificates_own_read on public.certificates for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));
-- No insert / update / delete policy: only the functions below write here.

-- Unambiguous alphabet (no 0/O, 1/I/L): AGAC-2026-7KQM-X4TP
create or replace function public.new_certificate_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea := gen_random_bytes(8);
  s text := '';
  i int;
begin
  for i in 0..7 loop s := s || substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1); end loop;
  return 'AGAC-' || to_char(now(), 'YYYY') || '-' || substr(s, 1, 4) || '-' || substr(s, 5, 4);
end $$;
revoke all on function public.new_certificate_code() from public, anon, authenticated;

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
  insert into public.certificates (code, user_id, course_id, holder_name, course_title_fr, course_title_en, duration_hours)
  values (v_code, uid, c.id, nm, c.title_fr, c.title_en, c.duration_hours);
  return v_code;
end $$;
revoke all on function public.request_certificate(uuid, text) from public, anon;
grant execute on function public.request_certificate(uuid, text) to authenticated;

-- Public verification: minimal data, by exact code only (no listing, no search).
create or replace function public.verify_certificate(p_code text)
returns table (code text, holder_name text, course_title_fr text, course_title_en text, duration_hours numeric,
               issued_at timestamptz, revoked boolean, revoked_at timestamptz)
language sql stable security definer set search_path = public as $$
  select ce.code, ce.holder_name, ce.course_title_fr, ce.course_title_en, ce.duration_hours, ce.issued_at,
         ce.revoked_at is not null, ce.revoked_at
    from public.certificates ce
   where ce.code = upper(trim(p_code));
$$;
revoke all on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

create or replace function public.revoke_certificate(p_certificate_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role('admin') then raise exception 'Only administrators can revoke a certificate'; end if;
  if char_length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'A reason is required'; end if;
  update public.certificates set revoked_at = now(), revoked_reason = trim(p_reason), revoked_by = auth.uid()
   where id = p_certificate_id and revoked_at is null;
  if not found then raise exception 'Certificate not found or already revoked'; end if;
  insert into public.audit_logs (actor, table_name, row_id, action) values (auth.uid(), 'certificates', p_certificate_id::text, 'REVOKE');
end $$;
revoke all on function public.revoke_certificate(uuid, text) from public, anon;
grant execute on function public.revoke_certificate(uuid, text) to authenticated;

-- Unenrolling does not touch quiz attempts or certificates: a certificate, once
-- issued against verified completion, stays valid unless an administrator revokes it.
