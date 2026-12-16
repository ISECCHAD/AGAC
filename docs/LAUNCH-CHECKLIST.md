# Launch checklist

Everything the code can check is covered by the test suites (see the end of this page).
How to deploy, and how to roll back: `DEPLOIEMENT.md`.
The items below need a decision, an account or a setting outside the code. **Owner** is
who has to act: *ISEC CHAD* for decisions and content, *Tech* for whoever deploys.

## 1. Decisions and content (ISEC CHAD)

- [ ] **Privacy notice.** `/fr/confidentialite` describes what the platform really stores. It is marked as a draft. Before launch, a legal reviewer must add:
  - the data controller;
  - the legal bases;
  - retention periods (hosting logs, audit log);
  - where the data is hosted;
  - the applicable rights.
  Then remove the "Document provisoire" notice in `src/pages/Privacy.tsx`.
- [x] **Contact address:** `contact@agac-intelligence.org` (`src/config/site.ts`). Still to do: create the mailbox once the domain is registered, and send it a test message from the contact form.
- [x] **Production domain:** `agac-intelligence.org`. It is set in `.env.production` as `VITE_SITE_URL`. Still to do: register it if not already done, point DNS to the host, and decide whether `www.agac-intelligence.org` redirects to it.
- [ ] **Partners.** Confirm each partner's public status and logo use (`logoUsage: "to_confirm"` in `src/content/partners.seed.ts`). Earlier phase reports list the open questions.
- [ ] **Document assistant.** Decide whether to enable it. If enabled, set:
  - the account and API key held by ISEC CHAD;
  - a monthly spending limit in the Claude Console;
  - the daily limit per member.
  See `PHASE-6-REPORT.md`.
- [ ] **First published content.** Publish the first articles, documents, courses and checked opportunities. Pages show honest empty states until then.
- [ ] **Courses with certificates.** Each course that offers a certificate needs a quiz on every module before a learner can earn it.
- [ ] **Home banner video.** The banner shows photographs until licensed footage is supplied (`VIDEO-ASSETS.md`). No third-party photo or video without written permission.
- [ ] **Moderators.** Decide who moderates communities, and the community charter text.

## 2. Supabase (Tech)

- [x] Create the production project and apply `supabase/migrations/` in order, `0001` to `0010` (`SUPABASE-SETUP.md` §2). Migration `0010_quizzes_certificates.sql` applied by ISEC CHAD on 15 December 2026.
- [x] Apply `0011_arabic.sql` (Arabic language, non-destructive), applied by ISEC CHAD on 16 December 2026, **before** deploying the frontend that includes Arabic: that frontend reads the `_ar` columns. Then fill Arabic texts in the admin forms where wanted; empty fields fall back to French.
- [ ] Test quizzes and certificates on the live site: an admin adds a quiz to every module of a course, a test learner passes them, requests the certificate, and the code is checked at `/fr/certificats/<code>` while signed out.
- [ ] Authentication:
  - Site URL and redirect URLs set to the production domain;
  - "Confirm email" on;
  - minimum password length 10;
  - **custom SMTP** sender;
  - French email templates.
- [ ] Create the first administrator (§6). Appoint a **second** administrator: the last one cannot delete their account.
- [ ] If the assistant is enabled:
  - `supabase secrets set ANTHROPIC_API_KEY=…`;
  - `ASSISTANT_ALLOWED_ORIGINS=https://agac-intelligence.org`;
  - deploy the function **with JWT verification on**;
  - ask one real question and check that a row appears in `assistant_usage`.
- [ ] Turn on **Point-in-Time Recovery or daily backups**, and test a restore once.
- [ ] Run Supabase's **Security Advisor** and **Performance Advisor**. Expect no errors. The three owner-privileged views (`directory`, `community_overview`, `community_feed`) are flagged by design: each selects a fixed set of columns and filters on `auth.uid()`. The database tests check this.

## 3. Hosting (Tech)

- [ ] Environment variables:
  - `VITE_SUPABASE_URL`;
  - `VITE_SUPABASE_ANON_KEY`;
  - `VITE_SITE_URL`.
  **Never** put the `service_role` key in a `VITE_` variable.
- [ ] Node **20.19 or later** for the build (Vite 7).
- [ ] **Security headers.** `public/_headers` (Netlify, Cloudflare Pages) and `vercel.json` (Vercel) carry the Content-Security-Policy and the other headers.
  - Other hosts (including Lovable hosting): copy the same values into the host's header settings, or put a proxy such as Cloudflare in front.
  - If Supabase uses a custom domain, add it to `connect-src` and `img-src`.
  - Check with `curl -I https://agac-intelligence.org/fr`, or securityheaders.com.
- [ ] **SPA fallback.** Unknown paths must serve `index.html` (`public/_redirects`, `vercel.json`). Missing files under `/assets/` should return 404, not the page.
- [ ] **Prerendered heads.** The build writes one HTML file per public page (`dist/fr/a-propos.html`, …). This needs Chromium on the build machine.
  - Without Chromium, the build still succeeds and logs `prerender: no headless browser available`. Pages then fall back to the generic title for crawlers.
  - The host must serve `/fr/a-propos` from `fr/a-propos.html`. Netlify, Cloudflare Pages and Vercel (`cleanUrls`) do.
- [ ] After the first deploy, check:
  - `https://agac-intelligence.org/robots.txt`;
  - `https://agac-intelligence.org/sitemap.xml` (only generated when `VITE_SITE_URL` is set);
  - the page source of `/en/about`: its own title, and a canonical link on the production domain.
- [ ] Submit the sitemap in Google Search Console and Bing Webmaster Tools.
- [ ] HTTPS only. HSTS is sent for two years: only enable it on a domain that will stay on HTTPS.

## 4. Final checks on the live site

- [ ] Sign up, confirm email, sign in, reset password, delete account (with a test address).
- [ ] As admin, publish one item of each kind, and check it appears in search (Ctrl/⌘ K).
- [ ] Open the site on a phone over a mobile connection. Switch FR ↔ EN on a few pages.
- [ ] Run Lighthouse on `/fr`, `/fr/intelligence-climatique` and `/fr/partenaires`. Expected results:
  - accessibility, best practices and SEO at 100;
  - performance above 85.
- [ ] Browser console: no CSP errors on the main pages.

## What the tests already cover

| Command | Checks |
|---|---|
| `npm run test:db` | 247 checks on the real SQL, including server-side quiz grading and certificate rules. Covers RLS on every table, publication rules, deletion and quotas. Also: every SECURITY DEFINER function pins `search_path`, visitors can run no privileged function, and only admins read the audit log. |
| `npm run test:unit` | The sign-in redirect only accepts paths on this site; every photo exists at all its sizes. |
| `npm run test:assistant` | Assistant logic, and the Anthropic key is absent from the website bundle. |
| `npm run test:e2e` | Local-mode user journeys, the error page after a deploy, prerendered heads, robots.txt, noindex. |
| `npm run test:e2e:supabase` | 292 checks against a mocked Supabase API: accounts, roles, CMS, courses, quizzes, certificates, communities, opportunities, assistant, open-redirect attempts. |
| `npm run test:a11y` | axe (WCAG 2.2 AA) on 32 pages at desktop and phone width and with reduced motion, plus a check for sideways scrolling on phones. |
| `npm run test:csp` | 21 pages load with the production Content-Security-Policy enforced and no violation. |
| `npm run test:hydration` | Every prerendered preview page hydrates without a mismatch. |
| `npm run test:responsive` | 31 preview pages at 320, 375, 768, 1024 and 1440 px: no overflow, touch targets. |
| `npm run test:links` | Links, anchors, images, page languages, hreflang, sitemap, headers, FR ↔ EN switch on 66 pages. |
| `npm audit` | 0 known vulnerabilities, including development tools. |

## AGAC Innovations, Opportunities and Market Place (space 5)

- [ ] Before opening micro-grants and catalytic financing: adopt and publish its rules, eligibility criteria, selection committee, application process and documented sources of financing. Until then the site shows them as "in preparation", with no application or donation form and no amount.
- [x] Redeploy the assistant edge function (`supabase functions deploy assistant`) so its answers mention that financing is in preparation. Done by ISEC CHAD on 16 December 2026.

## AGAC Connect: AI for public governance (in preparation)

- [ ] AGAC AI Policy Engine, Digital Twin for Climate and Youth in Africa, Digital Identity Framework and AGAC Diplomatic Corps are shown as "planned" in `src/content/governanceAI.ts`. Change a status to "live" only once the component is actually in service, with its sources, method and data protection documented.
