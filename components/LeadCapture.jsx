'use client'
import { Copy } from '@/components/layout/LanguageProvider'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { trackEvent } from '@/lib/events'
export default function LeadCapture({ placement = 'homepage' }) {
  const [cap, setCap] = useState(null),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(''),
    [success, setSuccess] = useState(false)
  useEffect(() => {
    fetch('/api/capabilities')
      .then((r) => r.json())
      .then(setCap)
      .catch(() => {})
  }, [])
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setStatus('')
    const data = new FormData(e.currentTarget)
    try {
      const r = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          website: data.get('website'),
          consent: data.get('consent') === 'on',
          emailRequested: data.get('emailRequested') === 'on',
          source: 'free_kit'
        })
      })
      const b = await r.json()
      if (!r.ok) throw new Error(b.error)
      setSuccess(true)
      trackEvent('lead_captured', { placement })
      setStatus(
        b.emailSent
          ? 'Request saved. Your kit email was accepted for delivery.'
          : 'Request saved. Open the kit below; no email delivery is confirmed.'
      )
    } catch (err) {
      trackEvent('lead_capture_failed', { placement })
      setStatus(err.message || 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section id="free-kit" className="kit-capture">
      <div>
        <p className="eyebrow"><Copy>Before you go</Copy></p>
        <h2><Copy>Free travel kit</Copy></h2>
        <p>
          <Copy>General checklists for packing, arrival, documents, budget prep and emergency preparation.
          Use the planner for an itinerary based on your choices.</Copy>
        </p>
        <Link
          href="/free-kit"
          className="btn-secondary inline-block mt-5"
          onClick={() => trackEvent('free_kit_requested', { placement })}
        >
          <Copy>Open the free kit</Copy>
        </Link>
      </div>
      {cap?.leads && (
        <form onSubmit={submit} className="space-y-3">
          <h3><Copy>Request your kit</Copy></h3>
          <label className="field-label">
            <Copy>Name</Copy>
            <input
              name="name"
              className="input-fariela"
              maxLength={80}
              required
              autoComplete="given-name"
              disabled={busy || success}
            />
          </label>
          <label className="field-label">
            <Copy>Email</Copy>
            <input
              name="email"
              type="email"
              className="input-fariela"
              maxLength={254}
              required
              autoComplete="email"
              disabled={busy || success}
            />
          </label>
          <label className="honeypot" aria-hidden="true">
            <Copy>Website</Copy>
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
          <label className="checkbox-label">
            <input name="consent" type="checkbox" required disabled={busy || success} /> <Copy>Save my
            name and email for this request. See the</Copy> <Link href="/privacy"><Copy>Privacy Policy</Copy></Link>.
          </label>
          {cap.email && (
            <label className="checkbox-label">
              <input name="emailRequested" type="checkbox" disabled={busy || success} /> <Copy>Send a
              one-time email with the kit link.</Copy>
            </label>
          )}
          <p className="text-xs text-gray-600"><Copy>This does not subscribe you to marketing.</Copy></p>
          <button className="btn-primary" disabled={busy || success}>
            <Copy>{busy ? 'Saving…' : success ? 'Request saved' : 'Request kit'}</Copy>
          </button>
          <p role="status" className="text-sm">
            <Copy>{status}</Copy>
          </p>
        </form>
      )}
    </section>
  )
}
