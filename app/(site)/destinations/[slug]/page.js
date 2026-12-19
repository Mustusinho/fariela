import { translate } from '@/lib/translate.mjs'
import { Copy, Country } from '@/components/layout/LanguageProvider'
import { notFound } from 'next/navigation'
import Link from '@/components/layout/SiteLink'
import Image from 'next/image'
import { destinations } from '@/lib/destinations'
import { editorialMetadata } from '@/lib/metadata'
import BookingCTAs from '@/components/BookingCTAs'
export function generateStaticParams() {
  return destinations.map((d) => ({ slug: d.slug }))
}
export async function generateMetadata({ params }) {
  const { slug } = await params
  return editorialMetadata(`/destinations/${slug}`)
}
export default async function Destination({ params, language = 'en' }) {
  params = await params
  const d = destinations.find((d) => d.slug === params.slug)
  if (!d) notFound()
  return (
    <main id="main-content" className="page-shell">
      <nav className="text-sm mb-6" aria-label={translate(language, 'Breadcrumb')}>
        <Link href="/destinations" className="underline">
          <Copy>Destinations</Copy>
        </Link>{' '}
        / <Copy>{d.name}</Copy>
      </nav>
      <div className="destination-hero">
        <div>
          <p className="eyebrow">
            <Country name={d.country} /> <Copy>· Curated planning notes</Copy>
          </p>
          <h1>
            <Copy>{d.name}</Copy>
            <Copy>, at your pace.</Copy>
          </h1>
          <p className="page-intro">
            <Copy>{d.lead}</Copy>
          </p>
          <Link
            href={`/plan?destination=${encodeURIComponent(d.name)}`}
            className="btn-primary inline-block"
          >
            <Copy>Plan this trip</Copy>
          </Link>
          <Link href={`/globe?focus=${d.slug}`} className="block underline mt-5 text-sm">
            <Copy>Find</Copy> <Copy>{d.name}</Copy> <Copy>on the globe</Copy>
          </Link>
        </div>
        <div className="relative aspect-[4/3] rounded-3xl overflow-hidden">
          <Image
            src={d.image}
            alt=""
            fill
            sizes="(max-width:900px) 90vw, 540px"
            priority
            className="object-cover"
          />
        </div>
      </div>
      <div className="result-sections">
        <section className="result-section">
          <h2>
            <Copy>Areas to research</Copy>
          </h2>
          <ul>
            {d.areas.map((x) => (
              <li key={x}>
                <Copy>{x}</Copy>
              </li>
            ))}
          </ul>
          <p>
            <Copy>
              These are starting points, not safety ratings. Check recent reviews and your
              individual needs.
            </Copy>
          </p>
        </section>
        <section className="result-section">
          <h2>
            <Copy>Make time for</Copy>
          </h2>
          <ul>
            {d.experiences.map((x) => (
              <li key={x}>
                <Copy>{x}</Copy>
              </li>
            ))}
          </ul>
        </section>
        <section className="result-section">
          <h2>
            <Copy>Arrival preparation</Copy>
          </h2>
          <p>
            <Copy>{d.arrival}</Copy>
          </p>
        </section>
        <section className="result-section">
          <h2>
            <Copy>Planning considerations</Copy>
          </h2>
          <ul>
            {d.considerations.map((x) => (
              <li key={x}>
                <Copy>{x}</Copy>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="result-section mt-6">
        <h2>
          <Copy>Before you book</Copy>
        </h2>
        <p>
          <Copy>
            Choose dates after comparing seasonal conditions and your priorities. These notes do not
            contain live weather, visa advice, fares or availability. Check official entry
            requirements for your passport and current travel advisories.
          </Copy>
        </p>
        <a
          href={d.source}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-sm inline-block mt-4"
        >
          <Copy>Explore the official tourism resource ↗</Copy>
        </a>
        <p className="text-xs text-gray-600 mt-2">
          <Copy>
            Resource for further research; no current-information verification is implied.
          </Copy>
        </p>
      </section>
      <section className="result-section mt-6">
        <h2>
          <Copy>Explore booking options</Copy>
        </h2>
        <BookingCTAs destination={d} placement="destination" />
      </section>
    </main>
  )
}
