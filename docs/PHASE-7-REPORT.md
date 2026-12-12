# Phase 7 report: quality, security and launch preparation

Phase 7 adds no new features. It checks and hardens what Phases 1–6 built, and lists what
is still needed to go live (`LAUNCH-CHECKLIST.md`).

## Security

| Finding or change | Detail |
|---|---|
| **Open redirect fixed** | After sign-in, the site follows the `?next=` address. The old check accepted `/\evil.example`, which browsers read as another website. Sign-in links could therefore send a member to a look-alike site. `src/lib/safePath.ts` now accepts only paths inside `/fr` or `/en`, re-checked after normalisation (so `/fr/../../x` is refused too). Covered by 24 unit tests, plus 4 browser tests that sign in with hostile `next` values and land on Mon espace. |
| **React Router 6 → 7.18.7** | Fixes the published router advisories: open redirect through backslashes, and a ReDoS. No code changes were needed, only two tests that read the page too early. |
| **Vite 5 → 7.3.8** | Fixes advisories in the development server: path traversal, cross-origin requests, and esbuild's dev server. They did not affect visitors. `npm audit` now reports **0 vulnerabilities**, development tools included. Building now needs Node 20.19 or later. |
| **Security headers** | `public/_headers` and `vercel.json`: a strict Content-Security-Policy plus HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP and frame blocking. The CSP allows no inline script or style. It permits connections only to the site itself and Supabase. `npm run test:csp` loads 21 pages under this policy and fails on any violation. Its detector was checked by injecting a forbidden image, which it caught. |
| **Schema-wide database checks** | New tests fail if any of the following becomes true: a table is added without Row Level Security; a SECURITY DEFINER function does not pin `search_path`; a new owner-privileged view appears beyond the three reviewed ones; visitors can call a privileged function; anyone other than an administrator can read the audit log. |
| **Reviewed, no change needed** | No `dangerouslySetInnerHTML`. Every external link opening a new tab has `noopener`. The Anthropic key exists only as a server secret, and a test scans the built site for it. Every write is enforced by the database, not only the interface. |

## Resilience

- **Error boundary** (`src/components/ErrorBoundary.tsx`). If a page fails to render, the header, footer and navigation keep working. The visitor sees a short message with "Reload" and "Back to home". No technical detail is shown.
- **After a new deploy**, an open tab can request a page file that no longer exists. The site reloads once to pick up the new version. If that does not help, it shows the "new version" message instead of reloading in a loop. A browser test simulates this.

## Search engines and link previews

- Each page sets its own title, description, `lang`, canonical link, hreflang alternates and **Open Graph** tags.
- **Prerendered heads.** At build time, `scripts/prerender.mjs` opens each public page once and writes a static HTML file with that page's head: 52 pages, partner profiles included. Search engines and social networks that do not run JavaScript now see the right title and language.
  - Only the `<head>` is static. Page content always comes from the live app, so nothing goes stale.
  - The partner profiles are found by following the links on the partners page, so the app's own publication rules decide which appear.
  - Each file also preloads that page's code, which removes one network round trip.
- **robots.txt** keeps sign-in, Mon espace, administration and the design-system page out of search engines. Those pages also carry `noindex`, as do 404 pages.
- **sitemap.xml** (with FR/EN alternates) is generated only when `VITE_SITE_URL` is set. The production domain is not known yet, so no sitemap or absolute canonical address is invented.
- Published articles, documents, courses and opportunities are not in the sitemap. They live in the database, and the build does not read it. Adding them is a follow-up once the site is live (a scheduled sitemap function).

## Performance

Lighthouse 12, mobile profile, on the production build:

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| `/fr` | 96 | 100 | 100 | 100 | 2.0 s | 0.001 |
| `/fr/intelligence-climatique` | 92–93 | 100 | 100 | 100 | 2.8–2.9 s | 0 |
| `/en/partners` | 87 → **93** after the logo change (97 with real throttling) | 100 | 100 | 100 | 3.8 → 3.0 s simulated / 2.2 s real | 0 |

- **Layout shift fixed.** While a page's code loaded, the short loading placeholder pulled the footer into view, and the page then pushed it down. CLS was 0.61; the placeholder now fills the screen and CLS is 0.
- The partners page's simulated LCP counts the 13 partner logos. Measured with real throttling, it is 2.2 s.
- **Logo file.** With AGAC's agreement, the header and footer now use `agac-logo-500.webp`: the same artwork, scaled to 500 px wide (sharp on high-density screens at both display sizes). It is 18.7 kB instead of 86 kB. The original 2000 px file is unchanged in `public/brand/` for other uses. After this change, `/en/partners` scores 93 (LCP 3.0 s simulated).

## Accessibility

- axe (WCAG 2.0/2.1/2.2 A and AA, plus best practices) now runs on **30 pages at both 1280 px and 390 px**: **0 violations**.
- A new check fails if any page scrolls sideways on a phone: none does.
- The new privacy page and error page use the same components and pass.

## Privacy notice (draft)

`/fr/confidentialite` and `/en/privacy` are linked from the footer and the sign-up form. The page describes, in plain language, what the platform **actually** stores. It was written from the database schema and checked against it:
- no analytics or trackers;
- the language preference;
- the contact form opens the visitor's own email program;
- account and profile (private by default; in the directory only with explicit consent);
- learning progress, community posts and reports, and saved opportunities;
- what the assistant sends to Anthropic and the counts the platform keeps;
- who can see what;
- what account deletion erases, and what it keeps.

It is clearly marked **"Document provisoire"**. ISEC CHAD must add the data controller, legal bases, retention periods, data location and applicable rights, which cannot be guessed.

## Verification

| Suite | Result |
|---|---|
| `npm run test:db` | **197/197** |
| `npm run test:unit` | **24/24** |
| `npm run test:assistant` | **27/27** |
| Local-mode browser suite (`test:e2e`) | **34/34**, 3 consecutive runs |
| Mocked-Supabase browser suite | **217/217** |
| axe, 30 pages × 2 widths | **0 violations** |
| CSP suite | **21/21** |
| `npm audit` | **0 vulnerabilities** |
| `tsc`, production build, mock build | clean |

## Honest status

- **Nothing has been tested against a live Supabase project or the real Anthropic API.** None was available here. The database tests run the real migrations in PGlite, and the browser tests mock the Supabase API. The live checks are listed in `LAUNCH-CHECKLIST.md` §2 and §4.
- **The security headers apply only where the host reads them.** That means Netlify and Cloudflare Pages (`_headers`) or Vercel (`vercel.json`). Other hosts need the same values set by hand.
- **The head prerender needs Chromium on the build machine.** Without it, the build still succeeds, with generic heads.
- **This is not a penetration test.** It is a code and configuration review with automated checks. An independent security review before a large launch remains advisable.

## Needed from AGAC

See `LAUNCH-CHECKLIST.md` §1. In short:
1. The production domain.
2. Legal validation of the privacy notice.
3. Confirmation of the contact address.
4. Partner and logo confirmations.
5. The decision on the assistant.
6. The first content to publish.
