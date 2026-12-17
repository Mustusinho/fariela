export const languages = { en: 'English', es: 'Spanish', ka: 'Georgian' }
export function normalizeLanguage(value) {
  return typeof value === 'string' && Object.hasOwn(languages, value) ? value : 'en'
}
