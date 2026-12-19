import { Copy } from '@/components/layout/LanguageProvider'
import Brand from './Brand'
import Link from '@/components/layout/SiteLink'
import { socialLinks } from '@/lib/config.mjs'
export default function Footer() {
  const socials = socialLinks()
  return (
    <footer className="trust-footer">
      <div className="footer-grid">
        <div>
          <Brand />
          <p><Copy>Pick a place. Make it a trip.</Copy></p>
          <p><Copy>Explore destinations, plan your days and take a checklist with you.</Copy></p>
        </div>
        <div>
          <h2><Copy>Plan</Copy></h2>
          {[
            ['Plan a trip', '/plan'],
            ['Explore destinations', '/destinations'],
            ['Explore globe', '/globe'],
            ['Free Travel Kit', '/free-kit'],
            ['Travel guides', '/blog']
          ].map(([label, href]) => (
            <Link key={href} href={href}>
              <Copy>{label}</Copy>
            </Link>
          ))}
        </div>
        <div>
          <h2><Copy>Company</Copy></h2>
          <Link href="/about"><Copy>About</Copy></Link>
          <Link href="/contact"><Copy>Contact</Copy></Link>
          {socials.length > 0 && (
            <>
              <h2 className="mt-6"><Copy>Follow Fariela</Copy></h2>
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Fariela on ${s.label} (opens in new tab)`}
                >
                  {s.label}
                </a>
              ))}
            </>
          )}
        </div>
        <div>
          <h2><Copy>Legal &amp; support</Copy></h2>
          {[
            ['Privacy Policy', '/privacy'],
            ['Terms of Use', '/terms'],
            ['Affiliate Disclosure', '/affiliate-disclosure'],
            ['Storage & Cookies', '/cookies'],
            ['Accessibility', '/accessibility']
          ].map(([label, href]) => (
            <Link key={href} href={href}>
              <Copy>{label}</Copy>
            </Link>
          ))}
        </div>
      </div>
      <div className="footer-notes">
        <p>
          <Copy>AI guidance is planning assistance. Verify entry requirements, travel advisories,
          schedules and health guidance with official sources before booking.</Copy>
        </p>
        <p>
          <Copy>Some booking links may be affiliate links. Where configured, Fariela may earn a
          commission. Links are labelled so you can tell.</Copy>
        </p>
        <p>© {new Date().getFullYear()} Fariela</p>
      </div>
    </footer>
  )
}
