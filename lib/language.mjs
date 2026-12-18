import { georgianRegions } from './georgian-regions.mjs'

export const languages = { en: 'English', es: 'Spanish', ka: 'Georgian' }
export function normalizeLanguage(value) {
  return typeof value === 'string' && Object.hasOwn(languages, value) ? value : 'en'
}

const countryCodes = new Map([['usa', 'US'], ['uk', 'GB']])
const countryNames = new Map()

export function localizedCountry(country, locale) {
  if (!country || locale === 'en') return country
  if (countryCodes.size === 2) {
    const english = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' })
    for (const first of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      for (const last of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
        const code = first + last
        const name = english.of(code)
        if (name) countryCodes.set(name.toLowerCase(), code)
      }
    }
  }
  const code = countryCodes.get(country.trim().toLowerCase())
  if (!code) return country
  if (locale === 'ka') return georgianRegions[code] || country
  if (!countryNames.has(locale)) {
    countryNames.set(locale, new Intl.DisplayNames(locale, { type: 'region', fallback: 'none' }))
  }
  return countryNames.get(locale).of(code) || country
}
