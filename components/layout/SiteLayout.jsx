import '@/app/globals.css'
import { LanguageProvider, Copy } from '@/components/layout/LanguageProvider'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { readConfig } from '@/lib/config.mjs'
import '@fontsource-variable/plus-jakarta-sans/index.css'
import '@fontsource-variable/inter/index.css'

const config = readConfig()
export const baseMetadata = {
  metadataBase: config.appUrl ? new URL(config.appUrl) : undefined,
  title: {
    default: 'Fariela — Pick a place. Make it a trip',
    template: '%s | Fariela'
  },
  description:
    'Travel planning for solo trips and adventures with friends. Itineraries, arrival preparation and practical safety checklists.',
  robots: { index: config.indexable, follow: config.indexable },
  openGraph: {
    title: 'Fariela',
    description: 'Pick a place. Make it a trip.',
    type: 'website'
  },
  twitter: { card: 'summary_large_image' }
}
export const siteViewport = { width: 'device-width', initialScale: 1 }

export default function SiteLayout({ children, language = null }) {
  return (
    <html lang={language || 'en'}>
      <body className="antialiased">
        <LanguageProvider initialLanguage={language}>
          <a href="#main-content" className="skip-link">
            <Copy>Skip to content</Copy>
          </a>
          <Header />
          {config.appUrl && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'WebSite',
                  name: 'Fariela',
                  url: config.appUrl,
                  inLanguage: language || 'en'
                }).replace(/</g, '\\u003c')
              }}
            />
          )}
          {children}
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  )
}
