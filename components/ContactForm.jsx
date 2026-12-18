'use client'
import Link from 'next/link'
import { Copy } from '@/components/layout/LanguageProvider'
import { useState } from 'react'
import { trackEvent } from '@/lib/events'
export default function ContactForm() {
  const [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false),
    [message, setMessage] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const data = new FormData(e.currentTarget)
    try {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(data))
      })
      const b = await r.json()
      if (!r.ok) throw new Error(b.error)
      setSent(true)
      trackEvent('contact_submitted', { placement: 'contact' })
      setMessage('Your message was accepted for email delivery.')
    } catch (err) {
      setMessage(err.message || 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4 mt-8">
      {[
        ['name', 'Name', 'text', 80],
        ['email', 'Email', 'email', 254],
        ['subject', 'Subject', 'text', 120]
      ].map(([name, label, type, max]) => (
        <label key={name} className="field-label">
          <Copy>{label}</Copy>
          <input
            name={name}
            type={type}
            maxLength={max}
            className="input-fariela"
            required
            disabled={busy || sent}
          />
        </label>
      ))}
      <label className="field-label">
        <Copy>Message</Copy>
        <textarea
          name="message"
          className="input-fariela"
          maxLength={4000}
          rows={6}
          required
          disabled={busy || sent}
        />
      </label>
      <label className="honeypot" aria-hidden="true">
        <Copy>Website</Copy>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="text-sm">
        <Copy>We use your details to respond to this message. See our</Copy>{' '}
        <Link href="/privacy" className="underline">
          <Copy>Privacy Policy</Copy>
        </Link>
        .
      </p>
      <button className="btn-primary" disabled={busy || sent}>
        <Copy>{busy ? 'Sending…' : sent ? 'Message accepted' : 'Send message'}</Copy>
      </button>
      <p role="status"><Copy>{message}</Copy></p>
    </form>
  )
}
