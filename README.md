# Fariela

[Resume work](PROJECT_STATUS.md) · [Delivery plan](docs/ROADMAP.md) · [Session prompt](docs/FARIELA_WORK_PROMPT.md)

A travel planning product for solo travelers and groups: guided onboarding, structured itineraries or clearly labelled preparation checklists, arrival planning, practical safety preparation and honest external booking searches. Cobalt, navy, sun yellow and cool white pair with Plus Jakarta Sans and Inter.

## Working branch and recovery

Use the protected feature branch recorded in [the project checkpoint](PROJECT_STATUS.md). Changes are recorded in logical commits. Never reset, switch branches, force push or merge `main` automatically. A database backup and tested preview are required before an owner-approved production launch.

## Stack and local setup

Next.js 15.5.27 App Router, React 18, Tailwind 3, Zod, optional server-side Supabase/OpenAI/Resend, and lazily loaded react-globe.gl/Three.js. Node 22 and Yarn 1.22.22 are the supported deployment combination; the engine permits Node 22–24. Next 14 was upgraded to address dependency advisories while preserving React 18 and the existing globe foundation.

```powershell
yarn install --frozen-lockfile
Copy-Item .env.example .env.local
# Edit .env.local locally; never commit actual credentials.
yarn dev
```

Open http://localhost:3000. With no credentials the site remains navigable, curated destinations work, the planner generates a personalized **preparation checklist**, and the general Free Kit is open. This mode does not claim destination research or an AI-generated itinerary. Cloud save, lead/contact forms and the AI chat UI are hidden until configured. No volatile lead/trip persistence is used, including development. Development-only in-memory rate limiting is explicitly separate from durable production protection.

## Actual routes

- `/`: product overview, planner CTA, destination previews, methodology, general kit and guides.
- `/plan`: four-step planner, validated results, current-tab draft recovery, print/PDF, optional durable save/share/email.
- `/trips/[token]`: opaque, expiring recovery link; noindex/no-referrer.
- `/globe`: NASA Earth with optional Mapbox satellite and street views, submitted place search, selected planning panel, city/region distinction, mobile sheet and accessible destination buttons.
- `/destinations`: six substantial curated pages for Tokyo, Paris, Rome, Lisbon, Barcelona and Reykjavik.
- `/blog`: three attributed articles with dates, valid slugs and real 404 behavior.
- `/free-kit`: general packing, arrival, budget, documents and emergency-preparation checklists.
- `/about`, `/contact`, `/privacy`, `/terms`, `/affiliate-disclosure`, `/cookies`, `/accessibility`.
- `/thanks`: direct kit/planner links, without pretending a submission occurred.
- `/sitemap.xml`, `/robots.txt`, `/icon.svg`, `/opengraph-image`.

The shared Header and Footer render working routes and configured real social links. Planning is fully possible without interacting with the globe.

## Environment and feature behavior

`.env.example` documents all names without secrets. `yarn check:env` loads local environment files safely; `yarn build` invokes it automatically.

For the owner-managed isolated Supabase preview, use [the exact migration order and branch-specific variable guide](docs/ISOLATED_PREVIEW_SETUP.md). `yarn check:preview` validates live-preview configuration requirements without changing checklist mode or calling providers; it does not prove provider ownership or operational readiness.

| Category | Configuration and behavior |
| --- | --- |
| App | `NEXT_PUBLIC_APP_URL` is the real HTTPS origin. `NEXT_PUBLIC_CONTACT_EMAIL` is an owned inbox. Both are required for the Vercel production environment, never invented. |
| Preview isolation | `FARIELA_PREVIEW_CHECKLIST=true` works only when Vercel sets `VERCEL_ENV=preview`. It disables inherited AI, storage, email, analytics and external geocoding. The protected preview can use opt-in AI and Mapbox with isolated counters. Curated search and labelled personalized preparation checklists remain available. Production ignores this flag. |
| Storage | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; server only. Apply both versioned migrations. Save returns success only after database confirmation. Links expire after 30 days. |
| Abuse controls | Production integrations require storage and private `RATE_LIMIT_SALT` (32+ characters). Atomic database RPC provides shared limits across serverless instances. Salted hashes are used instead of raw IP storage. |
| AI | Optional `OPENAI_API_KEY`, central `OPENAI_TRAVEL_MODEL` (default `gpt-4o-mini`). Missing key/provider errors/malformed output produce a labelled checklist. No live visa/pricing/safety claims. |
| Geocoding | Local atlas and optional Nominatim submitted searches with global throttling and attribution. Production remote lookup requires storage. Curated search always works. |
| Email | Optional `RESEND_API_KEY`, verified `EMAIL_FROM`, real contact inbox. Contact sends server-side. Kit and saved-trip email are requested one-time deliveries, not subscriptions. |
| Affiliates | Optional `NEXT_PUBLIC_AFFILIATES_ENABLED=true` plus approved full public URL templates by category. Missing configuration uses labelled ordinary searches. See below. |
| Social | Real HTTPS URLs in `NEXT_PUBLIC_SOCIAL_INSTAGRAM`, `...TIKTOK`, `...YOUTUBE`, `...PINTEREST`, `...FACEBOOK`, `...X`. Empty/invalid platforms are hidden. |
| Analytics | `NEXT_PUBLIC_ANALYTICS_ENABLED=false` by default; optional limited first-party events, no third-party scripts or analytics cookies. See `docs/ANALYTICS.md`. |
| Premium | `NEXT_PUBLIC_PREMIUM_ENABLED=false` is reserved. There is no checkout or marketing system. |

Client `NEXT_PUBLIC_*` values are public and baked in at build time. Rebuild after changes. Never store provider secrets in these variables. Production fails on partially configured critical integrations; entirely disabled optional services do not prevent preview builds.

## Supabase setup

Versioned migrations live in `supabase/migrations` and the CLI configuration in `supabase/config.toml`. Do not use the deprecated `supabase/schema.sql`.

```text
supabase login
supabase link --project-ref <actual-project-ref>
supabase migration list
supabase db push --dry-run
supabase db push
```

Order: `20261002204904_production_baseline.sql`, then `20261002204956_production_security.sql`. Existing tables/data are preserved. The second migration aborts on duplicate normalized lead emails for deliberate reconciliation instead of deleting data. Read the exact rollout, RLS and daily retention scheduling instructions in [the launch checklist](docs/PRODUCTION_LAUNCH_CHECKLIST.md).

Private leads/events/trips/briefs/rate limits are restricted to the server service role. Public destinations/articles have explicit read policies. Published site content currently comes from curated repository data; the retained content tables are available for future controlled publishing. Trip tokens are random 256-bit capabilities, stored as hashes. Passport constraint notes are excluded from session drafts, trip storage and cache keys.

Database QA can run `tests/migrations.sql` with `psql -v ON_ERROR_STOP=1 -f tests/migrations.sql` **only on an isolated disposable database after migrations**. It rolls back fixtures and checks RLS/privileges, duplicate leads, limits and cleanup. It is not a command to run against production.

## Booking and commercial disclosure

`lib/booking.mjs` generates hotel, flight, activity and insurance links. Default links are ordinary provider searches, with `referral` UTMs and no partner claims. To enable a genuine approved partner, supply its complete HTTPS template in `NEXT_PUBLIC_AFFILIATE_HOTEL_URL`, `...FLIGHT_URL`, `...ACTIVITY_URL` or `...INSURANCE_URL` and enable the affiliate flag. `{destination}` is URL encoded. Preserve partner-required parameters and check partner rules before appending UTMs. Do not put secret keys into URLs.

Configured links are labelled and use `rel="sponsored noopener noreferrer"`; ordinary links use `noopener noreferrer`. Affiliate/provider clicks are internal events, never booking conversions. No live prices or availability are fetched. Follow partner reporting for actual attribution.

## Email and privacy

Verify the sender/domain in Resend, then test actual inbox delivery. Server success means the provider accepted the email, not that it arrived. A saved lead can succeed while email fails; the UI reports the separate outcomes. Marketing is absent: no automatic subscriptions, campaigns or unsupported “unsubscribe anytime” promise. Introducing marketing requires explicit consent and a working unsubscribe flow.

Local session storage preserves planner answers/results in the current tab; optional passport notes are omitted. Globe briefs use expiring local cache entries. The Clear draft action removes planner storage. No cookie banner is displayed because optional tracking cookies/scripts are not used. Privacy text describes providers and retention honestly; operator scheduling and qualified legal review remain launch tasks.

## Validation and security

Public JSON bodies are bounded to 24KB and validated with Zod. Inputs have field limits, normalized email, date checks, honeypots and safe errors. AI output is validated before rendering. Costly endpoints use per-visitor and global limits, bounded tokens, a 25-second timeout, no automatic retries, and process-local caching/deduplication. Limits fail closed if persistent protection is unavailable. Configure provider spending limits separately.

Same-origin mutations reject unrelated origins; wildcard CORS is removed. Headers include nosniff, frame restrictions, a referrer policy, permissions restrictions and a scoped CSP that preserves Next.js/WebGL. No service-role key reaches browser code. Preview/local indexing is disabled. See the launch checklist for remaining operational QA.

## Checks

```text
yarn test
yarn lint
yarn format:check
yarn build
```

Meaningful unit tests cover booking/UTMs, failed lead persistence, validation, dates, AI result contracts, location eligibility, secure socials, configuration and event privacy. Browser tests cover routes/internal links, planner back/recovery, API failures, globe handoff without WebGL, mobile sheet/menu controls, six viewports and automated WCAG checks.

```powershell
yarn playwright install chromium
# Start a production build on a separate port before browser checks.
yarn start --hostname 127.0.0.1 --port 3001
# In another terminal:
$env:QA_BASE_URL='http://localhost:3001'
yarn test:e2e
```

Optional `PLAYWRIGHT_CHROMIUM_EXECUTABLE` can select an already installed Chromium. `.qa/screenshots` and Playwright reports are ignored. Tests default to unconfigured checklist mode; live configured-provider QA is documented separately. Browser emulation/automated checks do not prove physical-device performance or screen-reader usability.

For a protected Vercel preview, authenticate using the owner account and set `QA_STORAGE_STATE` to a private Playwright cookie-state file under `.qa/`. This state is used by both browser and API tests; traces are disabled when it is present so access cookies are not captured. Remove the file after QA. Never send a deployment bypass secret as a global browser header, disable deployment protection, or commit authentication state. `vercel curl <actual-preview-url>/api/capabilities` can verify authenticated preview access through the CLI.

## Vercel preview, SEO and launch

`vercel.json` pins install/build commands. Push only the feature branch; use its authenticated Vercel preview and verify all routes/integrations before production. Set a genuine production domain/contact, complete migrations/retention/email/partner configuration, review legal copy and run owner QA. Do not merge automatically.

For UI/checklist QA before live services are configured, use the protected branch and preview settings in [the setup runbook](docs/ISOLATED_PREVIEW_SETUP.md). With the separate provider flags off, checklist mode makes no provider calls or database writes even if credentials are inherited. Missing cloud save/contact delivery is stated clearly. Remove the branch override only after isolated preview credentials, migrations, request protection and real contact information have been configured and tested.

Legacy Vercel variable names need deliberate migration: this implementation uses server-only `SUPABASE_URL` instead of `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_APP_URL` instead of `NEXT_PUBLIC_BASE_URL`, and `OPENAI_TRAVEL_MODEL` instead of `AI_MODEL`. Set `RATE_LIMIT_SALT` and a verified `NEXT_PUBLIC_CONTACT_EMAIL`; never infer a public contact from private notification/admin addresses. Old variables can stay in place during review but are not aliases for the new configuration. Do not change production or apply migrations to a shared production database merely to unblock preview QA.

Sitemap, canonical/OG/X metadata and Article schema use the configured application origin. Local/preview pages are noindex; planner/shared-trip routes are excluded from indexing. A branded generated social image and actual favicon are included. The homepage loads the interactive globe on the client. The NASA globe uses the local 5400px June texture on supported devices. Mapbox is off by default. Earth, the local atlas, nearby airports and planner handoff work without it.

### Mapbox cost controls

- **No Mapbox usage from this build:** leave `MAPBOX_MAPS_ENABLED` and `FARIELA_PREVIEW_MAPBOX` unset or false and their tokens empty. The old `NEXT_PUBLIC_MAPBOX_TOKEN` and `MAPBOX_TOKEN` are ignored. Search does not call Mapbox.
- **Optional metered mode:** only after checking the account's existing usage, set a dedicated URL-restricted browser **pk.** token as `MAPBOX_PUBLIC_TOKEN` and `MAPBOX_MAPS_ENABLED=true` in Vercel Production only. Use the exact HTTPS `NEXT_PUBLIC_APP_URL`, never a wildcard Vercel domain. Do not supply a secret key. The server hands the public token to a browser only after a reservation. Previews never receive it.
- **Optional protected preview:** use its own restricted browser token and isolated counters. See [Preview setup](docs/ISOLATED_PREVIEW_SETUP.md#protected-mapbox-preview).
- A click on Satellite or Streets requests a new map. Style changes on an existing map reuse it. POST /api/maps/start requires the canonical same origin, browser request metadata and the existing Supabase service-role rate limiter. No process-local fallback. Limits: 12/IP/hour, 1,000 per fixed 24 hours, 35,000 per fixed 31 days. Global keys survive deployments and salt changes. Failed attempts may consume reservations. Search and reverse lookup have separate 40/IP/hour limits and shared Nominatim throttling.
- Check counters in Supabase with `select key, count, expires_at from public.rate_limits where key in ('fariela:maps:day','fariela:maps:month');` These are app reservations, not invoices. Use one shared database across production instances. No new migration is needed. A lost database connection or denied reservation returns the user to Earth.
- **Stop:** set `MAPBOX_MAPS_ENABLED=false` and redeploy. For an immediate account stop revoke the dedicated token in Mapbox; existing browser sessions, past deployments, third parties and other apps may still consume account usage. The app cannot guarantee a billing cap. Check Mapbox Statistics and configure usage alerts separately.


[Production launch checklist](docs/PRODUCTION_LAUNCH_CHECKLIST.md) · [Analytics contract](docs/ANALYTICS.md)

Homepage photography: [Lisbon tram](https://images.unsplash.com/photo-1585208798174-6cedd86e019a) and [Aegean coast](https://images.unsplash.com/photo-1533105079780-92b9be482077) via Unsplash. Crops are served locally.

### Local place lookup

Explore loads the three files in `public/atlas` on demand. When live geocoding is disabled or fails, a pin uses approximate country boundaries, nearby indexed settlements and airport distances. No coordinates are sent to a third party for this fallback. The closest city is a planning base, not an address. Airports are candidates to check, not flight schedules. Distances are great-circle estimates. Unknown pins retain coordinates; the planner accepts an editable place or coordinate pair.

Data snapshot 2026-12-16. To refresh, run `python3 scripts/build-atlas.py cities15000.zip ne_50m_admin_0_countries.geojson airports.csv` from the repository root using:

- [GeoNames cities15000](https://download.geonames.org/export/dump/cities15000.zip), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Settlement names, time zones, country codes and rounded coordinates filtered and sorted by population.
- [Natural Earth 1:50m country polygons](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson), public domain. Quantized rings, not authoritative boundaries.
- [OurAirports](https://davidmegginson.github.io/ourairports-data/airports.csv), public domain. Airports marked for scheduled service with IATA codes; check current service directly.

## Founder and Ownership

Fariela was founded and developed by Giorgi Chavchanidze.

- GitHub: https://github.com/Mustusinho
- Contact: farielaofficial@gmail.com

Copyright (c) 2026 Giorgi Chavchanidze.
See [Copyright and Ownership](COPYRIGHT.md).
