'use client'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { normalizeLanguage } from '@/lib/language.mjs'
import strings from '@/lib/strings.mjs'

const LanguageContext = createContext({ locale: 'en', changeLanguage: () => {}, t: (key) => key })

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState('en')
  useEffect(() => {
    try { setLocale(normalizeLanguage(localStorage.getItem('fariela-language'))) } catch {}
  }, [])
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  const value = useMemo(() => ({
    locale,
    changeLanguage(value) {
      const language = normalizeLanguage(value)
      try { localStorage.setItem('fariela-language', language) } catch {}
      setLocale(language)
    },
    t(key, params = {}) {
      if (typeof key !== 'string') return key
      const translated = strings[key]?.[locale === 'es' ? 0 : locale === 'ka' ? 1 : -1] || key
      return translated.replace(/\{([a-z]+)\}/g, (match, name) => params[name] ?? match)
    }
  }), [locale])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
export function useLanguage() { return useContext(LanguageContext) }
export function Copy({ children }) { return useLanguage().t(children) }
export function LanguageSelect() {
  const { locale, changeLanguage, t } = useLanguage()
  return <select value={locale} onChange={(event) => changeLanguage(event.target.value)} aria-label={t('Language')} className="language-select">
    <option value="en" lang="en">English</option>
    <option value="es" lang="es">Español</option>
    <option value="ka" lang="ka">ქართული</option>
  </select>
}

export function DestinationInput() {
  const { t } = useLanguage()
  return <input id="home-destination" name="destination" maxLength={120} placeholder={t('Where to?')} required pattern={'.*\\S.*'} />
}
