import SiteLayout, { baseMetadata, siteViewport } from '@/components/layout/SiteLayout'

export const metadata = baseMetadata
export const viewport = siteViewport

export default function RootLayout({ children }) {
  return <SiteLayout>{children}</SiteLayout>
}
