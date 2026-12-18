'use client'
import { Copy, useLanguage } from '@/components/layout/LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { tripSchema, planSchema } from '@/lib/validation.mjs'
import { localPlan } from '@/lib/local-plan'
import { applyPlanChanges, suggestPlanChanges } from '@/lib/plan-suggestions.mjs'
import { checklistPlan } from '@/lib/trip-fallback.mjs'
import { localizedCountry } from '@/lib/language.mjs'
import { trackEvent } from '@/lib/events'
import TripResult from './TripResult'
import PlanSuggestions from './PlanSuggestions'
const draftKey = 'fariela-draft'
const legacyDraftKey = 'femintravel-draft'
const defaults = {
  destination: '',
  country: '',
  flexible: true,
  startDate: '',
  endDate: '',
  days: 5,
  budget: 'comfortable',
  companions: 'solo',
  style: 'mixed',
  interests: [],
  safety: [],
  accommodation: 'flexible',
  pace: 'balanced',
  passportNotes: ''
}
const steps = ['Where & when', 'Your travel rhythm', 'What matters to you', 'Review & create']
const interests = [
  'Food',
  'Art & museums',
  'Nature',
  'Architecture',
  'Local culture',
  'Beaches',
  'Shopping',
  'Walking'
]
const safety = [
  'Avoid late arrivals',
  'Prefer staffed accommodation',
  'Plan return transport',
  'Keep trusted contacts updated',
  'Allow extra rest time'
]
function Choice({ label, name, value, options, onChange }) {
  const { t } = useLanguage()
  return (
    <label className="field-label">
      {t(label)}
      <select
        className="input-fariela"
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {t(l)}
          </option>
        ))}
      </select>
    </label>
  )
}
export default function Planner({ initialDestination, initialCountry = '' }) {
  const { locale, t } = useLanguage()
  const [input, setInput] = useState({
      ...defaults,
      destination: initialDestination,
      country: initialCountry
    }),
    [step, setStep] = useState(0),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [result, setResult] = useState(null),
    [cap, setCap] = useState({}),
    heading = useRef(null)
  useEffect(() => {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem(draftKey) ?? sessionStorage.getItem(legacyDraftKey) ?? 'null'
      )
      if (saved) {
        const samePlace =
          initialDestination === saved.input?.destination &&
          (!initialCountry || initialCountry === saved.input?.country)
        setInput({
          ...defaults,
          ...saved.input,
          ...(initialDestination && !samePlace
            ? { destination: initialDestination, country: initialCountry, passportNotes: '' }
            : {})
        })
        if (!initialDestination || samePlace) {
          setStep(saved.step || 0)
          if (
            saved.result &&
            ['ai', 'checklist'].includes(saved.result.mode) &&
            planSchema.safeParse(saved.result.plan).success
          )
            setResult(saved.result)
        }
      }
    } catch {}
    setReady(true)
    fetch('/api/capabilities')
      .then((r) => r.json())
      .then(setCap)
      .catch(() => {})
  }, [initialDestination, initialCountry])
  useEffect(() => {
    if (ready)
      try {
        sessionStorage.setItem(
          draftKey,
          JSON.stringify({ input: { ...input, passportNotes: '' }, step, result })
        )
        sessionStorage.removeItem(legacyDraftKey)
      } catch {}
  }, [ready, input, step, result])
  useEffect(() => {
    if (ready) heading.current?.focus()
  }, [step, result, ready])
  function update(k, v) {
    setInput((prev) => ({ ...prev, [k]: v }))
    setError('')
  }
  function toggle(k, v) {
    update(k, input[k].includes(v) ? input[k].filter((x) => x !== v) : [...input[k], v])
  }
  function next() {
    const parsed = tripSchema.safeParse(input)
    if (step === 0 && !parsed.success) {
      setError(parsed.error.issues[0].message)
      return
    }
    trackEvent('trip_step_completed', { step, placement: 'plan' })
    setStep(step + 1)
  }
  function buildOnDevice() {
    if (busy) return
    const parsed = tripSchema.safeParse({ ...input, locale })
    if (!parsed.success) return setError(parsed.error.issues[0].message)
    const draft = planSchema.safeParse(localPlan(parsed.data, t))
    if (!draft.success) return setError('The result could not be read. Please retry.')
    setError('')
    setResult({ mode: 'checklist', local: true, plan: draft.data, locale })
  }
  async function generate(e, changePlanLanguage = false) {
    e.preventDefault()
    if (!changePlanLanguage && step < 3) {
      next()
      return
    }
    if (busy) return
    const parsed = tripSchema.safeParse(input)
    if (!parsed.success) {
      setError(parsed.error.issues[0].message)
      return
    }
    setBusy(true)
    setError('')
    trackEvent('trip_started', { destination: input.destination, placement: 'plan' })
    try {
      const r = await fetch('/api/trips/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...parsed.data, locale })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error)
      if (!['ai', 'checklist'].includes(data.mode) || !planSchema.safeParse(data.plan).success)
        throw new Error('The result could not be read. Please retry.')
      if (changePlanLanguage && data.mode !== 'ai')
        throw new Error(
          'Could not generate the itinerary in this language. Your previous version is still available.'
        )
      setResult({ ...data, locale })
      trackEvent('trip_generated', {
        destination: input.destination,
        mode: data.mode,
        placement: 'plan'
      })
    } catch (err) {
      setError(err.message || 'Could not create your plan. Please retry.')
      trackEvent('trip_generation_failed', { placement: 'plan' })
    } finally {
      setBusy(false)
    }
  }
  function clear() {
    try {
      sessionStorage.removeItem(draftKey)
      sessionStorage.removeItem(legacyDraftKey)
    } catch {}
    setInput({ ...defaults })
    setResult(null)
    setStep(0)
    setError('')
  }
  if (result) {
    const showLanguageUpdate = result.mode === 'ai' && result.locale !== locale
    const parsedInput =
      result.mode === 'checklist' && result.locale !== locale
        ? tripSchema.safeParse({ ...input, locale })
        : null
    const translatedChecklist = parsedInput?.success
    const displayedLocale = translatedChecklist ? locale : result.locale
    const basePlan = translatedChecklist
      ? result.local
        ? localPlan(parsedInput.data, t)
        : checklistPlan(parsedInput.data)
      : result.plan
    const suggestions = result.local ? suggestPlanChanges(basePlan, input, t) : []
    const decisions = result.decisions || {}
    const plan = result.local ? applyPlanChanges(basePlan, suggestions, decisions) : basePlan
    function decide(id, decision) {
      setResult((current) => ({ ...current, decisions: { ...current.decisions, [id]: decision } }))
    }
    return (
      <>
        <h1 ref={heading} tabIndex={-1}>
          {t('Your {place} trip', { place: t(input.destination) })}
        </h1>
        {showLanguageUpdate && (
          <div className="planner-note my-4">
            <p>{t('This itinerary uses the language selected when it was created.')}</p>
            {cap.ai && (
              <button
                type="button"
                className="btn-secondary mt-2 print:hidden"
                onClick={(event) => generate(event, true)}
                disabled={busy}
              >
                {t(busy ? 'Creating your plan…' : 'Generate itinerary in this language')}
              </button>
            )}
            {error && (
              <p role="alert" className="form-error print:hidden">
                {t(error)}
              </p>
            )}
          </div>
        )}
        <TripResult
          local={result.local === true}
          plan={plan}
          suggestions={
            result.local && (
              <PlanSuggestions suggestions={suggestions} decisions={decisions} onDecide={decide} />
            )
          }
          input={displayedLocale ? { ...input, locale: displayedLocale } : input}
          mode={result.mode}
          capabilities={cap}
        />
        <div className="flex gap-4 flex-wrap mt-8 print:hidden">
          <button
            className="btn-secondary"
            onClick={() => {
              setResult(null)
              setStep(3)
            }}
          >
            {t('Edit your choices')}
          </button>
          <button className="underline text-sm" onClick={clear}>
            {t('Clear draft')}
          </button>
        </div>
      </>
    )
  }
  return (
    <div className="planner-layout">
      <aside className="planner-aside">
        <p className="eyebrow">{t('Your trip, your priorities')}</p>
        <h1>{t('Make room for the journey.')}</h1>
        <p className="page-intro">
          <Copy>
            Tell us a little about the trip you have in mind. We’ll bring the days, arrival
            arrangements and practical preparation together.
          </Copy>
        </p>
        <div className="planner-note">
          <strong>{t('Thoughtful planning, honest limits')}</strong>
          <p>
            {t(
              cap.ai
                ? 'AI suggestions need your review.'
                : 'AI generation is unavailable on this deployment. You can create a preparation checklist tailored to your choices.'
            )}{' '}
            <Copy>Check current rules and availability with official sources.</Copy>
          </p>
        </div>
        <p className="text-xs text-gray-600 mt-6">
          <Copy>
            Your draft stays on this browser tab. Passport notes are excluded from the stored draft.
          </Copy>{' '}
          <button className="underline" onClick={clear}>
            {t('Clear draft')}
          </button>
        </p>
      </aside>
      <section className="planner-card">
        <ol aria-label={t('Planning progress')} className="step-progress">
          {steps.map((label, i) => (
            <li key={label} aria-current={step === i ? 'step' : undefined}>
              <span>{i + 1}</span>
              <small>{t(label)}</small>
            </li>
          ))}
        </ol>
        <progress
          value={step + 1}
          max={4}
          aria-label={t('Step {n} of 4', { n: step + 1 })}
          className="planner-progress"
        />
        <h2 ref={heading} tabIndex={-1}>
          {t(steps[step])}
        </h2>
        <form onSubmit={generate}>
          {step === 0 && (
            <div className="space-y-5">
              <label className="field-label">
                {t('Destination')}
                <input
                  className="input-fariela"
                  value={input.destination}
                  onChange={(e) => update('destination', e.target.value)}
                  maxLength={120}
                  autoComplete="off"
                  placeholder={t('City or region, e.g. Lisbon')}
                  required
                />
              </label>
              <label className="field-label">
                {t('Country (optional)')}
                <input
                  className="input-fariela"
                  value={input.country}
                  onChange={(e) => update('country', e.target.value)}
                  maxLength={80}
                />
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={input.flexible}
                  onChange={(e) => update('flexible', e.target.checked)}
                />{' '}
                {t('My dates are flexible')}
              </label>
              {input.flexible ? (
                <label className="field-label">
                  {t('Trip length (1–14 days)')}
                  <input
                    className="input-fariela"
                    type="number"
                    min={1}
                    max={14}
                    value={input.days}
                    onChange={(e) => update('days', Number(e.target.value))}
                  />
                </label>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="field-label">
                    {t('Arrival date')}
                    <input
                      className="input-fariela"
                      type="date"
                      value={input.startDate}
                      onChange={(e) => update('startDate', e.target.value)}
                    />
                  </label>
                  <label className="field-label">
                    {t('Departure date')}
                    <input
                      className="input-fariela"
                      type="date"
                      min={input.startDate}
                      value={input.endDate}
                      onChange={(e) => update('endDate', e.target.value)}
                    />
                  </label>
                </div>
              )}
              <p className="text-xs text-gray-600">
                <Copy>
                  Plan up to 14 days at a time. Exact dates don’t imply checked availability.
                </Copy>
              </p>
            </div>
          )}
          {step === 1 && (
            <div className="grid sm:grid-cols-2 gap-5">
              <Choice
                label={t('Travel companions')}
                value={input.companions}
                options={['solo', 'friends', 'couple', 'family'].map((x) => [x, x])}
                onChange={(v) => update('companions', v)}
              />
              <Choice
                label={t('Budget level')}
                value={input.budget}
                options={['budget', 'comfortable', 'luxury'].map((x) => [x, x])}
                onChange={(v) => update('budget', v)}
              />
              <Choice
                label={t('Travel style')}
                value={input.style}
                options={['mixed', 'culture', 'relaxation', 'adventure'].map((x) => [x, x])}
                onChange={(v) => update('style', v)}
              />
              <Choice
                label={t('Pace')}
                value={input.pace}
                options={['slow', 'balanced', 'active'].map((x) => [x, x])}
                onChange={(v) => update('pace', v)}
              />
              <Choice
                label={t('Accommodation preference')}
                value={input.accommodation}
                options={['flexible', 'hotel', 'hostel', 'apartment'].map((x) => [x, x])}
                onChange={(v) => update('accommodation', v)}
              />
            </div>
          )}
          {step === 2 && (
            <div className="space-y-6">
              <fieldset>
                <legend className="field-label mb-3">{t('Interests (optional)')}</legend>
                <div className="choice-grid">
                  {interests.map((v) => (
                    <label key={v} className="choice-chip">
                      <input
                        type="checkbox"
                        checked={input.interests.includes(v)}
                        onChange={() => toggle('interests', v)}
                      />
                      {t(v)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="field-label mb-3">
                  {t('Practical safety preferences (optional)')}
                </legend>
                <div className="space-y-3">
                  {safety.map((v) => (
                    <label key={v} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={input.safety.includes(v)}
                        onChange={() => toggle('safety', v)}
                      />
                      {t(v)}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="field-label">
                {t('Passport or visa planning constraints (optional)')}
                <textarea
                  className="input-fariela"
                  rows={3}
                  maxLength={300}
                  value={input.passportNotes}
                  onChange={(e) => update('passportNotes', e.target.value)}
                  placeholder={t('For example: I need to check transit visa requirements.')}
                />
              </label>
              <p className="text-xs text-gray-600">
                <Copy>
                  Do not enter passport numbers, medical details or other sensitive information.
                  When AI is enabled, these notes are sent to OpenAI for generation only. AI does
                  not verify visa eligibility.
                </Copy>
              </p>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-5">
              <dl className="review-grid">
                {[
                  [
                    'Destination',
                    [t(input.destination), localizedCountry(input.country, locale)]
                      .filter(Boolean)
                      .join(', ')
                  ],
                  [
                    'Dates',
                    input.flexible
                      ? t('{n} days, flexible', { n: input.days })
                      : `${input.startDate} – ${input.endDate}`
                  ],
                  [
                    'Travel',
                    [input.companions, input.budget, input.pace].map((item) => t(item)).join(' · ')
                  ],
                  [
                    'Interests',
                    input.interests.map((item) => t(item)).join(', ') || t(input.style)
                  ],
                  ['Accommodation', t(input.accommodation)],
                  [
                    'Planning priorities',
                    input.safety.map((item) => t(item)).join(', ') || t('General preparation')
                  ]
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{t(label)}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="planner-note">
                {t(
                  cap.ai
                    ? 'Your choices are sent to AI for itinerary suggestions.'
                    : 'You’ll receive a planning checklist; destination-specific AI suggestions are unavailable.'
                )}{' '}
                <Copy>
                  Review every suggestion before booking. Saving is optional and only available when
                  configured.
                </Copy>
              </p>
            </div>
          )}
          <p role="alert" className="form-error">
            {t(error)}
          </p>
          <div className="planner-actions">
            {step > 0 && (
              <button
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={() => setStep(step - 1)}
              >
                {t('Back')}
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                className="btn-primary"
                onClick={(e) => {
                  e.preventDefault()
                  next()
                }}
              >
                {t('Continue')}
              </button>
            ) : (
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy
                  ? t('Creating your plan…')
                  : cap.ai
                    ? t('Create my itinerary')
                    : t('Create my planning checklist')}
              </button>
            )}
          </div>
          {step === 3 && (
            <button
              type="button"
              className="btn-secondary mt-4"
              disabled={busy}
              onClick={buildOnDevice}
            >
              {t('Plan on this device without AI')}
            </button>
          )}
          {busy && (
            <p role="status" className="text-sm mt-4">
              <Copy>Preparing your plan. This may take a moment.</Copy>
            </p>
          )}
        </form>
      </section>
    </div>
  )
}
