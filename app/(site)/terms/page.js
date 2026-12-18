import { Copy } from '@/components/layout/LanguageProvider'
import TrustPage from '@/components/layout/TrustPage'
import { pageMetadata } from '@/lib/metadata'
export const metadata = pageMetadata(
  'Terms of Use',
  'Terms for AI planning and external booking searches.',
  '/terms'
)
export default function Terms() {
  return (
    <TrustPage title="Terms of Use">
      <h2><Copy>Planning assistance</Copy></h2>
      <p>
        <Copy>Fariela provides AI suggestions, curated notes and general planning checklists. Information
        may be incomplete, inaccurate or out of date. An itinerary is a starting point to review,
        not a booking or a guarantee.</Copy>
      </p>
      <h2><Copy>Verify before traveling</Copy></h2>
      <p>
        <Copy>Check entry and visa requirements with official immigration sources for your passport. Check
        current advisories, weather, health rules, transport schedules and local conditions with
        official sources. Our guidance does not provide an objective safety rating.</Copy>
      </p>
      <h2><Copy>External providers</Copy></h2>
      <p>
        <Copy>Booking searches open third-party websites. Providers control prices, availability, payment,
        cancellation and insurance terms. Review their terms and coverage before buying. Some
        configured links may earn Fariela a commission and are labelled accordingly.</Copy>
      </p>
      <h2><Copy>Your choices and saved links</Copy></h2>
      <p>
        <Copy>You remain responsible for evaluating recommendations against your needs. Do not submit
        sensitive identity or payment information. Anyone with a saved-trip link can view that plan
        until it expires; share it with care.</Copy>
      </p>
      <h2><Copy>Reasonable use</Copy></h2>
      <p>
        <Copy>Do not automate excessive requests or submit harmful or unlawful content. We limit requests
        to protect availability and may disable integrations when they are unavailable. Use the
        Contact page for available support methods.</Copy>
      </p>
    </TrustPage>
  )
}
