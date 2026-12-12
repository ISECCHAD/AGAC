# AGAC Intelligence

Pan-African Climate Intelligence & Governance Infrastructure — Académie de Gouvernance et d'Activisme Climatique.

AGAC Intelligence is an integrated AI-powered climate education and intelligence platform by ISEC CHAD, empowering young leaders through climate knowledge, data-driven insights, digital learning and action-oriented innovation across Africa.

React 18 · TypeScript · Vite · Tailwind CSS · React Router (Lovable-compatible stack).

```bash
npm install
npm run dev        # http://localhost:5173 → /fr
npm run build      # type-check + production build + prerendered page heads (needs Node 20.19+)
npm run gen:geo    # regenerate the Africa map paths (Natural Earth)
npm run gen:seed   # regenerate the partner seed SQL from src/content/partners.seed.ts
npm run data:emissions  # refresh the emissions dataset (Our World in Data, pinned commit, CC BY 4.0)
```

**Production.** Set `VITE_SITE_URL` (canonical links, sitemap). Security headers are in
`public/_headers` and `vercel.json`. Before going live, work through `docs/LAUNCH-CHECKLIST.md`.

**Backend.** Without environment variables the site runs in *local mode* (no accounts,
browser-only admin prototype). To connect Supabase, follow `docs/SUPABASE-SETUP.md`.

**Tests**
```bash
npm run test:db                      # 197 RLS/security tests on the real schema (PGlite)
npm run test:unit                    # safe sign-in redirects
npm run test:assistant               # type-check + unit tests of the assistant Edge Function (no API call)
npm run build && npx vite preview --port 4173   # then, in another terminal:
npm run test:e2e && npm run test:a11y && npm run test:csp
npm run build:supabase-mock && npx vite preview --outDir dist-mock --port 4174
npm run test:e2e:supabase            # UI + axe checks against a mocked Supabase API
```
Browser tests need Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`).

- `docs/ARCHITECTURE.md` — users, journeys, IA, data model, roadmap
- `docs/PHASE-1-REPORT.md`, `docs/PHASE-2-3-REPORT.md`, `docs/PHASE-4-REPORT.md`, `docs/PHASE-5-REPORT.md`, `docs/PHASE-6-REPORT.md`, `docs/PHASE-7-REPORT.md` — what works, what doesn't, open questions
- `docs/SUPABASE-SETUP.md` — connecting the backend, step by step
- `docs/LAUNCH-CHECKLIST.md` — decisions, settings and live checks needed before launch
- `src/styles/tokens.css` — design tokens (with measured contrast)
- `src/content/` — all bilingual content; `partners.seed.ts` holds the partner register
- `supabase/functions/assistant/` — the document assistant (Deno Edge Function; the Anthropic key is a server secret)
- `supabase/migrations/` — schema with Row Level Security + 2025 partner seed (tested, not yet applied to a live project)
