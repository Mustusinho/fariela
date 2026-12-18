'use client'
import { useLanguage, LanguageSelect } from './LanguageProvider'
import Brand from './Brand'
import Link from '@/components/layout/SiteLink'
import { unprefixedPath } from '@/lib/public-language-path.mjs'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
const links = [
  ['Explore', '/globe'],
  ['Travel kit', '/free-kit'],
  ['Destinations', '/destinations'],
  ['Travel Guides', '/blog'],
  ['Plan a trip', '/plan'],
  ['About', '/about'],
  ['Contact', '/contact']
]
export default function Header() {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false),
    path = unprefixedPath(usePathname()),
    button = useRef(null)
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    const onKey = (e) => {
      if (open && e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <header
      className={`site-header${path === '/' ? ' home-header' : path === '/globe' ? ' explore-header' : ''}`}
    >
      <div className="site-nav">
        <Brand />
        <nav aria-label={t('Main navigation')} className="desktop-nav">
          {links.slice(0, path === '/' ? 2 : 4).map(([label, href]) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              {t(label)}
            </Link>
          ))}
        </nav>
        {path !== '/' && (
          <Link
            href="/plan"
            className="btn-primary nav-cta"
            aria-current={path === '/plan' ? 'page' : undefined}
          >
            {t('Plan a trip')}
          </Link>
        )}
        <LanguageSelect />
        <button
          ref={button}
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open)}
        >
          {t(open ? 'Close' : 'Menu')}
        </button>
      </div>
      {open && (
        <nav id="mobile-navigation" aria-label={t('Mobile navigation')} className="mobile-nav">
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              {t(label)}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
