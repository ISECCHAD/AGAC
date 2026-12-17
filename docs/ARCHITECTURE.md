# AGAC INTELLIGENCE: Product and technical architecture

> Nature meets intelligence. This document defines the product before the pages:
> users, journeys, information architecture, data model and delivery plan.

## 1. User groups

| # | Group | Primary objective | Main tasks | Entry points | Permissions | Expected outcome |
|---|---|---|---|---|---|---|
| 1 | **Young climate leaders** | Build skills, network and credibility | Follow pathways, join communities, find opportunities | Home → Formation, Connect, Opportunities | `learner`, `leader`: own profile, enrolments, saved items | Completed pathway, verified certificate, active network |
| 2 | **Researchers & analysts** | Find reliable evidence fast | Explore indicators, inspect sources, read/cite publications | Search, Climate Intelligence, Data Lab | `researcher`: contribute publications (editorial review) | Traceable evidence with provenance |
| 3 | **Public decision-makers** | Understand risks and policy options | Read briefs, compare territories, export summaries | Policy briefs, indicator pages | Public read; optional account | Decisions informed by sourced data |
| 4 | **Institutional partners** | Visibility, collaboration, accountability | View their profile, propose content, follow outcomes | Partners, Contact | `partner`: view/propose edits to their own record | Accurate, documented recognition |
| 5 | **Trainers & educators** | Deliver quality learning | Author modules, run cohorts, assess learners | Formation (authoring) | `trainer`: own courses & cohorts | Delivered, measured courses |
| 6 | **Platform administrators** | Keep content accurate and secure | Validate, publish, archive, manage users and roles | Admin CMS | `editor` (prepare), `admin` (publish, roles) | Trustworthy, auditable platform |

## 2. Core user journey (cross-module)

```
Discover indicator ─▶ Inspect coverage & source ─▶ Read methodology & limits
        │                                                │
        ▼                                                ▼
Related publications (Data Lab) ─▶ Learning resource (Formation) ─▶ Experts / leaders (Connect)
        │                                                                     │
        └──────────────────────▶ Related opportunity (Innovation) ◀───────────┘
                                         │
                                  Save to workspace (SavedItems)
```

Shared metadata makes the links possible: every content type carries `themes[]`,
`geographies[]` (ISO / admin codes), `language` and `edition_id` where relevant.
Recommendations use only those shared tags plus consented profile interests.

## 3. Information architecture

**Public (localised slugs, `/fr/…` default, `/en/…`)**

| Key | FR | EN | Status |
|---|---|---|---|
| home | `/fr` | `/en` | Live |
| about | `/a-propos` | `/about` | Live |
| intelligence | `/intelligence-climatique` | `/climate-intelligence` | Preview (emissions dashboard live, OWID data; territorial indicators planned) |
| formation | `/formation[/:slug]` | `/learning[/:slug]` | Live (catalogue, enrolment, progress, module quizzes graded on the server, certificates on verified completion) |
| certificates | `/certificats[/:code]` | `/certificates[/:code]` | Live (public verification by code) |
| datalab | `/data-lab[/:slug]` | `/data-lab[/:slug]` | Live (research library) |
| connect | `/connect[/:slug]` | `/connect[/:slug]` | Live (directory, moderated communities) |
| innovation | `/innovations-opportunites-marketplace[/:slug]` | `/innovations-opportunities-marketplace[/:slug]` | Opportunities directory live (verified opportunities, saved items); micro-grants and catalytic financing planned. Former slugs `innovation-opportunites` / `innovation-opportunities` / `fonds-climat-marketplace` / `climate-fund-marketplace` redirect (app: `LEGACY_SLUGS`; hosts: `vercel.json`, `public/_redirects`, 301) |
| assistant | `/assistant` | `/assistant` | Preview (AI answers from published content, with citations; needs the Edge Function) |
| partners | `/partenaires[/:slug]` | `/partners[/:slug]` | Live |
| archive | `/agac-2025` | `/agac-2025` | Live (figures "declared") |
| news | `/actualites` | `/news` | Live (honest empty state) |
| contact | `/contact` | `/contact` | Live (mailto hand-off) |
| explore / sign-in / sign-up | `/explorer`, `/connexion`, `/inscription` | `/explore`, `/sign-in`, `/sign-up` | Live (accounts need Supabase) |
| workspace | `/espace` | `/workspace` | Live with Supabase (profile, enrolments, saved items, certificates, account deletion) |
| admin | `/admin/partenaires`, `/admin/utilisateurs`, `/admin/actualites`, `/admin/bibliotheque`, `/admin/formations`, `/admin/communautes`, `/admin/opportunites` | `/admin/partners`, `/admin/users`, `/admin/news`, `/admin/library`, `/admin/courses`, `/admin/communities`, `/admin/opportunities` | Live with Supabase, staff only (partners: local prototype without Supabase) |
| privacy | `/confidentialite` | `/privacy` | Draft, awaiting legal review |
| design system | `/systeme-de-design` | `/design-system` | Live |

**Navigation model.** A utility bar holds institutional links, account and language;
the main bar holds the five spaces in their original order (AGAC Intelligence,
AGAC Formation, AGAC Data Lab, AGAC Connect, AGAC Innovations, Opportunities and Market Place) and the
primary action ("Explore the platform"). Below 1280 px everything moves to a drawer.

## 4. Data model (target — Supabase/PostgreSQL)

```
auth.users ─1:1─ profiles ─1:n─ user_roles
editions ─1:n─ partner_editions ─n:1─ partners ─n:1─ media_assets
courses ─1:n─ modules ─1:n─ assessments ; enrollments (user × course)
publications ─n:m─ themes / geographies ; publication_references
climate_indicators ─n:1─ data_sources ; indicator_series (values, provenance)
communities, events, opportunities ─ shared themes / geographies
saved_items (user × polymorphic ref) ; notifications ; translations ; audit_logs
```

Principles: bilingual fields as `*_fr` / `*_en` columns for short text and a
`translations` table for long-form content; one partner row with one
`partner_editions` row per edition (history preserved); provenance on every
indicator value (`source_id`, `retrieved_at`, `method_version`); audit trigger on
every editorial table. Foundation SQL: `supabase/migrations/0001_foundation.sql`.

## 5. Roadmap

| Phase | Scope | State |
|---|---|---|
| 1 Product foundation | Architecture, design system, bilingual shell, homepage | **Delivered** |
| 2 Institutional platform | About, archive, partners, news, contact, CMS | **Delivered** (partner and news CMS on Supabase) |
| 3 Auth & users | Supabase Auth, profiles, roles, RLS | **Delivered** — awaiting a live Supabase project |
| 4 Learning & Data Lab | News CMS, research library, course catalogue, enrolment & progress, unified search, account deletion | **Delivered**; quizzes and certificates added in December 2026 (cohorts and advanced pathways → later) |
| 5 Intelligence & Connect | Emissions dashboard (sourced data, map, CSV), consent-based directory, moderated communities | **Delivered** (territorial indicators, MapLibre, alumni, messaging → later) |
| 6 Innovation & AI | Verified opportunities directory, saved items, document assistant (retrieval over published content, cited answers, daily quota) | **Delivered** (project showcase, matchmaking, semantic search → later) |
| 7 QA & launch | Security review and fixes, headers/CSP, error recovery, prerendered heads, robots/sitemap, Lighthouse and axe audits, draft privacy notice, launch checklist | **Delivered** (live checks listed in `LAUNCH-CHECKLIST.md`) |

### December 2026 programme (second master prompt)

| Stage | Scope | State |
|---|---|---|
| 1–3 | Audit, navigation, performance (full-body prerender of the preview, 1200 px images), home sections, quizzes and certificates | **Delivered** |
| 4 | Content migration | Not needed (content already in the platform) |
| 5 | Responsive layout and touch targets (320 to 1440 px) | **Delivered** |
| 6 | Final audits: links, languages, headers, accessibility, slow-phone loading | **Delivered** (`AUDIT-PLATEFORME-2026-12.md`) |
| Hero | Three-line headline, crossfading sequence of photographs of Chad (Ounianga, Ennedi, Zakouma, Lake Chad), photographs only, pause control | **Delivered** |
| 7 | Final documentation | **Delivered** (this file, `DEPLOIEMENT.md`, README, checklist) |

## 6. Technical architecture

**Rendering.** A single-page React application (Vite, React Router). Each public page is
also written as its own HTML file at build time (`scripts/prerender.mjs`):

| Build | Command | Prerender | Backend |
|---|---|---|---|
| Production | `npm run build` → `dist/` | Page heads only (title, description, canonical, hreflang, Open Graph), with Chromium | Supabase |
| Public preview | `npm run build:pages` → `dist-pages/` | Full page body from `src/entry-server.tsx`; the browser then hydrates it (`hydrateRoot`) | None (local mode) |
| Mocked tests | `npm run build:supabase-mock` → `dist-mock/` | None | Mocked Supabase API |

Code that needs the browser (motion, media queries, storage) reads it through
`useSyncExternalStore` or effects, so the server render and the first client render match
(`npm run test:hydration`).

**Local mode and Supabase.** `src/lib/supabase.ts` creates a client only when
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set. Without them, account features
say they are not open yet and the partner admin keeps its data in the browser. Every rule
that matters (who can read, write, publish, grade, issue a certificate) lives in the
database: Row Level Security, and SECURITY DEFINER functions with a pinned `search_path`.
The interface only hides what the database would refuse anyway.

**Languages.** `src/i18n/routes.ts` maps each route key to a French, an English and an Arabic slug (the Arabic slug is the English one, so URLs stay Latin). Arabic pages are written right to left (`dir="rtl"`, Tailwind logical classes, font Noto Sans Arabic loaded only for Arabic characters). Database text has optional `_ar` columns (migration 0011); `src/i18n/field.ts` picks the reader's language and falls back to French, then English;
the language switch swaps the slug and keeps the sub-path. Copy lives in `src/content/` as
`{ fr, en }` pairs. `LocaleProvider` sets `<html lang>`.

**Media.** Photos are WebP at 800, 1200 and sometimes 1600 px in `public/photos/`, each
listed in `src/content/photos.ts` with credit, licence and the date the licence was checked.
The home banner (`src/components/HeroMedia.tsx`) shows the photographs of `HERO_SEQUENCE`
(`src/content/backdrops.ts`), photographs of Chad only, never video: one at a time for seven
seconds, with a 1.5 s crossfade. The next photograph is loaded and decoded before it may
appear, the outgoing one stays opaque until it is covered, and a photograph that fails to load
is skipped. Only the first image loads with the page; nothing moves with reduced motion or data
saving. The home hero no longer uses the video slots described in `VIDEO-ASSETS.md`.

**Assistant.** `supabase/functions/assistant/` (Deno). It searches published content with the
member's own rights, sends cited excerpts to the Claude API, and records only counts. The API
key is a function secret; `npm run test:assistant` checks it never reaches the website bundle.

**Security headers.** Content-Security-Policy without inline scripts or styles, HSTS,
`frame-ancestors 'none'` and related headers, identical in `public/_headers` and
`vercel.json` (`npm run test:csp`, `npm run test:links`).

**Code layout.**

```
src/pages/        one file per page (admin pages prefixed Admin)
src/components/   shared UI: layout/, editorial (CMS forms), Quiz, HeroMedia, viz/ (map, charts)
src/content/      bilingual copy, partner and photo registers
src/lib/          Supabase access per area (auth, learning, connect, innovation, content)
src/i18n/         locales and localised routes
supabase/         migrations 0001–0011, assistant Edge Function
scripts/          builds, prerender, data generators, database and unit tests
tests/            browser tests (Playwright, axe)
```
