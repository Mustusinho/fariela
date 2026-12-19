import strings from './strings.mjs'
import siteCopy from './site-copy.mjs'

export function translate(locale, key, params = {}) {
  if (typeof key !== 'string') return key
  const options = Object.hasOwn(strings, key) ? strings[key] : siteCopy[key]
  const translated = options?.[locale === 'es' ? 0 : locale === 'ka' ? 1 : -1] || key
  return translated.replace(/\{([a-z]+)\}/g, (match, name) => params[name] ?? match)
}
