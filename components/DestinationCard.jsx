'use client'
import { useLanguage, Country } from '@/components/layout/LanguageProvider'
import Image from 'next/image'
import Link from '@/components/layout/SiteLink'
export default function DestinationCard({ destination: d, priority = false }) {
  const { t } = useLanguage()
  const name = t(d.name)
  return (
    <article className="destination-card">
      <Link href={`/destinations/${d.slug}`} aria-label={t('Preview {place}', { place: name })}>
        <div className="destination-image">
          <Image
            src={d.image}
            alt=""
            fill
            sizes="(max-width:600px) 90vw, (max-width:900px) 45vw, 360px"
            priority={priority}
            className="object-cover"
          />
        </div>
      </Link>
      <div className="destination-copy">
        <p className="eyebrow"><Country name={d.country} /></p>
        <h3>{name}</h3>
        <p>{t(d.description)}</p>
        <div className="flex items-center justify-between gap-3 mt-5">
          <Link href={`/destinations/${d.slug}`} className="text-sm underline">
            {t('Preview')}
          </Link>
          <Link
            href={`/plan?destination=${encodeURIComponent(d.name)}`}
            className="btn-secondary text-sm py-2 px-4"
          >
            {t('Plan this trip')}
          </Link>
        </div>
      </div>
    </article>
  )
}
