# Fariela · resume here

2026-12-18 · [Protected preview](https://fariela-git-feat-femintravel-production-v2-mustusinhos-projects.vercel.app) · [Roadmap](docs/ROADMAP.md) · [Session prompt](docs/FARIELA_WORK_PROMPT.md)

**Start here** — `Mustusinho/fariela` → `feat/femintravel-production-v2`. Inspect the current branch, changes and `git log -1 --oneline -- PROJECT_STATUS.md`. Match the preview SHA to the branch before reporting deployment. Previous preview baseline `efcb9ee`.

**In this release** — The protected preview can use isolated cloud recovery links while checklist isolation stays on. Trips expire after 30 days. The app stores a token hash and excludes passport notes. The shared preview cap is 500 save attempts per 31 days. The stay search carries the chosen dates, adults, rooms and child ages to Booking.com for the provider's availability check.

**Evidence** — The isolated Supabase URL matches the branch. Both migrations are applied. All seven app tables have RLS, and saved trips and rate-limit RPCs are inaccessible to public roles. The app was exercised with a database fixture for failure, quota denial, successful write, independent recovery and expiration. A Mapbox fixture confirmed one start for Satellite ⇄ Streets and zero for Earth.

**Previously verified** — Barcelona airplane, local itinerary suggestions with undo, EN/ES/KA print and server-rendered language URLs. Existing preview AI is opt-in. Email, leads, analytics and external geocoding remain disabled.

**Production preflight** — The owner approved the Fariela brand and public support inbox. The inbox is configured in Vercel for Production and the protected feature branch. The retired custom domain is outside Gio’s ownership. The legacy production deployment `dd340ed` remains available for rollback. The local-only candidate passed 23 unit tests and three focused browser journeys.

**Next** — Confirm a Fariela-branded public origin, detach the retired custom domain assignments and verify production storage and required providers before staging. Keep historical branch, preview environment and browser draft names for compatibility. See [the launch checklist](docs/PRODUCTION_LAUNCH_CHECKLIST.md#go-live-sequence).
