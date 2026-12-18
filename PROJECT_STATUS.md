# Fariela · resume here

2026-12-18 · [Protected preview](https://fariela-git-feat-femintravel-production-v2-mustusinhos-projects.vercel.app) · [Roadmap](docs/ROADMAP.md) · [Session prompt](docs/FARIELA_WORK_PROMPT.md)

**Start here** — `Mustusinho/fariela` → `feat/femintravel-production-v2`. Inspect the current branch, changes and `git log -1 --oneline -- PROJECT_STATUS.md`. Match the preview SHA to the branch before reporting deployment. Previous preview baseline `efcb9ee`.

**In this release** — The protected preview can use isolated cloud recovery links while checklist isolation stays on. Trips expire after 30 days. The app stores a token hash and excludes passport notes. The shared preview cap is 500 save attempts per 31 days. The stay search carries the chosen dates, adults, rooms and child ages to Booking.com for the provider's availability check.

**Evidence** — The isolated Supabase URL matches the branch. Both migrations are applied. All seven app tables have RLS, and saved trips and rate-limit RPCs are inaccessible to public roles. The app was exercised with a database fixture for failure, quota denial, successful write, independent recovery and expiration. A Mapbox fixture confirmed one start for Satellite ⇄ Streets and zero for Earth.

**Previously verified** — Barcelona airplane, local itinerary suggestions with undo, EN/ES/KA print and server-rendered language URLs. Existing preview AI is opt-in. Email, leads, analytics and external geocoding remain disabled.

**Production preflight** — The existing production deployment is `dd340ed` on `femin-travel.vercel.app`. Vercel reports invalid DNS for both custom-domain variants. Production lacks its own Supabase credentials, rate-limit salt and approved public contact. The local-only production build passed 23 unit tests and three focused browser journeys. Its provider isolation is enabled only by a production flag.

**Next** — Confirm the public contact inbox and first production address. Recommend the existing Vercel address while custom-domain DNS is broken. Work down the owner and operator steps in [the production launch checklist](docs/PRODUCTION_LAUNCH_CHECKLIST.md#go-live-sequence). Stage the full release after production storage and required providers are verified. The optional local-only path needs Gio’s explicit scope choice.
