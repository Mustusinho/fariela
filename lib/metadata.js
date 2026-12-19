import { readConfig } from './config.mjs'
import { translate } from './translate.mjs'
import { languageAlternates, alternatePages } from './marketing-pages'
import { publicLanguagePath } from './public-language-path.mjs'
import { destinations } from './destinations'
import { blogPosts } from './db/data'

export function pageMetadata(title, description, path, language = 'en') {
  const base = readConfig().appUrl
  const canonical = base ? new URL(publicLanguagePath(path, language), base).href : null
  return {
    title,
    description,
    ...(canonical
      ? {
          alternates: {
            canonical,
            ...(alternatePages.includes(path) && { languages: languageAlternates(path, base) })
          },
          openGraph: {
            title,
            description,
            url: canonical,
            images: [
              { url: new URL('/opengraph-image', base).toString(), width: 1200, height: 630 }
            ]
          },
          twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [new URL('/opengraph-image', base).toString()]
          }
        }
      : {})
  }
}

const marketingCopy = {
  '/': [
    'Explore destinations and plan your trip',
    'Choose a destination, build a trip around your own pace, and prepare for your arrival.'
  ],
  '/destinations': [
    'Explore destinations',
    'Curated starting points for thoughtful travel planning.'
  ],
  '/blog': ['Travel guides', 'Practical reading on arrival planning, packing and travel budgets.'],
  '/free-kit': [
    'Free travel kit',
    'General packing, arrival, budget, documents and emergency-preparation checklists.'
  ]
}

export function editorialMetadata(path, language = 'en') {
  const t = (key, params) => translate(language, key, params)
  const copy = marketingCopy[path]
  if (copy) return pageMetadata(t(copy[0]), t(copy[1]), path, language)
  const [, section, slug] = path.split('/')
  if (section === 'destinations') {
    const destination = destinations.find((item) => item.slug === slug)
    if (destination) {
      return pageMetadata(
        t('{place} travel guide and trip planning', { place: t(destination.name) }),
        t(destination.lead),
        path,
        language
      )
    }
  }
  if (section === 'blog') {
    const post = blogPosts.find((item) => item.slug === slug)
    if (post) return pageMetadata(t(post.title), t(post.excerpt), path, language)
  }
  return { robots: { index: false, follow: false } }
}
