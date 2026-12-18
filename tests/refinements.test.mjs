import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestPlanChanges, applyPlanChanges } from '../lib/plan-suggestions.mjs'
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
