# Phase 4 report — News CMS, Data Lab library, account deletion

## What was built

| Area | Where | Notes |
|---|---|---|
| News & Insights (public) | `/fr/actualites`, `/en/news`, `…/:slug` | Category filter, featured article, separate FR and EN versions linked as translations. An article without a translation is labelled honestly. Drafts are never served. |
| News CMS | `/fr/admin/actualites`, `/en/admin/news` | Editors write, preview and submit. Only admins see "Validate & publish" and "Delete". "Translate" creates the other-language version in the same translation group. |
| Data Lab research library | `/fr/data-lab`, `…/:slug` | Search, plus filters by type, theme, region and language. The detail page shows full metadata, references and a ready-to-copy citation. |
| Library CMS | `/fr/admin/bibliotheque`, `/en/admin/library` | Each row shows which metadata is missing. Publishing stays disabled until authors, date, source, theme and region are all filled. |
| Account deletion | Mon espace → Supprimer mon compte | The user types SUPPRIMER/DELETE to confirm. The last administrator is refused, with an explanation. Content and audit entries are kept but no longer linked to the person. |
| Safe article formatting | `src/components/RichText.tsx` | Supports headings, lists, quotes, bold, italic and links. It builds React elements only, never raw HTML, and accepts only https or site-relative links. |

**The database enforces every rule.** The interface hides buttons for convenience only. The rules live in `supabase/migrations/0003_news_library_account.sql`:
- Row Level Security (RLS) on each table.
- Publish guards.
- Admin-only publishing.
- A function that deletes only the calling user's account.

## Verification
- `npm run test:db`: **75/75**, run on the real SQL. It covers:
  - visitors cannot see drafts or future-dated articles;
  - an editor cannot publish or delete;
  - the publish guards for missing body or metadata;
  - links must be https;
  - one version per language;
  - account deletion: own account only, last admin blocked, audit row written, foreign keys cleared.
- Mocked-Supabase browser suite: **72/72**, including 8 axe scans of pages with data (news, article, library, publication, both CMS screens, the editor drawer, and the account page with the delete form).
- Local-mode browser suite: **14/14**.
- axe on 16 local-mode pages: **0 violations**.

**A bug the tests caught:** an unrecognised category label would have crashed the News page. Labels now fall back safely.

## Honest status
- No article or document is pre-loaded. Both pages say so until AGAC publishes real content. No placeholder content is shown.
- These features need the Supabase project to be live. In local mode the pages explain that they are not yet connected.
- Not done yet:
  - search across articles and documents in the global search box;
  - file uploads for documents (the library links to an official https source instead);
  - the course catalogue (AGAC Formation);
  - AI summaries (they stay "planned" and will cite their sources when built).

## Needed from AGAC
1. The first real articles (FR and EN) and the first library documents, each with its source.
2. Who will be editors and who will be administrators. Have at least two admins, so that one can delete their account if needed.
3. All earlier open items still stand:
   - whether 4 or 5 ministries took part;
   - evidence and logo permissions for the partners;
   - the 3 logos held back;
   - the contact email;
   - the Supabase project and the production domain;
   - SMTP and email templates.
