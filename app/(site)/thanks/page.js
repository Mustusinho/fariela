import { Copy } from '@/components/layout/LanguageProvider'
import Link from 'next/link'
export const metadata = { title: 'Free planning kit', robots: { index: false, follow: true } }
export default function Thanks() {
  return (
    <main id="main-content" className="page-shell narrow">
      <p className="eyebrow"><Copy>Preparation made simple</Copy></p>
      <h1><Copy>Your general planning kit is here.</Copy></h1>
      <p className="page-intro">
        <Copy>Open the free checklists. This page does not confirm an email subscription or a saved
        request.</Copy>
      </p>
      <Link href="/free-kit" className="btn-secondary inline-block">
        <Copy>Open Free Kit</Copy>
      </Link>
      <Link href="/plan" className="btn-primary inline-block ml-3">
        <Copy>Plan My Trip</Copy>
      </Link>
    </main>
  )
}
