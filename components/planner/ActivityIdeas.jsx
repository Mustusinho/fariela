'use client'
import { useState } from 'react'
import { useLanguage } from '@/components/layout/LanguageProvider'
import { localizedCountry } from '@/lib/language.mjs'

function search(query) {
  return 'https://www.google.com/search?' + new URLSearchParams({ q: query })
}

export default function ActivityIdeas({ input, plan, enabled }) {
  const { t, locale } = useLanguage()
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const ideas = result?.locale === locale ? result.ideas : null
  const place = [t(input.destination), localizedCountry(input.country, locale)]
    .filter(Boolean)
    .join(', ')
  const dates =
    !input.flexible && input.startDate
      ? [input.startDate, input.endDate].filter(Boolean).join(' – ')
      : ''
  const searchTerms =
    locale === 'es'
      ? 'horario entradas sitio oficial'
      : locale === 'ka'
        ? 'სამუშაო საათები ბილეთები ოფიციალური საიტი'
        : 'opening hours tickets official website'

  async function getIdeas() {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      const r = await fetch('/api/trips/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: input.destination,
          country: input.country || '',
          locale,
          startDate: input.flexible ? '' : input.startDate || '',
          endDate: input.flexible ? '' : input.endDate || '',
          days: plan.days.length,
          interests: input.interests,
          pace: input.pace,
          budget: input.budget,
          style: input.style,
          dayTitles: plan.days.map((day) => day.title)
        })
      })
      const data = await r.json()
      if (!r.ok || data.mode !== 'ai' || !Array.isArray(data.ideas)) throw new Error('Unavailable')
      setResult({ locale, ideas: data.ideas })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="result-section my-6">
      <h2>{t('What to do and when')}</h2>
      <p>
        {t('Activity ideas for {place}', { place })}
        {dates && ' · ' + dates}
      </p>
      <p className="text-sm mt-2">
        {t(
          'Suggested timing only. Check opening hours, tickets and transport with the venue or operator for your dates.'
        )}
      </p>
      {enabled && !ideas && (
        <button type="button" className="btn-primary mt-3" disabled={busy} onClick={getIdeas}>
          {t(busy ? 'Finding ideas…' : 'Get activity suggestions')}
        </button>
      )}
      {failed && (
        <p role="status" className="mt-3">
          {t('Suggestions are unavailable right now. Your itinerary is still ready.')}
        </p>
      )}
      {ideas && (
        <ol className="mt-4 grid sm:grid-cols-2 gap-3" aria-live="polite">
          {ideas.map((idea, i) => (
            <li className="rounded-xl border p-4" key={i}>
              <p className="eyebrow">
                {t('Day {n} · {period}', { n: idea.day, period: t(idea.period) })}
              </p>
              <h3 className="font-bold my-2">{idea.name}</h3>
              <p>{idea.reason}</p>
              <p className="text-sm mt-2">
                <strong>{t('Backup idea')}:</strong> {idea.backup}
              </p>
              <p className="text-xs mt-2">
                {t(dates ? 'Availability not checked for your dates' : 'Availability not checked')}
              </p>
              <a
                className="underline inline-block mt-2 text-sm"
                target="_blank"
                rel="noopener noreferrer"
                href={search([idea.name, place, searchTerms].join(' '))}
              >
                {t('Check hours and tickets ↗')}
              </a>
            </li>
          ))}
        </ol>
      )}
      {(!ideas || !enabled) && (
        <a
          className="underline block mt-3"
          target="_blank"
          rel="noopener noreferrer"
          href={search([place, dates, input.interests.join(' '), searchTerms].join(' '))}
        >
          {t('Search activities for this trip ↗')}
        </a>
      )}
    </section>
  )
}
