import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestPlanChanges, applyPlanChanges } from '../lib/plan-suggestions.mjs'
import { readConfig, configErrors } from '../lib/config.mjs'
import { datedStayLink } from '../lib/booking.mjs'
import { checklistPlan } from '../lib/trip-fallback.mjs'
import { tripSchema, planSchema } from '../lib/validation.mjs'
import { publicLanguagePath, unprefixedPath } from '../lib/public-language-path.mjs'
import { translate } from '../lib/translate.mjs'

test('on-device proposals fit one-day to two-week plans and keep the original snapshot', () => {
  for (const locale of ['en', 'es', 'ka']) {
    for (const days of [1, 2, 4, 14]) {
      const input = tripSchema.parse({ destination: 'Barcelona', days, locale, budget: 'budget' })
      const before = checklistPlan(input)
      const snapshot = JSON.stringify(before)
      const t = (key, params) => translate(locale, key, params)
      const suggestions = suggestPlanChanges(before, input, t)
      assert.ok(suggestions.length >= 2 && suggestions.length <= 5)
      const decisions = Object.fromEntries(suggestions.map(({ id }) => [id, { status: 'applied' }]))
      const applied = applyPlanChanges(before, suggestions, decisions)
      assert.equal(planSchema.safeParse(applied).success, true)
      assert.equal(applied.days.length, days)
      assert.equal(JSON.stringify(before), snapshot)
      assert.notEqual(applied.budget, before.budget)
      assert.deepEqual(
        applyPlanChanges(before, suggestions, { budget: { status: 'skipped' } }),
        before
      )
      assert.equal(
        applyPlanChanges(before, suggestions, {
          budget: { status: 'applied', customText: 'Compare quotes.' }
        }).budget,
        'Compare quotes.'
      )
      assert.equal(
        applyPlanChanges(before, suggestions, {
          budget: { status: 'applied', customText: 'X'.repeat(1001) }
        }).budget,
        applied.budget
      )
    }
  }
})

test('localized public URLs preserve query and hash while private routes keep their paths', () => {
  assert.equal(publicLanguagePath('/', 'es'), '/es')
  assert.equal(
    publicLanguagePath('/destinations/tokyo?source=home#arrival', 'ka'),
    '/ka/destinations/tokyo?source=home#arrival'
  )
  assert.equal(publicLanguagePath('/plan?destination=Tokyo', 'ka'), '/plan?destination=Tokyo')
  assert.equal(publicLanguagePath('/trips/private', 'es'), '/trips/private')
  assert.equal(publicLanguagePath('/api/maps/start', 'es'), '/api/maps/start')
  assert.equal(publicLanguagePath('//example.test/blog', 'es'), '//example.test/blog')
  assert.equal(publicLanguagePath('/es/blog', 'ka'), '/es/blog')
  assert.equal(unprefixedPath('/ka/destinations'), '/destinations')
})

test('the preview save switch enables only trip persistence and requires isolated credentials', () => {
  const env = {
    VERCEL_ENV: 'preview',
    NODE_ENV: 'production',
    FEMINTRAVEL_PREVIEW_CHECKLIST: 'true',
    FARIELA_PREVIEW_TRIP_SAVE: 'true',
    SUPABASE_URL: 'https://isolated.example',
    SUPABASE_SERVICE_ROLE_KEY: 'test',
    RATE_LIMIT_SALT: 's'.repeat(32),
    RESEND_API_KEY: 'inherited',
    EMAIL_FROM: 'inherited@example.test',
    NEXT_PUBLIC_CONTACT_EMAIL: 'owner@example.test',
    NEXT_PUBLIC_ANALYTICS_ENABLED: 'true'
  }
  const enabled = readConfig(env)
  assert.equal(enabled.tripStorage, true)
  assert.equal(enabled.previewTripSave, true)
  for (const key of ['storage', 'mapsPreview', 'ai', 'email', 'analytics'])
    assert.equal(enabled[key], false)
  assert.equal(readConfig({ ...env, FARIELA_PREVIEW_TRIP_SAVE: '' }).tripStorage, false)
  assert.equal(readConfig({ ...env, SUPABASE_URL: 'http://isolated.example' }).tripStorage, false)
  assert.equal(readConfig({ ...env, SUPABASE_SERVICE_ROLE_KEY: '' }).tripStorage, false)
  assert.equal(readConfig({ ...env, RATE_LIMIT_SALT: 'too-short' }).tripStorage, false)
  assert.equal(readConfig({ ...env, VERCEL_ENV: 'production' }).previewTripSave, false)
})

test('dated hotel search preserves approved attribution and rejects invalid or stale trip details', () => {
  const destination = { name: 'Barcelona', country: 'Spain' }
  const trip = {
    checkIn: '2027-03-16',
    checkOut: '2027-03-19',
    adults: '2',
    rooms: '1',
    childAges: ['7', '0']
  }
  const env = {
    NEXT_PUBLIC_AFFILIATES_ENABLED: 'true',
    NEXT_PUBLIC_AFFILIATE_HOTEL_URL:
      'https://www.booking.com/searchresults.html?aid=fixture&ss={destination}&age=11'
  }
  const today = '2026-12-18'
  const result = datedStayLink(destination, trip, today, env)
  assert.equal(result.affiliate, true)
  const url = new URL(result.url)
  assert.equal(url.searchParams.get('aid'), 'fixture')
  assert.equal(url.searchParams.get('ss'), 'Barcelona, Spain')
  assert.equal(url.searchParams.get('checkin'), '2027-03-16')
  assert.equal(url.searchParams.get('checkout'), '2027-03-19')
  assert.equal(url.searchParams.get('group_adults'), '2')
  assert.equal(url.searchParams.get('group_children'), '2')
  assert.equal(url.searchParams.get('no_rooms'), '1')
  assert.deepEqual(url.searchParams.getAll('age'), ['7', '0'])
  for (const invalid of [
    { checkIn: '2026-12-17' },
    { checkIn: '2027-02-29' },
    { checkOut: '2027-03-16' },
    { adults: '' },
    { rooms: '0' },
    { childAges: ['18'] },
    { childAges: [''] }
  ])
    assert.equal(datedStayLink(destination, { ...trip, ...invalid }, today, env), null)
  for (const url of [
    'https://affiliate.example/?id=fixture',
    'https://www.booking.com/hotel/es/example.html?aid=fixture',
    'https://www.booking.com/searchresults.html?ss=Paris&aid=fixture'
  ]) {
    assert.equal(
      datedStayLink(destination, trip, today, {
        ...env,
        NEXT_PUBLIC_AFFILIATE_HOTEL_URL: url
      }),
      null
    )
  }
  assert.equal(datedStayLink(destination, trip, today).affiliate, false)
})

test('local-only production ignores inherited integrations and still requires public contact and origin', () => {
  const env = {
    VERCEL_ENV: 'production',
    NODE_ENV: 'production',
    FARIELA_PUBLIC_LOCAL_ONLY: 'true',
    OPENAI_API_KEY: 'test',
    SUPABASE_URL: 'https://test.invalid',
    RESEND_API_KEY: 'test',
    EMAIL_FROM: 'test@example.invalid',
    NEXT_PUBLIC_ANALYTICS_ENABLED: 'true',
    NEXT_PUBLIC_APP_URL: 'https://fariela.example',
    NEXT_PUBLIC_CONTACT_EMAIL: 'owner@example.invalid'
  }
  const config = readConfig(env)
  for (const key of ['ai', 'storage', 'tripStorage', 'email', 'analytics'])
    assert.equal(config[key], false, key)
  assert.deepEqual(configErrors(env), [])
  assert.equal(configErrors({ ...env, FARIELA_PUBLIC_LOCAL_ONLY: 'false' }).length > 0, true)
  assert.equal(configErrors({ ...env, NEXT_PUBLIC_APP_URL: '' }).length > 0, true)
  assert.equal(configErrors({ ...env, NEXT_PUBLIC_CONTACT_EMAIL: '' }).length > 0, true)
  assert.equal(readConfig({ ...env, VERCEL_ENV: 'preview' }).publicLocalOnly, false)
})
