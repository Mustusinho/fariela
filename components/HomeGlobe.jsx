'use client'

import { useLanguage } from '@/components/layout/LanguageProvider'
import Link from 'next/link'
import { useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Maximize2 } from 'lucide-react'
import Globe3D, { ZoomControls } from '@/components/Globe3D'
import { featuredDestinations } from '@/lib/db/data'

const heroCity = 'barcelona'
const heroPlaces = featuredDestinations.filter((place) => place.slug === heroCity)

function cityLabel(place, description) {
  const marker = document.createElement('a')
  marker.href = '/globe?focus=' + place.slug
  marker.className = 'city-pin'
  const label = document.createElement('span')
  label.textContent = description
  marker.append(label)
  return marker
}

export default function HomeGlobe() {
  const { t } = useLanguage()
  const router = useRouter()
  const globe = useRef(null)
  return (
    <div className="home-globe-stage" aria-label={t('Interactive Earth')} role="group">
      <svg
        className="hero-wave"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 0H82C-10 45 100 55 0 100Z" fill="var(--hero-paper)" />
      </svg>
      <Globe3D
        ref={globe}
        className="home-globe-canvas"
        initialFill={0.88}
        htmlElementsData={heroPlaces}
        htmlElement={(place) => cityLabel(place, t('Barcelona, Spain'))}
        htmlTransitionDuration={0}
        onGlobeClick={({ lat, lng }) =>
          router.push('/globe?lat=' + lat.toFixed(4) + '&lng=' + lng.toFixed(4))
        }
        fallback={
          <Link className="fallback-city" href={'/globe?focus=' + heroCity}>
            {t('Explore Barcelona, Spain →')}
          </Link>
        }
      />
      <div className="earth-tools">
        <Link aria-label={t('Explore the full globe')} href="/globe">
          <Maximize2 size={18} />
        </Link>
        <ZoomControls globe={globe} />
      </div>
    </div>
  )
}
