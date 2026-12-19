'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/components/layout/LanguageProvider'
import { datedStayLink } from '@/lib/booking.mjs'

function browserDate() {
  const date = new Date()
  return [
    String(date.getFullYear()),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-')
}

export default function StaySearch({ destination, trip, env, onProviderClick }) {
  const { t } = useLanguage()
  const [today, setToday] = useState('')
  const [form, setForm] = useState({
    checkIn: trip.flexible ? '' : trip.startDate || '',
    checkOut: trip.flexible ? '' : trip.endDate || '',
    adults: trip.companions === 'couple' ? '2' : trip.companions === 'solo' ? '1' : '',
    rooms: '1',
    childAges: []
  })
  useEffect(() => setToday(browserDate()), [])
  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }))
  const link = datedStayLink(destination, form, today, env)
  const defaultLink = datedStayLink(destination, form, today)
  const datedLink = link || defaultLink
  function childrenChanged(event) {
    const total = Number(event.target.value)
    setForm((previous) => ({
      ...previous,
      childAges: Array.from({ length: total }, (_, index) => previous.childAges[index] ?? '')
    }))
  }
  function ageChanged(index, value) {
    setForm((previous) => ({
      ...previous,
      childAges: previous.childAges.map((age, position) => (position === index ? value : age))
    }))
  }
  return (
    <details className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <summary className="cursor-pointer font-semibold">{t('Check stay availability')}</summary>
      <p className="mt-2 text-sm text-slate-700">
        {t(
          'Choose dates and guests to check rooms on Booking.com. Prices and availability are shown there.'
        )}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {[
          ['checkIn', 'Check-in', 'date', today],
          ['checkOut', 'Check-out', 'date', form.checkIn || today],
          ['adults', 'Adults', 'number', 1],
          ['rooms', 'Rooms', 'number', 1]
        ].map(([field, label, type, min]) => (
          <label key={field} className="field-label min-w-0">
            {t(label)}
            <input
              className="input-fariela min-w-0"
              type={type}
              min={min}
              max={type === 'number' ? 30 : undefined}
              value={form[field]}
              onChange={(event) => set(field, event.target.value)}
            />
          </label>
        ))}
        <label className="field-label min-w-0">
          {t('Children')}
          <select
            className="input-fariela"
            value={form.childAges.length}
            onChange={childrenChanged}
          >
            {Array.from({ length: 11 }, (_, count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
        {form.childAges.map((age, index) => (
          <label key={index} className="field-label min-w-0">
            {t('Age of child {n} at check-in', { n: index + 1 })}
            <input
              type="number"
              min={0}
              max={17}
              className="input-fariela"
              value={age}
              onChange={(event) => ageChanged(index, event.target.value)}
            />
          </label>
        ))}
      </div>
      {datedLink ? (
        <a
          className="btn-primary inline-block mt-4"
          href={datedLink.url}
          target="_blank"
          rel={datedLink.affiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
          onClick={() => onProviderClick(datedLink)}
        >
          {t('Check rooms on Booking.com ↗')}
          {datedLink.affiliate && <small className="block">{t('Affiliate link')}</small>}
        </a>
      ) : (
        <p className="text-sm mt-4 text-slate-600">
          {t('Enter future stay dates, adults, rooms and any child ages to open the search.')}
        </p>
      )}
    </details>
  )
}
