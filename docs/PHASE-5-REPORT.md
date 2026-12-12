# Phase 5 report: Climate Intelligence dashboard and AGAC Connect

## What was built

| Area | Where | Notes |
|---|---|---|
| Emissions dashboard | `/fr/intelligence-climatique`, `/en/climate-intelligence` | Real, sourced data for **54 African countries** from 1990. It has four indicators: CO₂ per person, greenhouse gases per person, total greenhouse gases, and share of global warming. Pick a country to compare it with Africa and the world. A choropleth map shows any year. |
| Data source and provenance | `scripts/fetch-owid.mjs` → `src/data/emissions.generated.json` | Our World in Data *CO₂ and Greenhouse Gas Emissions*, CC BY 4.0, from the Global Carbon Budget and Jones et al. It is pinned to one Git commit (`22d9a01`). The page shows the commit, the retrieval date, the licence and the citation. Refresh with `npm run data:emissions`. |
| Chart accessibility | `src/components/viz/` | One axis per chart and a legend. Hover shows a crosshair reading, and the same reading works from the keyboard (←/→/Home/End). The map has a pattern for "no data", so it doesn't rely on colour alone. Both data tables open from a disclosure. CSV downloads include the source and the licence. Palettes were checked with the colour validator. |
| Member and expert directory | `/fr/connect`, `/en/connect` | Search, plus filters by expertise, country and verified experts. **Only consenting members appear.** A "Public" profile is visible to everyone. A "Members" profile is visible only when signed in. No e-mail address or contact detail is ever shown. The "verified expert" badge comes from the `expert` role, which an administrator grants. Members cannot give it to themselves. |
| Profile fields | Mon espace → Profil et confidentialité | New fields: professional headline, organisation, areas of expertise (up to 12) and working languages. |
| Thematic communities | `/fr/connect/:slug` | Members join and leave, write posts (up to 5,000 characters), edit or delete their own posts, and report other people's posts with a reason. Discussions are visible to members only. |
| Moderation | Community page (moderators and admins) | Moderators see open reports and can mark them resolved. They can hide a post with a reason, which its author still sees, and restore it. Hide and restore actions are written to the audit log, without the post's text. |
| Communities CMS | `/fr/admin/communautes`, `/en/admin/communities` | Uses the same editorial workflow as the other content: an editor drafts and submits; an administrator publishes, deletes, and appoints or removes moderators in the Members panel. Publishing requires French and English descriptions. |
| Unified search | Search box (Ctrl/⌘ K) | Search now also finds published communities and directory profiles. Its results are refreshed on sign-in and sign-out, so members-only profiles never stay visible after signing out. |

**The database enforces the rules.** They live in `supabase/migrations/0005_connect.sql`:
- The directory is a view with a fixed, safe set of columns. The general profile-reading policy was removed, so other people's profiles can only be read through this view.
- Membership checks use `is_member()` and `can_moderate()`. Both answer only about the person asking.
- Post rules: only the author may change a post's text, and only moderators may hide a post.
- Each person can report a given post only once.
- Deleting an account also deletes that person's posts, memberships and reports.

## Verification

| Suite | Result |
|---|---|
| `npm run test:db` | **152/152** on the real SQL |
| Mocked-Supabase browser suite | **165/165**, stable over 4 runs |
| Local-mode browser suite, including the dashboard | **25/25** |
| axe on 22 local-mode pages | **0 violations** |

**Database tests** (`npm run test:db`) cover these Connect rules:
- Private and non-consenting profiles never appear in the directory.
- "Members" profiles are hidden from visitors.
- Draft communities cannot be joined.
- Nobody can join as moderator.
- Non-members can neither read nor post.
- Nobody can edit someone else's post.
- Only moderators can hide posts, and hidden posts are invisible to other members.
- Only an administrator can appoint moderators.
- Erasing an account removes everything above.

**The mocked-Supabase browser suite** adds:
- Connect pages signed out, as a member and as a moderator.
- The communities CMS and the members panel.
- Search checks: drafts and members-only profiles never appear.
- 7 new axe scans.

**The dashboard** was also checked with axe after opening its data tables and using the keyboard reading. It was also checked at mobile width, with no horizontal overflow.

## Honest status
- **Emissions data is real and sourced. It is not AGAC's own data.** It is national territorial estimates.
  - Example of why the per-person indicators differ: Chad emits 0.12 t of fossil CO₂ per person (2025), against 1.0 t for Africa and 4.7 t for the world. But its greenhouse gas emissions *including land use* reach 6.2 t per person (2024). That is close to the world level (6.7 t) and is driven by livestock, land-use change and fires.
  - The dashboard explains this in its notes. Estimates linked to land use are less certain.
- **The Chad territorial indicators are still not connected.** They cover provinces, water, agriculture, vulnerability and adaptation, and remain "planned". The catalogue says so, and no figures are invented.
- Seychelles, Mauritius, Cabo Verde, Comoros and São Tomé are in the data but missing from the map, because they are too small for the 1:110m base map. Their values appear in the table. Western Sahara has no data and is hatched.
- Nobody appears in the directory and no community exists yet. The pages show empty states until real members consent and AGAC creates communities.
- Not done yet:
  - the alumni network (it needs AGAC's verified participant list and each person's consent);
  - private messaging and mentorship;
  - e-mail notifications;
  - MapLibre / sub-national maps;
  - automatic data refresh (refreshing is a deliberate step, `npm run data:emissions`, then a review of the change).

## Needed from AGAC
1. The first thematic communities: French and English names and descriptions, and who will moderate each one.
2. Who should get the **verified expert** badge, and on what criteria. We suggest a short documented check, recorded in the audit log.
3. A community charter, approved by AGAC. It will replace the short version shown today.
4. For the alumni network: the list of AGAC 2025 participants and how their consent will be collected.
5. Sources for the Chad territorial indicators: which institutions, which datasets, and their licences.
6. Earlier open items still stand. See `PHASE-4-REPORT.md`.
