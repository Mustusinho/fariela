'use client'
import { Copy } from '@/components/layout/LanguageProvider'
export default function ErrorPage({ reset }) {
  return (
    <main id="main-content" className="page-shell narrow">
      <h1><Copy>Let’s try that again</Copy></h1>
      <p className="page-intro">
        <Copy>This page couldn’t load. Your browser draft may still be available.</Copy>
      </p>
      <button className="btn-primary" onClick={reset}>
        <Copy>Try again</Copy>
      </button>
    </main>
  )
}
