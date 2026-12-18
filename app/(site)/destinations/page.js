import { Copy } from '@/components/layout/LanguageProvider'
import { destinations } from '@/lib/destinations'
import DestinationCard from '@/components/DestinationCard'
import { editorialMetadata } from '@/lib/metadata'
export const metadata = editorialMetadata('/destinations')
export default function Destinations() {
  return (
    <main id="main-content" className="page-shell">
      <p className="eyebrow"><Copy>Find your starting point</Copy></p>
      <h1><Copy>Where will your next chapter begin?</Copy></h1>
      <p className="page-intro">
        <Copy>Six curated destination introductions. Explore the practical questions worth asking, then
        build a trip around your choices.</Copy>
      </p>
      <div className="destination-grid">
        {destinations.map((d) => (
          <DestinationCard key={d.slug} destination={d} />
        ))}
      </div>
    </main>
  )
}
