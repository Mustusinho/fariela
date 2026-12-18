# Fariela production launch checklist

The release target is the Fariela Vercel project connected to `Mustusinho/fariela`. Stage a production build of the verified commit with production environment variables and confirm the assigned alias after publishing. Save the previous production deployment ID before moving any domain. Keep independent preview credentials and data.

## Go-live sequence

The default scope is the full Fariela release. Use a Fariela-branded origin and verify its ownership, routing and TLS before assigning production traffic. The former custom domain is no longer owned by Gio. It is retired from the launch plan.

| Order | Owner | Status | Completion check |
| --- | --- | --- | --- |
| 1. Confirm public identity | Gio and launch operator | Fariela name and public inbox approved | The approved support inbox is configured in Vercel. Confirm a Fariela-branded public origin and route it to the tested production build. |
| 2. Connect production storage | Launch operator and account owner | Waiting on production credentials | Use a production Supabase project separate from preview. Apply the versioned schema, confirm role boundaries and configure retention and rate limiting. Test write, recovery and expiration with synthetic data. |
| 3. Connect the launch integrations | Launch operator and account owner | Waiting on provider access | Bind the public Mapbox token to the confirmed origin and validate usage controls. Verify the AI model and budget if enabled. Confirm booking partner access before exposing in-app inventory. Dated provider links are ready. |
| 4. Stage and test | Launch operator | Local-only build verified | The staged build uses the approved production settings. Check EN, ES and KA, the globe, local plan, PDF export, provider links and every enabled integration. Confirm the canonical address and expected indexing state. |
| 5. Switch and verify | Launch operator | Waiting on steps 1–4 | Confirm the new revision serves on the public alias without a sign-in wall. Check the home page and run the core journey again. Restore the previous deployment if the public build fails a required check. |

### Production configuration

| Setting | What goes there |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Confirmed HTTPS origin with no path. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public inbox approved for support and privacy requests. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RATE_LIMIT_SALT` | Dedicated production database URL, server-only role key and private rate-limit salt. Set these in Vercel Production. |
| `MAPBOX_MAPS_ENABLED`, `MAPBOX_PUBLIC_TOKEN` | Intentional opt-in and dedicated browser token restricted to the approved origin. |
| `OPENAI_API_KEY`, `OPENAI_TRAVEL_MODEL` | Verified production key and model with approved request and budget limits when AI is in scope. |
| `SITE_INDEXING_ENABLED` | Enable after verifying the public domain, canonical and localized sitemap. |

Enter secret values directly in Vercel Production. Keep preview credentials scoped to Preview. Use the sections below for provider-specific checks.

### Verified baseline

- The protected branch serves the current Fariela code, including recovery links in preview and dated stay searches. The local-only production build passed 23 unit tests and three focused browser journeys.
- The legacy production alias serves `dd340ed`. Preserve the deployment for rollback. Detach the retired custom domain assignments from the Vercel project. Keep the legacy generated alias available until the Fariela replacement is ready.
- The approved public contact is configured. Production still needs its own Supabase credentials and rate-limit salt. The shared legacy Mapbox setting does not establish a restricted production token.
- If Gio opts into the public beta, set `FARIELA_PUBLIC_LOCAL_ONLY=true` on Production and stage that build. Its scope is Earth, local planning, PDF and provider search links. The production flag isolates AI, cloud saving, transactional email and analytics from inherited settings. Both release paths need the confirmed public origin.

The [isolated preview runbook](ISOLATED_PREVIEW_SETUP.md) applies to Preview.

## Environment and deployment

- [x] Confirm the owner-controlled Vercel project is linked to `Mustusinho/fariela`. The repository build settings are in `vercel.json`.
- [ ] Use isolated preview credentials and a test database. Do not send test leads/messages to real customers.
- [ ] For UI/checklist QA before live setup, set `FEMINTRAVEL_PREVIEW_CHECKLIST=true` on Vercel **Preview**, scoped to `feat/femintravel-production-v2`, and redeploy. Inherited provider credentials are disabled; no live AI, storage, email, analytics or external geocoding is exercised. Production ignores this flag. Remove the branch override only when the isolated live-preview integration checks below can be completed.
- [ ] Copy names from `.env.example` into the appropriate Vercel environments; never commit actual values.
- [ ] Review legacy names deliberately: configure server-only `SUPABASE_URL`, `NEXT_PUBLIC_APP_URL` and `OPENAI_TRAVEL_MODEL` instead of relying on `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_BASE_URL` or `AI_MODEL`. Keep production variables untouched during preview repair. Private `EMAIL_TO`/admin addresses do not establish a public contact inbox.
- [ ] Set `NEXT_PUBLIC_APP_URL` to the real HTTPS application origin with no path and `NEXT_PUBLIC_CONTACT_EMAIL` to an actually owned, monitored inbox. Production builds reject missing values.
- [ ] Keep `SITE_INDEXING_ENABLED=false` until domain and production content are approved. Preview/local deployments always return noindex even when this flag is true.
- [ ] Run `yarn check:env`. A configured production integration requires persistent rate limiting and a private `RATE_LIMIT_SALT` of at least 32 characters. Generate it in a password manager or secure random generator.
- [ ] Keep `NEXT_PUBLIC_PREMIUM_ENABLED=false`; no checkout or marketing subscription exists.

## Supabase migrations and retention

- [ ] Create an owner-controlled Supabase project; take a database backup before applying migrations to existing data.
- [ ] Install the Supabase CLI (QA used 2.109.1), then run `supabase login` and `supabase link --project-ref <actual-project-ref>` locally. Do not place database passwords in committed command files.
- [ ] Run `supabase migration list` and `supabase db push --dry-run` to review pending versions against the linked project.
- [ ] Apply with `supabase db push` in this exact filename order:
  1. `20261002204904_production_baseline.sql`: compatible existing tables, indexes and curated destinations; no demo article seed.
  2. `20261002204956_production_security.sql`: email normalization/unique index, trips, shared rate limits, RLS, explicit grants, cleanup function.
- [ ] If duplicate normalized lead emails exist, the second migration stops. Reconcile duplicates deliberately after backup; it never deletes them automatically. Retry the migration after reconciliation. Never reset a remote production database.
- [ ] Do not run deprecated `supabase/schema.sql`. Existing schemas without migration history can use the compatible first migration; inspect the dry run and existing column types before applying.
- [ ] Set server-only `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `RATE_LIMIT_SALT`. Never use a `NEXT_PUBLIC_` service-role variable.
- [ ] Confirm anon/authenticated roles cannot access leads, events, saved trips, brief caches or rate limits. Only public destinations/articles have explicit read policies. AI/output caching is currently process-local and bounded; it is not persistence.
- [ ] Enable Supabase Cron in the owner dashboard and schedule `select public.purge_expired_data();` daily as a database owner. The versioned function deletes expired trips/rate limits, events older than 30 days and leads older than 90 days. Inspect the job's permissions and run history. No retention schedule is active merely because migrations exist.
- [ ] Verify a saved trip reloads in a separate browser, expires after 30 days, and excludes passport notes. Anyone holding its opaque link can view it. Tokens are stored only as SHA-256 hashes in the database.
- [ ] Verify a valid lead is persisted before success; duplicate email updates one record; a forced database failure returns an error and never shows Saved.

## AI and geocoding

- [ ] Add an owner-provided `OPENAI_API_KEY` only after Supabase request protection works. Set `OPENAI_TRAVEL_MODEL` to an available JSON-capable model (current configured model `gpt-6-luna`). Configure provider budget alerts and spending limits.
- [ ] Test genuine AI generation, valid ordered days, safe fallback on malformed output/timeout and provider failure. Calls use a 25-second timeout, bounded tokens, no automatic retries, one-hour process cache and in-flight deduplication.
- [ ] Verify per-visitor limits (trip generation 6/hour, shared AI 12/hour, chat 30/hour) and global paid-AI cap (200/hour). These are ceilings, not a monetary spending guarantee. Outside Vercel, public request identities share a conservative bucket.
- [ ] Keep `MAPBOX_MAPS_ENABLED=false` and omit `MAPBOX_PUBLIC_TOKEN` for no Mapbox calls. Confirm /api/capabilities shows maps:false and Earth → pin → plan works. See README for the optional metered mode, usage alerts and emergency shutdown.
- [ ] Check ocean, desert, remote region and distant reverse matches do not produce city-specific briefs. Verify geocoding attribution, failure messaging and city search.

## Transactional email and contact

- [ ] Verify a sending domain and sender in Resend. Set `RESEND_API_KEY`, `EMAIL_FROM` and the real contact inbox.
- [ ] Test contact validation, empty honeypot, rate limits, delivery acceptance and provider error states. Verify actual inbox delivery separately; provider acceptance is not delivery proof.
- [ ] Test kit email and saved-trip recovery email with explicit one-time requests. Persisting a kit request and emailing it have separate outcomes.
- [ ] Keep marketing disabled. There is no subscriber list, campaign sender or unsubscribe workflow. Add real consent/unsubscribe architecture before promising subscriptions.

## Booking, social and brand

- [ ] Leave ordinary provider searches enabled if no affiliate contract exists. They disclose that no relationship is configured; no live price or availability is claimed.
- [ ] For real partners only, set approved public HTTPS templates in `NEXT_PUBLIC_AFFILIATE_HOTEL_URL`, `...FLIGHT_URL`, `...ACTIVITY_URL`, `...INSURANCE_URL`, then set `NEXT_PUBLIC_AFFILIATES_ENABLED=true` and rebuild. Optional `{destination}` is URL encoded. Validate partner-required parameters and whether appended UTMs are allowed by the partner.
- [ ] Follow each enabled link and confirm partner attribution using actual partner reporting. An internal click is never a booking conversion.
- [ ] Optional: set actual profile URLs in the six `NEXT_PUBLIC_SOCIAL_*` variables and rebuild. Empty/invalid platforms are hidden. Social accounts are not technically required to launch.
- [ ] Check `/opengraph-image`, `/icon.svg`, Open Graph and X cards against the actual domain. Inspect social preview rendering.
- [ ] Review NASA Earth asset attribution in `public/earth/ATTRIBUTION.md`. It is a historical texture, not current satellite imagery. No endorsement is claimed.

## Privacy, security and content

- [ ] Have qualified counsel review About/contact/privacy/terms/affiliate disclosure/storage policy against the real operator, jurisdiction, providers and retention schedule before commercial launch. No company registration, team or compliance certification is invented.
- [ ] Decide whether first-party measurement is appropriate. It defaults off; see `docs/ANALYTICS.md`. No optional tracking cookies or third-party analytics scripts are loaded. Add functional consent before introducing trackers that require it.
- [ ] Review deployment logs/provider retention and access to service keys. Never log full lead, passport or chat payloads.
- [ ] Confirm cross-origin mutation requests fail, wildcard CORS is absent, private routes use no-store, preview pages are noindex, shared-trip pages are noindex with no-referrer.
- [ ] Inspect headers: nosniff, strict-origin referrer policy, frame denial, permissions restrictions and narrowly scoped CSP. The CSP intentionally does not claim to block every inline script; hardening it further requires testing Next.js and WebGL resources.
- [ ] Review all published articles and six destination pages. There are no live visa, safety, weather, availability or pricing guarantees. Check official sources before adding time-sensitive details; add genuine source and verification date only after verification.
- [ ] Scan changed files for secrets and production placeholders; review every match rather than deleting valid anchors, documentation examples or test fixtures.

## Vercel preview and owner QA

- [ ] Push the feature branch normally: `git push origin feat/femintravel-production-v2`. Never force push or merge `main` automatically.
- [ ] Open the Vercel preview generated from this commit; if Git integration is absent, create a preview from the authenticated owner project. Do not run a production deployment command.
- [ ] Run `yarn test`, `yarn lint`, `yarn build`, `git diff --check`.
- [ ] Run `yarn playwright install chromium` once, then `QA_BASE_URL=<actual-preview-url> yarn test:e2e` against a checklist-mode preview. On PowerShell set `$env:QA_BASE_URL='<actual-preview-url>'` first. If AI/storage is enabled, use the separate integration checks above; unconfigured-mode assertions intentionally expect features to be unavailable.
- [ ] If deployment protection is enabled, sign in using the owner's Vercel account. For automation use a private host-scoped Playwright cookie state in `.qa/` and set `QA_STORAGE_STATE` to its path; traces are disabled for these runs. Delete local authentication files after QA and revoke temporary automation bypass access when no longer needed. Keep deployment protection enabled.
- [ ] Check `/`, `/plan`, `/globe`, `/destinations`, all six destination slugs, `/blog`, all three article slugs, `/free-kit`, `/about`, `/contact`, `/privacy`, `/terms`, `/affiliate-disclosure`, `/cookies`, `/accessibility` and invalid-route 404s.
- [ ] Complete destination/date/companion/budget/style/interests/safety onboarding, go back, generate, inspect all results, print, save/recover/share/email where configured. Verify disabled integrations never produce success confirmations.
- [ ] Check internal links, affiliate links, real social links, contact and lead failures, API payload limits and 429 behavior.
- [ ] Check desktop 1280/1440/1920 and mobile 360×800/390×844/430×932. Test sheet expand/drag/close/scroll, keyboard-only planning, reduced motion and a browser without WebGL. Automated emulation does not replace actual iOS/Android touch-device QA.
- [ ] Inspect mobile results, footer, forms, visible errors and image loading. Review automated WCAG findings and perform screen-reader testing manually.
- [ ] Configure the production domain/DNS/TLS in the owner account, approve actual privacy/contact information and complete provider integration QA.
- [ ] Verify the staged production build and record the deployment used for rollback. Promote the tested build after its public scope and host are confirmed.
