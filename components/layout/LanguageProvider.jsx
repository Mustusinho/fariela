'use client'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { normalizeLanguage } from '@/lib/language.mjs'
import { translate } from '@/lib/translate.mjs'
import {
  hasLocalizedVersions,
  publicLanguagePath,
  unprefixedPath
} from '@/lib/public-language-path.mjs'
import { localizedCountry } from '@/lib/language.mjs'

const LanguageContext = createContext({ locale: 'en', changeLanguage: () => {}, t: (key) => key })

export function LanguageProvider({ children, initialLanguage = null }) {
  const [locale, setLocale] = useState(initialLanguage || 'en')
  useEffect(() => {
    try {
      if (initialLanguage) {
        localStorage.setItem('fariela-language', initialLanguage)
      } else if (!hasLocalizedVersions(window.location.pathname)) {
        setLocale(normalizeLanguage(localStorage.getItem('fariela-language')))
      }
    } catch {}
  }, [initialLanguage])
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  const value = useMemo(
    () => ({
      locale,
      changeLanguage(value) {
        const language = normalizeLanguage(value)
        try {
          localStorage.setItem('fariela-language', language)
        } catch {}
        const { pathname, search, hash } = window.location
        const base = unprefixedPath(pathname)
        if (hasLocalizedVersions(base)) {
          const next = publicLanguagePath(base, language)
          if (next !== pathname) {
            window.location.assign(next + search + hash)
            return
          }
        }
        setLocale(language)
      },
      t: (key, params) => translate(locale, key, params)
    }),
    [locale]
  )
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
export function useLanguage() {
  return useContext(LanguageContext)
}
export function Copy({ children }) {
  return useLanguage().t(children)
}
export function LocalizedContent({ en, es, ka }) {
  const { locale } = useLanguage()
  return { en, es, ka }[locale] ?? en
}

export function Country({ name }) {
  const { locale } = useLanguage()
  return localizedCountry(name, locale)
}
export function LanguageSelect() {
  const { locale, changeLanguage, t } = useLanguage()
  return (
    <select
      value={locale}
      onChange={(event) => changeLanguage(event.target.value)}
      aria-label={t('Language')}
      className="language-select"
    >
      <option value="en" lang="en">
        English
      </option>
      <option value="es" lang="es">
        Español
      </option>
      <option value="ka" lang="ka">
        ქართული
      </option>
    </select>
  )
}

export function DestinationInput() {
  const { t } = useLanguage()
  return (
    <input
      id="home-destination"
      name="destination"
      maxLength={120}
      placeholder={t('Where to?')}
      required
      pattern={'.*\\S.*'}
    />
  )
}
