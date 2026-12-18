import { Copy } from '@/components/layout/LanguageProvider'
import Link from 'next/link'
import TrustPage from '@/components/layout/TrustPage'
import { pageMetadata } from '@/lib/metadata'
export const metadata = pageMetadata(
  'About Fariela',
  'Plan a trip on your own or with friends.',
  '/about'
)
export default function About() {
  return (
    <TrustPage
      title="A more thoughtful way to plan"
      intro="Fariela helps you plan your days, arrival and first steps in a new place, solo or with friends."
    >
      <h2><Copy>From inspiration to preparation</Copy></h2>
      <p>
        <Copy>Choose your destination, dates, pace and priorities. Build an itinerary alongside arrival
        arrangements, accommodation considerations, packing and budget preparation. The globe and
        guides help you explore; the planner brings your choices together.</Copy>
      </p>
      <h2><Copy>How AI fits in</Copy></h2>
      <p>
        <Copy>When configured, AI suggests an itinerary using your preferences. It can make mistakes and
        does not check live availability or current travel rules. If AI is unavailable, you receive
        a clearly labelled planning checklist. Neither is a safety rating.</Copy>
      </p>
      <h2><Copy>Recommendations with context</Copy></h2>
      <p>
        <Copy>Curated destination notes provide starting points for research. Consider recent traveler
        reviews, official tourism resources and your individual needs before making decisions. No
        area or activity is guaranteed safe.</Copy>
      </p>
      <h2><Copy>Commercial transparency</Copy></h2>
      <p>
        <Copy>Booking searches open on external providers. Affiliate links appear only when configured and
        are labelled. Providers control prices, availability and booking terms.</Copy>
      </p>
      <Link href="/plan" className="btn-primary inline-block">
        <Copy>Plan My Trip</Copy>
      </Link>
    </TrustPage>
  )
}
