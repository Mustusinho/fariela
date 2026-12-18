'use client'

import Link from 'next/link'
import { useLanguage } from './LanguageProvider'
import { publicLanguagePath } from '@/lib/public-language-path.mjs'

export default function SiteLink({ href, ...props }) {
  const { locale, t } = useLanguage()
  return (
    <Link {...props} href={publicLanguagePath(href, locale)} aria-label={t(props['aria-label'])} />
  )
}
