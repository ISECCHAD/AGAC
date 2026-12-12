# Phase 2–3 report — Institutional platform, authentication and user management

## 1. Implemented
- **Supabase backend (opt-in):** setting `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` switches the app from local mode to server mode. The Supabase library loads on demand, so the local build is unaffected.
- **Database schema** (`supabase/migrations/0001_foundation.sql`), rewritten and hardened:
  - Internal notes and evidence references moved to staff-only tables (`partner_internal`, `partner_evidence`). Row Level Security filters rows, not columns, so the Phase 1 draft would have exposed them.
  - Only admins can publish. An editor's change to a published record or its edition data sends it back to `pending_validation`.
  - "Documented" requires an evidence reference on file. Categories and contributions require "documented".
  - Every partner, edition, evidence, note and role change is audited with the acting user.
  - Each sign-up automatically gets a private profile and the `learner` role.
  - SVG logo uploads are refused, because SVG files can contain scripts.
- **Seed** (`0002_seed_partners_2025.sql`): generated from `src/content/partners.seed.ts` by `npm run gen:seed`, so the database and the front-end cannot drift apart.
- **Authentication:** sign-in by password or email link, sign-up with explicit consent, forgot-password and new-password flows, sign-out. Supabase errors are turned into clear French and English messages, and `?next=` is checked against open redirects.
- **Workspace** (`/fr/espace`): role badges and role-based shortcuts, the status of each module, and a profile form (name, language, country, bio, visibility, directory and messaging consent).
- **Partner admin (server mode):** the screen says which backend it is using. Editors prepare and submit; only admins see "Validate & publish". It has an evidence-reference field and uploads logos to Storage. Server refusals are shown to the user, never swallowed, and the audit log is read from the database.
- **Users & roles** (`/fr/admin/utilisateurs`): admins only. Admins grant and remove roles but can't remove their own admin role.
- **Loading and error states** for every partner list, with a retry option.

## 2. Verified
| Suite | Command | Result |
|---|---|---|
| Database security: migrations in real Postgres (PGlite), tested as anon / learner / editor / admin | `npm run test:db` | **45/45** |
| Local-mode browser checks | `npm run test:e2e` | **14/14** |
| Server-mode UI checks with a **mocked** Supabase API | `npm run test:e2e:supabase` | **28/28** |
| Accessibility (axe-core, WCAG 2.2 AA) | `npm run test:a11y` | **0 violations**, 17 page checks |

The mocked checks prove the interface handles Supabase responses correctly. They do **not** prove the live project's configuration. That still needs the 10-minute check in `SUPABASE-SETUP.md` §7.

## 3. Not done / known limits
- **Not run against a live Supabase project.** None was provided, and this environment can't reach `*.supabase.co`.
- The news CMS (articles, review workflow) is not built yet.
- Account deletion is promised in the sign-up text but has no self-service button yet. Until then, an admin deletes the user in Supabase (cascades to profile and roles). Add this before public launch.
- The default Supabase email sender is rate-limited, and its templates are English-only. Configure custom SMTP and French templates before launch.
- The member directory (AGAC Connect) is not built. Consent flags are stored, ready for it.

## 4. Dependencies required from AGAC
1. A Supabase project and the first admin's email (`SUPABASE-SETUP.md`).
2. A production domain, for the auth redirect URLs.
3. The Phase 1 open items still apply: the 4-vs-5 ministries figure, partner evidence and logo permissions, the three held-back logos, and the contact address.

## 5. Acceptance checklist
- [x] Permissions enforced server-side (RLS + triggers), not only in the UI
- [x] Every role tested against real Postgres policies
- [x] French and English complete for all new screens (enforced by the compiler)
- [x] Loading, empty, error, access-denied and unavailable states
- [x] No secret in front-end code; anon key only
- [x] Accessibility audited
- [ ] Verified on a live Supabase project (blocked: no project yet)
- [ ] Self-service account deletion
- [ ] Custom SMTP and French email templates

## 6. Recommended next step
Create the Supabase project and run `SUPABASE-SETUP.md` (I can guide you through it). Then Phase 4: the news CMS, account deletion and the Data Lab research library.
