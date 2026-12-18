import { destinations } from './destinations'
import { blogPosts } from './db/data'
import { publicLanguagePath, routeLanguages } from './public-language-path.mjs'

export const alternatePages = [
  '/',
  '/destinations',
  '/blog',
  '/free-kit',
  ...destinations.map(({ slug }) => `/destinations/${slug}`),
  ...blogPosts.map(({ slug }) => `/blog/${slug}`)
]

export function languageAlternates(path, base) {
  const url = (locale) => new URL(publicLanguagePath(path, locale), base).href
  return Object.fromEntries([...routeLanguages, 'x-default'].map((locale) => [locale, url(locale)]))
}
