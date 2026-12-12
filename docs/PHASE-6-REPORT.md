# Phase 6 report: Innovation & Opportunities and the document assistant

## What was built

| Area | Where | Notes |
|---|---|---|
| Opportunities directory | `/fr/innovation-opportunites`, `/en/innovation-opportunities` | Calls for projects, external grants, scholarships, fellowships, training, awards, technical assistance and events, all **offered by other organisations**. Search, plus filters by type, theme and region. Closed opportunities are hidden unless the visitor asks to see them. Deadlines show as text with an icon, with "closes in N days" during the last two weeks. |
| Opportunity page | `…/:slug` | Organiser, eligibility, region, application languages, and "checked on" (the date staff checked the official page). The apply button goes to the organiser's official page and disappears once the deadline has passed. The "No fund, no fundraising" notice appears on both pages. |
| Saved opportunities | Save button; Mon espace → Opportunités enregistrées | Members can save opportunities. Saved items are private: other people, staff included, cannot see them. They are erased with the account. |
| Opportunities CMS | `/fr/admin/opportunites`, `/en/admin/opportunities` | Uses the same editorial workflow as other content. A "Source check" box records the date someone checked the official page ("Checked today"). Each row shows what is missing before it can be published. |
| Document assistant | `/fr/assistant`, `/en/assistant`, linked from the Data Lab and Mon espace | Signed-in members ask a question. The answer is built **only from content published on the platform**. Each statement carries a numbered citation that links to the source page. If nothing published matches, the assistant says so and does not answer from general knowledge. Questions are capped at 20 per member per 24 hours. |
| Assistant server function | `supabase/functions/assistant/` (Deno Edge Function) | Uses the Anthropic SDK with model `claude-opus-5-5` and the API's built-in citations. Server-side fallback is on: if the model declines a request for safety reasons, the API retries it on a suitable fallback model. The API key is a function secret and is never in the website. The browser sends only the member's session token. |
| Search | Ctrl/⌘ K | Search now also covers published opportunities. The note under the search box was updated. |

**The database enforces the rules.** They live in `supabase/migrations/0006_innovation_assistant.sql`.
- An opportunity can be published only if it has:
  - French and English titles and summaries;
  - the offering organisation;
  - an official https page;
  - a deadline, or "rolling";
  - a theme;
  - a check of the official page **dated within the last 90 days**.
- Only administrators publish.
- `assistant_search` returns published content only, even when the person asking is staff (staff can read drafts in the CMS):
  - no drafts;
  - no future-dated articles;
  - no closed opportunities.
- The quota is reserved in SQL with a lock, so two questions sent at once cannot get past the limit.

## Verification

| Suite | Result |
|---|---|
| `npm run test:db` | **192/192** on the real SQL |
| `npm run test:assistant` | **27/27** |
| Mocked-Supabase browser suite | **213/213**, stable over 4 runs |
| Local-mode browser suite | **25/25** |
| axe on 28 local-mode pages | **0 violations** |

**Database tests** add 40 Phase 6 checks:
- every publish guard, including the 90-day rule;
- saved items stay private;
- the assistant never sees drafts or closed opportunities;
- a question made only of stop words returns nothing;
- the quota stops the 21st question, and a reservation can't be recorded twice;
- the usage table has no column for questions or answers;
- account erasure removes saved items and usage.

**`npm run test:assistant`**:
- type-checks the function against the real Anthropic SDK (1.20.0);
- tests the request it builds and how answers are parsed;
- checks that neither browser bundle contains a key, the SDK or the API address.

**The mocked browser suite** covers:
- opportunities signed out, saving, the workspace list and the CMS;
- the assistant with a simulated function: answer with citations and source links, no source found, not configured, quota reached;
- 8 new axe scans.

## Honest status
- **No opportunity is pre-loaded.** The page shows an empty state until AGAC publishes checked opportunities.
- **The assistant has not been tested against the real API from this environment.** No key was available, and using one costs money. Its logic is tested, and its code is type-checked against the official SDK. Run one real test after deploying (see `SUPABASE-SETUP.md`).
- **Retrieval is keyword search** (PostgreSQL full-text, French and English stemming), not semantic search. A question phrased very differently from the text may find nothing. In that case the assistant says so rather than guessing. Semantic search can come later.
- **Cost.**
  - Each question sends up to 8 excerpts (about 6,000 characters each) to the model. We estimate one question at a few US cents, at most around ten. This is an estimate, not a measurement.
  - The real token counts are recorded in `assistant_usage`.
  - Set a spending limit in the Claude Console. The daily cap per member (20 questions) can be changed in `assistant_daily_limit()`.
- **Privacy.** The platform stores no questions or answers, only counts. Questions and excerpts are sent to Anthropic, and the page tells members not to include personal data.
- Not done yet:
  - project showcase;
  - institutional matchmaking;
  - deadline e-mail reminders;
  - semantic search;
  - conversation history.

## Needed from AGAC
1. **Decide whether to enable the assistant.**
   - Before enabling it: an Anthropic account, an API key held by ISEC CHAD, a monthly budget, and a check that sending questions and excerpts to Anthropic fits your data-protection obligations.
   - To enable it: deploy the function and set the key as described in `SUPABASE-SETUP.md`.
2. The first opportunities to list, each with its official page. Also: who checks them, and how often closing dates are reviewed.
3. Whether the daily limit of 20 questions per member suits you.
4. Earlier open items still stand. See `PHASE-5-REPORT.md`.
