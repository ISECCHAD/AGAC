# Connecting AGAC Intelligence to Supabase

About 20 minutes. You need a Supabase account (free tier is enough to start).
Until these steps are done the site runs in **local mode**: public pages work,
accounts are shown as "not open yet", and the partner admin is a browser-only prototype.

## 1. Create the project
1. https://supabase.com → **New project**. Pick a region close to your users (e.g. `eu-west` / Frankfurt or Paris for Chad).
2. Save the database password in your password manager.

## 2. Apply the schema and the 2025 partner register
With the Supabase CLI (recommended):
```bash
npm i -g supabase
```
```bash
supabase link --project-ref <your-project-ref>
```
```bash
supabase db push
```
Or paste `supabase/migrations/0001_foundation.sql`, then `0002_seed_partners_2025.sql`, then
`0003_news_library_account.sql` (news, research library, account deletion), then
`0004_learning_catalogue.sql` (courses, modules, enrolments, progress), then
`0005_connect.sql` (directory view, communities, posts, moderation, reports), then
`0006_innovation_assistant.sql` (opportunities, saved opportunities, assistant search and quota), then
`0007_partner_logos_authorised.sql`, `0008_partners_identified_flag.sql` and `0009_partner_notes_cardinals_yali.sql`
(partner logo permissions and notes, as instructed by ISEC CHAD in December 2026), then
`0010_quizzes_certificates.sql` (module quizzes graded on the server, certificates issued on verified completion,
public verification by code), then
`0011_arabic.sql` (optional Arabic columns `_ar`, Arabic accepted as article and profile language) into **SQL Editor** and run each one, in that order.
All migrations are non-destructive.

## 3. Storage for uploaded logos
1. **Storage → New bucket** → name `logos`, **Public bucket: on**.
2. In **SQL Editor**, run:
```sql
create policy logos_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.is_staff());
create policy logos_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.is_staff());
```

## 4. Authentication settings
**Authentication → URL Configuration**
- Site URL: your production URL (`https://agac-intelligence.org`)
- Redirect URLs: add `https://agac-intelligence.org/**` and `http://localhost:5173/**`

**Authentication → Providers → Email**: keep "Confirm email" **on**. Set the minimum password length to **10**, to match the form.

**Authentication → Emails**: before launch, configure a custom SMTP sender (the built-in one is rate-limited) and translate the templates into French.

## 5. Connect the front-end
Copy `.env.example` to `.env.local` and fill in the values from **Project Settings → API**:
```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```
In Lovable / Vercel / Netlify, set the same two variables in the project's environment settings,
plus `VITE_SITE_URL=https://agac-intelligence.org` (canonical links and sitemap).
The Content-Security-Policy in `public/_headers` / `vercel.json` allows `https://*.supabase.co`;
if you use a Supabase custom domain, add it to `connect-src` and `img-src`.
**Never** put the `service_role` key in a `VITE_` variable: it would be shipped to every browser.

## 6. Create the first administrator
1. Sign up on the site (`/fr/inscription`) and confirm your email.
2. In **SQL Editor**, run:
```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'you@your-domain.org';
```
3. Sign out and back in. **Mon espace** now shows "Gestion des partenaires" and "Utilisateurs et rôles". From then on, grant editor/admin roles from `/fr/admin/utilisateurs`; no SQL is needed.

## 7. Check it works
- Visit `/fr/partenaires` while signed out: 12 partners are shown.
- In **Table Editor → partners**, 3 records are `pending_validation` and are not shown publicly.
- As admin, open a pending record, then try to tick "documented" without an evidence reference. The form refuses, and so does the database.
- `/fr/actualites` and `/fr/data-lab` show "no content published yet" until an admin publishes something from `/fr/admin/actualites` or `/fr/admin/bibliotheque`.
- `/fr/formation` shows "no courses published yet" until an admin publishes a course from `/fr/admin/formations`. A course needs FR and EN titles and summaries, a duration, a theme and at least one module. Enrolment stays closed until an admin opens it.
- As admin, add a quiz to every module of a course that offers a certificate (`/fr/admin/formations`). A learner who passes every quiz can request the certificate on the course page; anyone can check it at `/fr/certificats/<code>`.
- A test account can delete itself from **Mon espace → Supprimer mon compte**. The last administrator cannot.

## Security model in one paragraph
The anon key is public by design. Every table has Row Level Security. Visitors can read only published rows, through the `public_partners` view. Internal notes and evidence references live in staff-only tables. Only `editor`/`admin` users can write, and only `admin` can publish. An editor's change to published content sends it back to validation. Every change is written to `audit_logs`. Articles and library documents follow the same rules: an article needs a body to be published; a document needs authors, a date, a source, a theme and a region. Account deletion runs through `delete_my_account()`, which only ever deletes the caller. Other members' profiles are readable only through the `directory` view, which lists people who consented, with a fixed set of columns. Community discussions are readable only by members and moderators; only moderators can hide posts, and only admins appoint moderators. These rules are tested by `npm run test:db`.

## Refreshing the emissions data
The emissions dashboard does not need Supabase. Its data is a file in the repository:
`src/data/emissions.generated.json`, built from Our World in Data and pinned to one commit.
To refresh it, run `npm run data:emissions`. Review the diff: the page shows the new commit and date.
Then rebuild and redeploy.

## The document assistant (Edge Function `assistant`)
The assistant runs on the server. The Anthropic API key is stored only as a secret of the Supabase function. It is never in the website's code.

1. Create an API key in the Claude Console (platform.claude.com → API keys). Give it a spending limit in the Console.
2. Store it as a function secret, then deploy the function:
```bash
supabase secrets set ANTHROPIC_API_KEY=<your key>
```
```bash
supabase secrets set ASSISTANT_ALLOWED_ORIGINS=https://agac-intelligence.org
```
```bash
supabase functions deploy assistant
```
Keep JWT verification on (the default): only signed-in members can call the function.
`SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided to the function automatically. The function never uses the service-role key: it searches and records usage with the member's own rights.

**What it does.** It reserves one question from the member's daily quota (20 per 24 hours, set in `assistant_daily_limit()`). It searches published content only (`assistant_search`): articles, library documents, courses and open opportunities. If nothing matches, it says so without calling the model. Otherwise it sends up to 8 excerpts to Claude (`claude-opus-5-5`) with citations turned on, and returns the cited answer. Server-side fallback is on: if the model declines a request for safety reasons, the API retries it on a suitable fallback model.

**What is stored.** Only counts per question are stored in `assistant_usage`: tokens, number of sources and outcome. The question and the answer are not stored. The member's question and the excerpts are sent to Anthropic to generate the answer. The page says so.

**If the function is not deployed** or the key is missing, the page says the assistant is not enabled. The rest of the site works normally.

`npm run test:assistant` type-checks the function against the Anthropic SDK and tests its logic without calling the API.
