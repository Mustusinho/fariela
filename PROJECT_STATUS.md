# Fariela · resume here

2026-12-18 · [Protected preview](https://fariela-git-feat-femintravel-production-v2-mustusinhos-projects.vercel.app) · [Roadmap](docs/ROADMAP.md) · [Session prompt](docs/FARIELA_WORK_PROMPT.md)

**Start here** — `Mustusinho/fariela` → `feat/femintravel-production-v2`. Inspect the current branch, changes and `git log -1 --oneline -- PROJECT_STATUS.md`. Match the preview SHA to the branch before reporting a deployment. Previous preview baseline `868edad`.

**In this release** — L1 localizes cards, guides, forms, kit and print across EN/ES/KA. G1 adds the airplane approach, coordinated mobile sheet and reduced-motion behavior. A1 builds a local trip from preferences and six city guides. Review and edit the arrival, pacing, indoor, budget and departure suggestions individually. Applied changes survive reload and print. S1 provides 13 page families in three languages with server-rendered copy, canonicals, language links and an indexable-production sitemap.

**Verification** — 20 unit tests and 24 browser checks across public journeys, mobile, desktop, accessibility, translations, local planning and SEO. Chromium WebGL check confirmed the flight and sheet. Tested on-device planning with zero trip API calls. Lint has an existing warning. Real devices, live provider results and search rankings need separate verification.

**Provider state** — Preview AI enabled. Maps, external geocoding, save, mail and analytics disabled. Mapbox requires the separate URL-restricted preview token and flag described in [preview setup](docs/ISOLATED_PREVIEW_SETUP.md). Existing account alerts are separate from the preview app ceilings of 20 starts/day and 200/31 days. The optional 100/1,000 profile is inactive.

**Next** — Verify the protected preview and its settings. Then test Satellite and Streets with the isolated token and confirmed quota. Continue with reviewed city coverage, optional local preference improvements and launch checks in the roadmap.
