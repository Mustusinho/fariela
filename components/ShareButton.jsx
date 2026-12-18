'use client'
import { Copy, useLanguage } from '@/components/layout/LanguageProvider'
import { useState } from 'react'
export default function ShareButton({ title }) {
  const { t } = useLanguage()
  const [status, setStatus] = useState('')
  async function share() {
    try {
      const url = window.location.href
      if (navigator.share) await navigator.share({ title: t(title), url })
      else {
        await navigator.clipboard.writeText(url)
        setStatus('Link copied.')
      }
    } catch (e) {
      if (e.name !== 'AbortError')
        setStatus('Sharing is unavailable in this browser. Copy the address from your address bar.')
    }
  }
  return (
    <div className="mt-8">
      <button onClick={share} className="btn-secondary">
        <Copy>Share this guide</Copy>
      </button>
      <p role="status" className="text-sm mt-2">
        <Copy>{status}</Copy>
      </p>
    </div>
  )
}
