import Link from '@/components/layout/SiteLink'
import { Copy } from '@/components/layout/LanguageProvider'
export default function NotFound() {
  return (
    <main id="main-content" className="page-shell narrow text-center">
      <p className="eyebrow"><Copy>A small detour</Copy></p>
      <h1><Copy>We couldn’t find that page</Copy></h1>
      <p className="page-intro"><Copy>Your next trip can still start here.</Copy></p>
      <Link href="/plan" className="btn-primary inline-block">
        <Copy>Plan My Trip</Copy>
      </Link>
      <Link href="/destinations" className="block mt-6">
        <Copy>Explore destinations</Copy>
      </Link>
    </main>
  )
}
