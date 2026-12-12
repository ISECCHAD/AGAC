# AGAC INTELLIGENCE — Product Architecture (Step 1)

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
| formation | `/formation[/:slug]` | `/learning[/:slug]` | Live (catalogue, enrolment, progress) |
| datalab | `/data-lab[/:slug]` | `/data-lab[/:slug]` | Live (research library) |
| connect | `/connect[/:slug]` | `/connect[/:slug]` | Live (directory, moderated communities) |
| innovation | `/innovation-opportunites[/:slug]` | `/innovation-opportunities[/:slug]` | Live (verified opportunities, saved items) |
| assistant | `/assistant` | `/assistant` | Preview (AI answers from published content, with citations; needs the Edge Function) |
| partners | `/partenaires[/:slug]` | `/partners[/:slug]` | Live |
| archive | `/agac-2025` | `/agac-2025` | Live (figures "declared") |
| news | `/actualites` | `/news` | Live (honest empty state) |
| contact | `/contact` | `/contact` | Live (mailto hand-off) |
| explore / sign-in / sign-up | … | … | Live / Unavailable until Phase 3 |
| admin | `/admin/partenaires` | `/admin/partners` | Local prototype |
| design system | `/systeme-de-design` | `/design-system` | Live |

**Navigation model.** A utility bar holds institutional links, account and language;
the main bar holds the five platform pillars and the primary action
("Explore the platform"). Below 1280 px everything moves to a drawer.
The future authenticated workspace (`/fr/espace`, `/en/workspace`) gets its own
side navigation inside the same shell.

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
| 4 Learning & Data Lab | News CMS, research library, course catalogue, enrolment & progress, unified search, account deletion | **Delivered** (quizzes, cohorts and certificates → V2) |
| 5 Intelligence & Connect | Emissions dashboard (sourced data, map, CSV), consent-based directory, moderated communities | **Delivered** (territorial indicators, MapLibre, alumni, messaging → later) |
| 6 Innovation & AI | Verified opportunities directory, saved items, document assistant (retrieval over published content, cited answers, daily quota) | **Delivered** (project showcase, matchmaking, semantic search → later) |
| 7 QA & launch | Security review and fixes, headers/CSP, error recovery, prerendered heads, robots/sitemap, Lighthouse and axe audits, draft privacy notice, launch checklist | **Delivered** (live checks listed in `LAUNCH-CHECKLIST.md`) |
