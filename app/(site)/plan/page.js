import Planner from '@/components/planner/Planner'
import { pageMetadata } from '@/lib/metadata'
export const metadata = {
  ...pageMetadata(
    'Plan My Trip',
    'Create an itinerary around your dates, interests and practical safety preferences.',
    '/plan'
  ),
  robots: { index: false, follow: true }
}
export default async function Plan({ searchParams }) {
  searchParams = await searchParams
  const destination =
    typeof searchParams.destination === 'string' ? searchParams.destination.slice(0, 120) : ''
  const country = typeof searchParams.country === 'string' ? searchParams.country.slice(0, 80) : ''
  return (
    <main id="main-content" className="page-shell">
      <Planner
        key={JSON.stringify([destination, country])}
        initialDestination={destination}
        initialCountry={country}
      />
    </main>
  )
}
