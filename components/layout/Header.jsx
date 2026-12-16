'use client'
import Brand from './Brand'
import Link from 'next/link'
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
  const [open, setOpen] = useState(false),
    path = usePathname(),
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
    <header className={path === '/' ? 'site-header home-header' : 'site-header'}>
      <div className="site-nav">
        <Brand />
        <nav aria-label="Main navigation" className="desktop-nav">
          {links.slice(0, path === '/' ? 2 : 4).map(([label, href]) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        {path !== '/' && (
          <Link
            href="/plan"
            className="btn-primary nav-cta"
            aria-current={path === '/plan' ? 'page' : undefined}
          >
            Plan a trip
          </Link>
        )}
        <button
          ref={button}
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      {open && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="mobile-nav">
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
