'use client'
import ActivityIdeas from './ActivityIdeas'
import { useLanguage } from '@/components/layout/LanguageProvider'
import { useState } from 'react'
import Link from '@/components/layout/SiteLink'
import BookingCTAs from '@/components/BookingCTAs'
import LeadCapture from '@/components/LeadCapture'
import { trackEvent } from '@/lib/events'
export default function TripResult({
  plan,
  input,
  mode,
  local = false,
  suggestions = null,
  capabilities = {},
  existingToken,
  existingId
}) {
  const { t } = useLanguage()
  const [token, setToken] = useState(existingToken || ''),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(''),
    [emailStatus, setEmailStatus] = useState(''),
    [tripId, setTripId] = useState(existingId),
    [savedPlan, setSavedPlan] = useState(null)
  const changedSinceSave = Boolean(local && token && savedPlan !== JSON.stringify(plan))
  async function save() {
    if (busy || (token && !changedSinceSave)) return
    setBusy(true)
    setStatus('')
    try {
      const r = await fetch('/api/trips/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, input, mode })
      })
      const b = await r.json()
      if (!r.ok) throw new Error(b.error)
      setSavedPlan(JSON.stringify(plan))
      setToken(b.token)
      setTripId(b.id)
      setStatus('Trip saved for 30 days. Keep the recovery link.')
      trackEvent('trip_saved', { placement: 'trip_result', trip_id: b.id })
    } catch (err) {
      setStatus(err.message || 'The trip was not saved. Please retry.')
    } finally {
      setBusy(false)
    }
  }
  const url = token
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/trips/${token}`
    : ''
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: `${input.destination} · Fariela`, url })
      else {
        await navigator.clipboard.writeText(url)
        setStatus('Trip link copied.')
      }
    } catch (e) {
      if (e.name !== 'AbortError')
        setStatus('Sharing is unavailable. Select and copy the recovery link below.')
    }
  }
  async function email(e) {
    e.preventDefault()
    if (emailStatus === 'Sending…') return
    setEmailStatus('Sending…')
    try {
      const r = await fetch('/api/trips/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email: new FormData(e.currentTarget).get('email') })
      })
      const b = await r.json()
      if (!r.ok) throw new Error(b.error)
      setEmailStatus('Trip email accepted for delivery.')
    } catch (err) {
      setEmailStatus(err.message || 'Email delivery failed.')
    }
  }
  const sections = [
    ['Arrival strategy', 'arrival'],
    ['Areas to consider', 'areas'],
    ['Transport guidance', 'transport'],
    ['Night planning', 'night'],
    ['Practical safety checklist', 'safety'],
    ['Packing suggestions', 'packing'],
    ['Food & activities', 'food'],
    ['Check before booking', 'verification']
  ]
  return (
    <div className="trip-result">
      <div className="result-banner">
        <span className="eyebrow">
          {t(mode === 'ai' ? 'AI-generated suggestions' : 'Personalized preparation checklist')}
        </span>
        <p>
          {local
            ? t(
                'Built on this device using your preferences and available guide notes. Check current details before booking.'
              )
            : mode === 'ai'
              ? t('These suggestions have not been checked against live sources.')
              : t(
                  'Destination-specific AI suggestions are unavailable. This framework reflects your choices and uses general preparation guidance.'
                )}{' '}
          {t('No safety rating or live prices are provided.')}
        </p>
      </div>
      <p className="page-intro mt-6">{plan.overview}</p>
      {suggestions}
      <div className="result-layout">
        <section>
          <h2 className="result-title">{t('Your days, thoughtfully arranged')}</h2>
          <div className="itinerary">
            {plan.days.map((d) => (
              <article key={d.day} className="day-card">
                <p className="eyebrow">{t('Day {n}', { n: d.day })}</p>
                <h3>{d.title}</h3>
                {[
                  ['Morning', d.morning],
                  ['Afternoon', d.afternoon],
                  ['Evening', d.evening]
                ].map(([label, content]) => (
                  <div key={label}>
                    <h4>{t(label)}</h4>
                    <p>{content}</p>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </section>
        <aside className="result-sidebar">
          <h2>{t('Keep your plan')}</h2>
          {capabilities.save && (!token || changedSinceSave) && (
            <>
              <p>
                {t(
                  'Save an anonymous recovery link for 30 days. Anyone with the link can view the plan. Avoid private details.'
                )}
              </p>
              <button className="btn-primary w-full mt-4" disabled={busy} onClick={save}>
                {t(
                  busy
                    ? 'Saving…'
                    : changedSinceSave
                      ? 'Save updated copy'
                      : 'Save & get recovery link'
                )}
              </button>
            </>
          )}
          {!capabilities.save && !token && (
            <p>
              {t(
                'Cloud saving is unavailable on this deployment. This planner draft stays in the current browser tab. You can print or download the plan.'
              )}
            </p>
          )}
          {token && (
            <>
              {changedSinceSave && (
                <p className="mt-4">
                  {t('This recovery link opens an earlier version of your plan.')}
                </p>
              )}
              <label className="field-label mt-4">
                {t('Recovery link')}
                <input
                  readOnly
                  value={url}
                  className="input-fariela"
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button className="btn-secondary w-full mt-3" onClick={share}>
                {t('Share or copy link')}
              </button>
              {capabilities.email && (
                <form className="mt-4 space-y-3" onSubmit={email}>
                  <label className="field-label">
                    {t('Email this saved trip')}
                    <input
                      type="email"
                      name="email"
                      className="input-fariela"
                      maxLength={254}
                      required
                    />
                  </label>
                  <p className="text-xs">
                    {t('One-time delivery only; no marketing subscription.')}
                  </p>
                  <button className="btn-secondary" disabled={emailStatus === 'Sending…'}>
                    {t('Send trip link')}
                  </button>
                  <p role="status">{t(emailStatus)}</p>
                </form>
              )}
            </>
          )}
          <p role="status" className="text-sm mt-3">
            {t(status)}
          </p>
          <button className="underline text-sm mt-4" onClick={() => window.print()}>
            {t('Print / save as PDF')}
          </button>
          <Link href="/globe" className="block mt-5 text-sm underline">
            {t('Explore the globe')}
          </Link>
          <Link href="/free-kit" className="block mt-3 text-sm underline">
            {t('Open general planning kit')}
          </Link>
        </aside>
      </div>
      <ActivityIdeas input={input} plan={plan} enabled={!local && capabilities.ai === true} />
      <div className="result-sections">
        {sections.map(([title, key]) => (
          <section className="result-section" key={key}>
            <h2>{t(title)}</h2>
            <ul>
              {plan[key].map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="result-section my-6">
        <h2>{t('Budget overview')}</h2>
        <p>{plan.budget}</p>
        <p className="text-xs text-gray-600 mt-3">
          {t(
            'Estimates and preferences are planning guidance. Obtain current quotes before booking.'
          )}
        </p>
      </section>
      <section className="result-section my-6 print:hidden">
        <h2>{t('Book your trip')}</h2>
        <BookingCTAs
          destination={{ name: input.destination, country: input.country }}
          placement="trip_result"
          tripId={tripId}
          trip={input}
        />
      </section>
      <LeadCapture placement="trip_result" />
    </div>
  )
}
