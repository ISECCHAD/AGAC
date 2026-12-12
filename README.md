# AGAC Intelligence

Pan-African Climate Intelligence & Governance Infrastructure — Académie de Gouvernance et d'Activisme Climatique.

React 18 · TypeScript · Vite · Tailwind CSS · React Router (Lovable-compatible stack).

```bash
npm install
npm run dev        # http://localhost:5173 → /fr
npm run build      # type-check + production build
npm run gen:geo    # regenerate the Africa map paths (Natural Earth)
```

- `docs/ARCHITECTURE.md` — users, journeys, IA, data model, roadmap
- `docs/PHASE-1-REPORT.md` — what works, what doesn't, open questions
- `src/styles/tokens.css` — design tokens (with measured contrast)
- `src/content/` — all bilingual content; `partners.seed.ts` holds the partner register
- `supabase/migrations/` — target schema with Row Level Security (not yet applied)
