import { readConfig } from '@/lib/config.mjs'
import { alternatePages, languageAlternates } from '@/lib/marketing-pages'

export default function sitemap() {
  const config = readConfig()
  if (!config.indexable || !config.appUrl) return []
  const otherPages = [
    '/about',
    '/contact',
    '/globe',
    '/privacy',
    '/terms',
    '/affiliate-disclosure',
    '/cookies',
    '/accessibility'
  ]
  return [
    ...alternatePages.flatMap((path) => {
      const languages = languageAlternates(path, config.appUrl)
      return [languages.en, languages.es, languages.ka].map((url) => ({
        url,
        alternates: { languages }
      }))
    }),
    ...otherPages.map((path) => ({ url: new URL(path, config.appUrl).href }))
  ]
}
