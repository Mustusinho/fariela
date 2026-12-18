# Fariela · resume here

2026-12-18 · [Roadmap](docs/ROADMAP.md) · [Session prompt](docs/FARIELA_WORK_PROMPT.md)

**Start here** — `Mustusinho/fariela` → `feat/femintravel-production-v2`. Inspect the current branch, changes and `git log -1 --oneline -- PROJECT_STATUS.md`. Match the preview SHA to the branch before reporting deployment. GitHub's default branch `main` still has the old product README.

**In this release** — The protected preview can use isolated cloud recovery links while checklist isolation stays on. Trips expire after 30 days. The app stores a token hash and excludes passport notes. The shared preview cap is 500 save attempts per 31 days. The stay search carries the chosen dates, adults, rooms and child ages to Booking.com for the provider's availability check.

**Evidence** — The isolated Supabase URL matches the branch. Both migrations are applied. All seven app tables have RLS, and saved trips and rate-limit RPCs are inaccessible to public roles. The app was exercised with a database fixture for failure, quota denial, successful write, independent recovery and expiration. A Mapbox fixture confirmed one start for Satellite ⇄ Streets and zero for Earth.

**Previously verified** — Barcelona airplane, local itinerary suggestions with undo, EN/ES/KA print and server-rendered language URLs. Existing preview AI is opt-in. Email, leads, analytics and external geocoding remain disabled.

**GitHub rebrand** — Updated active setup docs, CSS class names and test fixtures. `FARIELA_PREVIEW_CHECKLIST` is the documented variable. Existing preview settings still work, and the planner carries old tab drafts into the Fariela key. Historical QA records, branch references and the local Supabase project ID remain valid. The rebrand passed the preview build, 23 unit tests, targeted browser checks and lint with one existing warning.

**Production** — `fariela.vercel.app` is verified and the only assigned project domain. It still serves `dd340ed`. The approved support inbox is configured in Vercel for Production and the protected feature branch.

**Next** — Verify production storage and required providers, then stage the Fariela release and check its canonical URL, contact page and core trip flow. Keep `dd340ed` for rollback. See [the launch checklist](docs/PRODUCTION_LAUNCH_CHECKLIST.md#go-live-sequence).
