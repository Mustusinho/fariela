'use client'
import { Copy, useLanguage } from '@/components/layout/LanguageProvider'
import { useState } from 'react'
import Image from 'next/image'
import Link from '@/components/layout/SiteLink'
export default function BlogIndex({ posts }) {
  const { t, locale } = useLanguage()
  const [query, setQuery] = useState(''),
    [category, setCategory] = useState('All')
  const filtered = posts.filter(
    (p) =>
      (category === 'All' || p.category === category) &&
      `${t(p.title)} ${t(p.excerpt)}`.toLowerCase().includes(query.toLowerCase())
  )
  return (
    <>
      <div className="flex flex-wrap gap-4 mb-8 items-end">
        <label className="field-label flex-1 min-w-[200px]">
          <Copy>Search guides</Copy>
          <input
            type="search"
            maxLength={120}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input-fariela"
          />
        </label>
        <label className="field-label">
          <Copy>Category</Copy>
          <select
            className="input-fariela"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {['All', 'Safety', 'Packing', 'Budget'].map((c) => (
              <option key={c} value={c}>{t(c)}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="destination-grid">
        {filtered.map((p) => (
          <article key={p.slug} className="destination-card">
            <Link href={`/blog/${p.slug}`}>
              <div className="destination-image">
                <Image
                  src={p.image}
                  alt=""
                  fill
                  sizes="(max-width:600px) 90vw, (max-width:900px) 45vw, 360px"
                  className="object-cover"
                />
              </div>
              <div className="destination-copy">
                <p className="eyebrow">{t(p.category)}</p>
                <h2 className="text-2xl my-3">{t(p.title)}</h2>
                <p>{t(p.excerpt)}</p>
                <p className="text-xs mt-5 text-gray-600">
                  <Copy>Fariela · Updated</Copy>{' '}
                  <time dateTime={p.updatedAt}>
                    {new Date(p.updatedAt).toLocaleDateString(locale === 'en' ? 'en-GB' : locale, { timeZone: 'UTC' })}
                  </time>
                </p>
              </div>
            </Link>
          </article>
        ))}
      </div>
      {!filtered.length && <p role="status"><Copy>No guides match. Try another search.</Copy></p>}
    </>
  )
}
