'use client'
import Link from 'next/link'
import { useLanguage } from '@/components/layout/LanguageProvider'
import { useEffect, useState } from 'react'
import TripResult from './TripResult'
export default function SavedTrip({ token }) {
  const { t, locale } = useLanguage()
  const [trip, setTrip] = useState(null),
    [error, setError] = useState(''),
    [cap, setCap] = useState({})
  useEffect(() => {
    let active = true
    fetch(`/api/trips/${token}`)
      .then(async (r) => {
        const b = await r.json()
        if (!r.ok) throw new Error(b.error)
        if (active) setTrip(b)
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    fetch('/api/capabilities')
      .then((r) => r.json())
      .then(setCap)
      .catch(() => {})
    return () => {
      active = false
    }
  }, [token])
  if (error)
    return (
      <>
        <h1>{t('Trip unavailable')}</h1>
        <p role="alert">{t(error)}</p>
        <Link href="/plan" className="btn-primary inline-block mt-6">
          {t('Plan a new trip')}
        </Link>
      </>
    )
  if (!trip) return <p role="status">{t('Loading your saved trip…')}</p>
  return (
    <>
      <h1>{t('Your {place} trip', { place: t(trip.preferences.destination) })}</h1>
      <p className="text-sm mb-5">
        {t('Available until {date}.', { date: new Date(trip.expires_at).toLocaleDateString(locale === 'en' ? 'en-GB' : locale) })}
      </p>
      <TripResult
        plan={trip.plan}
        input={trip.preferences}
        mode={trip.mode}
        capabilities={cap}
        existingToken={token}
        existingId={trip.id}
      />
    </>
  )
}
