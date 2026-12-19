# Fariela delivery plan

[Resume the current task](../PROJECT_STATUS.md). Each row describes a target. Use Git history for evidence and the checkpoint for current work.

| ID | Priority | Scope and exit test | Start here |
| --- | --- | --- | --- |
| M1 | P0 | Fail closed on missing origin, counters or restricted token. Preserve Earth and the pin on denial. Verify account tier and combined usage before considering 100/day and 1,000/31 days in preview. Confirm one start for Satellite ⇄ Streets. | [Preview setup](ISOLATED_PREVIEW_SETUP.md), lib/map-budget.mjs, components/ExploreMap.jsx |
| L1 | P1 | Switch EN ⇄ ES ⇄ KA on every public page, errors, accessible labels, printed kit and itinerary. Check native typography, draft recovery and language persistence. Add regression checks for untranslated copy. | components/layout/LanguageProvider.jsx, lib/strings.mjs, tests/e2e/product.spec.js |
| G1 | P2 | Show one short airplane approach per selection. Preserve the point, handle rapid reselection, reduced motion, no WebGL and mobile sheets. No billable flight request. | components/HomeGlobe.jsx, components/Globe3D.jsx, app/(site)/globe/page.js |
| A1 | P1 | Start with one local coordinator. Use the atlas, destination notes and traveler choices. Suggest daily plans, route groups, budget tradeoffs, meals, lodging, accessibility, weather alternatives, packing and official checks. Ask only for missing essentials. Prove zero inference calls in free mode. | lib/atlas.mjs, lib/trip-fallback.mjs, lib/openai.js |
| P1 | P1 | Preserve coordinates and preferences, edit days, accept or reject individual suggestions, undo and export. Verify that cloud failure preserves the previous plan. Label estimates and provider searches. | components/planner, lib/validation.mjs |
| S1 | P1 | Deliver localized HTML and stable language URLs with canonicals, reciprocal hreflang, redirects, metadata, sitemap and appropriate schema. Audit mobile performance and ten reviewed destinations in three languages. Keep previews and private trips out of search. | app/[language]/layout.js, lib/metadata.js, app/sitemap.js, app/robots.js |
| R1 | P0 | Before public release verify database isolation, RLS, backup, expiring links, cleanup, contact and recovery. Check accessibility and real phones. Reconcile old checklist items with the current repo and migrations. | [Launch checklist](PRODUCTION_LAUNCH_CHECKLIST.md), [QA](QA_REPORT.md) |
| B1 | P2 | Verify dated provider searches, affiliate disclosures, partner attribution and usage reporting. Distinguish provider clicks, confirmed bookings, commissions, costs and net profit. Validate install/offline behavior. | [Analytics](ANALYTICS.md), components/BookingCTAs.jsx |

## Decisions to preserve

- The globe and local atlas work without Mapbox. Count detailed map starts separately from AI calls. Provider alerts do not enforce an account ceiling.
- Keep free planning usable on low-memory phones. Any on-device model is optional. Metered enhancements require explicit enablement, bounded requests and a working local fallback.
- Never silently replace a trip, make reservations or claim verified prices or travel conditions without current evidence.
- Production release requires a tested protected preview, rollback plan and owner approval. Preserve legacy infrastructure names when public branding changes.

## Cost and launch checks

- **M1** — A preview shared by ten testers using two new map instances each day exhausts 200 starts in ten days. The expanded profile would allow that pattern for 31 days with 380 starts left. Reuse the same instance across detailed styles. Check account usage across all apps, including separate search APIs. [Mapbox billing unit](https://docs.mapbox.com/help/glossary/map-loads/) · [Web pricing](https://www.mapbox.com/pricing)
- **A1** — Keep the planning path in `lib/local-plan.js` independent of remote inference. Start with a two-day Barcelona test and a mismatched city/country. An idea that cannot fit goes into alternatives. Never substitute a different city. Check individual suggestions and undo against a real itinerary. Extend preferences and reviewed destination coverage before expanding automation.
- **S1** — EN stays at the original URLs. ES and KA have dedicated URLs for the homepage, travel kit, destination directory and guides. Verify the initial HTML without JavaScript, reciprocal language links including self, a self-canonical URL, translated titles and body, sitemap inclusion on production only and exclusion of private routes. After launch verify coverage in Search Console and measure qualified trip starts from organic search. [Google guidance](https://developers.google.com/search/docs/specialty/international/localized-versions)
