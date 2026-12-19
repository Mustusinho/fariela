export const routeLanguages = ['en', 'es', 'ka']

export function unprefixedPath(path) {
  return path.replace(/^\/(es|ka)(?=\/|$)/, '') || '/'
}

export function hasLocalizedVersions(path) {
  return path === '/' || /^\/(destinations|blog)(\/[a-z0-9-]+)?$/.test(path) || path === '/free-kit'
}

export function publicLanguagePath(href, locale) {
  if (typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) return href
  const [path] = href.split(/(?=[?#])/s, 2)
  const base = unprefixedPath(path)
  if (base !== path || !hasLocalizedVersions(path)) return href
  return (
    (locale === 'es' || locale === 'ka' ? '/' + locale + (path === '/' ? '' : path) : path) +
    href.slice(path.length)
  )
}
