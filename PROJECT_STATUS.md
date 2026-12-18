# Fariela · resume here

2026-12-18 · [Protected preview](https://fariela-git-feat-femintravel-production-v2-mustusinhos-projects.vercel.app) · [Roadmap](docs/ROADMAP.md) · [Session prompt](docs/FARIELA_WORK_PROMPT.md)

**Start here** — `Mustusinho/fariela` → `feat/femintravel-production-v2`. Inspect the current branch, changes and `git log -1 --oneline -- PROJECT_STATUS.md`. Match the preview SHA to the branch before reporting deployment. Previous preview baseline `efcb9ee`.

**In this release** — The protected preview can use isolated cloud recovery links while checklist isolation stays on. Trips expire after 30 days. The app stores a token hash and excludes passport notes. The shared preview cap is 500 save attempts per 31 days. The stay search carries the chosen dates, adults, rooms and child ages to Booking.com for the provider's availability check.

**Evidence** — The isolated Supabase URL matches the branch. Both migrations are applied. All seven app tables have RLS, and saved trips and rate-limit RPCs are inaccessible to public roles. The app was exercised with a database fixture for failure, quota denial, successful write, independent recovery and expiration. A Mapbox fixture confirmed one start for Satellite ⇄ Streets and zero for Earth.

**Previously verified** — Barcelona airplane, local itinerary suggestions with undo, EN/ES/KA print and server-rendered language URLs. Existing preview AI is opt-in. Email, leads, analytics and external geocoding remain disabled.

**Next** — Confirm the preview recovery link with an isolated test trip. Maps still need the restricted branch-only token and account usage review before selecting a larger allowance. In-app inventory needs managed partner access. Schedule the existing retention cleanup before public release. See [Preview setup](docs/ISOLATED_PREVIEW_SETUP.md).
