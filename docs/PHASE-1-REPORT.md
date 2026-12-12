# Phase 1 report — Product foundation

## 1. Implemented
- **Design system "Nature Meets Intelligence"**: semantic tokens (`src/styles/tokens.css`), Tailwind mapping, Manrope + Inter type scale, components (`src/components/ui.tsx`), living reference page `/fr/systeme-de-design`.
- **Bilingual architecture**: `/fr` (default) and `/en`, localised slugs, page-preserving FR/EN switch, `hreflang` + canonical, `<html lang>`, localised number/date formatting. Every string is a `{fr, en}` pair, so a missing translation fails the TypeScript build.
- **Homepage**: all 13 sections in the brief.
- **Climate Intelligence preview**: map of Africa generated from Natural Earth data (Chad as reference territory, Sahel as the next stage), and a catalogue of 6 indicators with full metadata (definition, unit, coverage, period, resolution, source, update, methodology, limitations, classification). It includes filters. It shows **no values**.
- **AGAC 2025 archive**: activities, participation, outputs, outcomes, lessons and ambitions kept in separate sections. Every figure is marked *declared*.
- **Partner directory** (`/fr/partenaires`): the official FR/EN introduction, edition tabs, category filter, search, profile pages and a transparency note.
- **Partner CMS prototype** (`/fr/admin/partenaires`): add, edit, upload logo, write FR/EN descriptions, set categories, document contributions, set display order, and move records between draft, pending, published and archived. It has publish guards and an audit log.
- **Supabase schema** with RLS, a publish guard and an audit trigger (`supabase/migrations/0001_foundation.sql`). It has not been applied yet.

## 2. Fully functional (verified)
- 14 end-to-end checks pass on every run (3 consecutive runs). They cover: the redirect to `/fr`, the language switch keeping the current page, hreflang, partner profiles, hiding unpublished records from both pages and search, the search empty state, publication being blocked by an undocumented category, contact form validation and focus, the 404 page and the mobile drawer.
- axe-core (WCAG 2.0/2.1/2.2 A+AA plus best practices) reports **0 violations** on 11 pages.
- Production build: main JS 91 KB gzip; secondary pages are code-split (1–6 KB each); the map is 25 KB of inline SVG with no map library.

## 3. Incomplete / intentionally not built
- Authentication. The sign-in and sign-up pages state they are unavailable until Phase 3.
- The CMS stores data only in this browser. It is **not secured** and the screen says so.
- No climate data is connected. Only the chart component uses data, and it is labelled as fictitious.
- The Formation, Data Lab, Connect and Innovation modules are status pages only.
- News has no articles. SEO prerendering/SSR is not done yet.

## 4. Dependencies required
- A Supabase project (Auth, Postgres, Storage, Edge Functions).
- Data pipelines for CHIRPS, ERA5 (CDS API key), MODIS, JRC GSW, NEX-GDDP and PRESASS.
- AGAC's official documents to validate the figures, partner relationships and logo permissions.

## 5. Critical issues for AGAC to resolve
1. **Ministries: 4 or 5?** The brief says four (§18) and five (§19). The archive shows 4 and flags the conflict.
2. **Partner categories and contributions** are undocumented, so none are shown publicly.
3. **Logo usage permission** is marked "to confirm" for every partner.
4. **Held back from publication:** the coat of arms of the Republic of Chad (it implies state endorsement and needs written authorisation) and two logos with no organisation name (the "YL" Chad logo and the cardinal logo).
5. **Names to confirm:** "Global Call" (GCAP?) and CEFOD's full name. Partner website URLs are marked unverified.
6. **Contact address:** `src/config/site.ts` currently routes to the account email. Confirm the official address.
7. **Indicator source descriptions** should be reviewed by the data lead.

## 6. Acceptance checklist — Phase 1
- [x] User need defined for every module (ARCHITECTURE.md §1)
- [x] Responsive at 390 / 1280 / 1440 px
- [x] Interactions work (search, filters, language, drawer, forms, CMS)
- [x] No invented data, partners, categories, contributions or impact claims
- [x] FR and EN complete (enforced by the compiler)
- [x] Loading, empty, unavailable, error and access states present
- [x] Accessibility audited (axe, 0 violations); keyboard search (⌘/Ctrl K); skip link; reduced motion
- [ ] Security enforced server-side → Phase 3 (schema ready)
- [ ] Partner data validated by AGAC → blocked on the documents listed above

## 7. Recommended next phase
Phase 2/3 together: connect Supabase, apply the migration, move the partner CMS onto the repository adapter (same interface as `src/lib/partnerStore.ts`), and add Supabase Auth with admin/editor roles. Then add the news CMS and prerendering for SEO.
