import Image from 'next/image'
import { Search, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { destinations } from '@/lib/destinations'
import DestinationCard from '@/components/DestinationCard'
import LeadCapture from '@/components/LeadCapture'
import HomeGlobe from '@/components/HomeGlobe'
import { pageMetadata } from '@/lib/metadata'
export const metadata = pageMetadata(
  'Pick a place. Make it a trip',
  'Choose a destination, build a trip around your own pace, and prepare for your arrival.',
  '/'
)
export default function Home() {
  return (
    <main id="main-content">
      <section className="home-hero">
        <div className="hero-copy">
          <h1>
            Pick a place.
            <br />
            Make it a trip.
          </h1>
          <p>Explore the globe and build a trip around the places you love.</p>
          <form action="/plan" method="get" className="destination-start">
            <Search aria-hidden="true" />
            <label htmlFor="home-destination" className="sr-only">
              Where would you like to go?
            </label>
            <input
              id="home-destination"
              name="destination"
              maxLength={120}
              placeholder="Where to?"
              required
              pattern=".*\S.*"
            />
            <button type="submit" className="btn-primary">
              Plan my trip
            </button>
          </form>
        </div>
        <HomeGlobe />
      </section>
      <section className="home-promos" aria-label="Start exploring">
        <Link className="home-promo discover" href="/destinations">
          <Image src="/lisbon-tram.jpg" alt="" fill sizes="(max-width: 700px) 100vw, 50vw" />
          <h2>
            Discover
            <br />
            new places
          </h2>
          <p>Find destinations that fit your travel style.</p>
          <ArrowUpRight aria-hidden="true" />
        </Link>
        <Link className="home-promo start" href="/plan">
          <Image src="/aegean.jpg" alt="" fill sizes="(max-width: 700px) 100vw, 50vw" />
          <h2>
            Turn ideas
            <br />
            into a trip
          </h2>
          <p>Bring your travel plans together in one place.</p>
          <span>Get started</span>
        </Link>
      </section>
      <section className="home-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">From idea to itinerary</p>
            <h2>Plan at your own pace.</h2>
          </div>
          <p>
            Choose your dates, companions, pace and interests. Keep the practical details beside the
            inspiring ones.
          </p>
        </div>
        <div className="how-grid">
          {[
            [
              '01',
              'Choose your place',
              'Type any destination or discover one on the globe. Then add dates, pace and what matters to you.'
            ],
            [
              '02',
              'Make the days yours',
              'Get a day-by-day itinerary with AI, or a personal preparation checklist when AI is off.'
            ],
            [
              '03',
              'Take your plan along',
              'Print or save your plan as a PDF. Check current details and provider options before booking.'
            ]
          ].map(([n, title, copy]) => (
            <article key={n}>
              <span>{n}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="home-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A few places to begin</p>
            <h2>Where next?</h2>
          </div>
          <Link href="/destinations" className="underline text-sm">
            All destinations →
          </Link>
        </div>
        <div className="destination-grid">
          {destinations.slice(0, 3).map((d) => (
            <DestinationCard key={d.slug} destination={d} />
          ))}
        </div>
      </section>
      <section className="home-section">
        <div className="methodology">
          <div>
            <p className="eyebrow">Confidence comes from preparation</p>
            <h2>
              Helpful guidance.
              <br />
              Honest boundaries.
            </h2>
            <Link href="/about" className="underline inline-block mt-5">
              How Fariela works →
            </Link>
          </div>
          <div>
            {[
              [
                'AI, with context',
                'Suggestions reflect your choices. They can be incomplete and are not verified local intelligence.'
              ],
              [
                'Safety, without a score',
                'Arrival arrangements, transport choices and practical checklists help you prepare. We don’t rate your safety.'
              ],
              [
                'Check what changes',
                'Visa rules, advisories, prices and availability need current official checks.'
              ],
              [
                'Clear commercial links',
                'Provider searches and configured affiliate links are labelled. A click is never described as a booking.'
              ]
            ].map(([title, copy]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="home-section">
        <LeadCapture />
      </section>
      <section className="home-section">
        <div className="guide-promo">
          <div>
            <p className="eyebrow">Travel guides</p>
            <h2>Small details. Better prepared trips.</h2>
            <p>Practical reading on arrival planning, packing and budgets.</p>
          </div>
          <Link href="/blog" className="btn-secondary">
            Read the guides
          </Link>
        </div>
      </section>
      <section className="home-final">
        <p className="eyebrow">Ready to go?</p>
        <h2>Pick a place. Make it a trip.</h2>
        <Link href="/plan" className="btn-primary inline-block mt-6">
          Plan My Trip
        </Link>
      </section>
    </main>
  )
}
