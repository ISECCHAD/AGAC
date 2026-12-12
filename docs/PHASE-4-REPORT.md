# Phase 4 report — News CMS, Data Lab library, AGAC Formation catalogue, account deletion

## What was built

| Area | Where | Notes |
|---|---|---|
| News & Insights (public) | `/fr/actualites`, `/en/news`, `…/:slug` | Category filter, featured article, separate FR and EN versions linked as translations. An article without a translation is labelled honestly. Drafts are never served. |
| News CMS | `/fr/admin/actualites`, `/en/admin/news` | Editors write, preview and submit. Only admins see "Validate & publish" and "Delete". "Translate" creates the other-language version in the same translation group. |
| Data Lab research library | `/fr/data-lab`, `…/:slug` | Search, plus filters by type, theme, region and language. The detail page shows full metadata, references and a ready-to-copy citation. |
| Library CMS | `/fr/admin/bibliotheque`, `/en/admin/library` | Each row shows which metadata is missing. Publishing stays disabled until authors, date, source, theme and region are all filled. |
| Account deletion | Mon espace → Supprimer mon compte | The user types SUPPRIMER/DELETE to confirm. The last administrator is refused, with an explanation. Content and audit entries are kept but no longer linked to the person. |
| AGAC Formation catalogue | `/fr/formation`, `/en/learning`, `…/:slug` | Courses with level, format, duration, teaching languages, themes and a module-by-module syllabus. Search plus filters. Module content is open access once a course is published. |
| Enrolment and progress | Course page; Mon espace → Mes formations | Learners enrol only while an admin has enrolment open. They tick off modules and see a progress bar. Unenrolling erases that progress. Progress is labelled **self-recorded, not a certificate**. |
| Course CMS | `/fr/admin/formations`, `/en/admin/courses` | French and English fields side by side; add, reorder and delete modules. Admins publish and open or close enrolment. An editor's change to a published course sends it back to validation. |
| Unified search | Search box (Ctrl/⌘ K) | Now also finds published courses, documents and articles. It uses the public queries only, so drafts and courses under review never appear. |
| Safe article formatting | `src/components/RichText.tsx` | Supports headings, lists, quotes, bold, italic and links. It builds React elements only, never raw HTML, and accepts only https or site-relative links. |

**The database enforces every rule.** The interface hides buttons for convenience only. The rules live in `supabase/migrations/0003_news_library_account.sql`:
- Row Level Security (RLS) on each table.
- Publish guards.
- Admin-only publishing.
- A function that deletes only the calling user's account.

## Verification
- `npm run test:db`: **103/103**, run on the real SQL. It covers:
  - visitors cannot see drafts or future-dated articles;
  - an editor cannot publish or delete;
  - the publish guards for missing body or metadata;
  - links must be https;
  - one version per language;
  - courses: publish blocked without both languages, a duration, a theme or a module; enrolment refused while closed or under review; learners can't enrol others or write others' progress; editors can't see enrolments; unenrolling clears progress;
  - account deletion: own account only, last admin blocked, audit row written, foreign keys cleared, enrolments and progress erased.
- Mocked-Supabase browser suite: **113/113**, stable over 4 consecutive runs. It includes 12 axe scans of pages with data: news, article, library, publication, the CMS screens and editor drawers, the course catalogue, the course page (signed out and enrolled), and the account page with the delete form.
- Local-mode browser suite: **14/14**.
- axe on 19 local-mode pages: **0 violations**.

**A bug the tests caught:** an unrecognised category label would have crashed the News page. Labels now fall back safely.

## Honest status
- No article or document is pre-loaded. Both pages say so until AGAC publishes real content. No placeholder content is shown.
- These features need the Supabase project to be live. In local mode the pages explain that they are not yet connected.
- Learning data is personal. Only the learner and administrators can see enrolments and progress (editors cannot), it is not copied to the audit log, and it is erased with the account.
- Not done yet:
  - file uploads for documents (the library links to an official https source instead);
  - quizzes, assessments, cohorts and certificates (V2). Certificates will need verified completion, as the brief requires;
  - course authoring by the `trainer` role (only editors and admins can write today);
  - AI summaries (they stay "planned" and will cite their sources when built).

## Needed from AGAC
1. The first real articles (FR and EN), library documents (each with its source) and courses (FR and EN, with their modules).
2. Who will be editors and who will be administrators. Have at least two admins, so that one can delete their account if needed.
3. All earlier open items still stand:
   - whether 4 or 5 ministries took part;
   - evidence and logo permissions for the partners;
   - the 3 logos held back;
   - the contact email;
   - the Supabase project and the production domain;
   - SMTP and email templates.
