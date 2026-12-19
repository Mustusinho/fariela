import SiteLayout, { baseMetadata, siteViewport } from '@/components/layout/SiteLayout'
import { notFound } from 'next/navigation'

export const metadata = baseMetadata
export const viewport = siteViewport
export const dynamicParams = false

export function generateStaticParams() {
  return [{ language: 'es' }, { language: 'ka' }]
}

export default async function LocalizedLayout({ children, params }) {
  const { language } = await params
  if (language !== 'es' && language !== 'ka') notFound()
  return <SiteLayout language={language}>{children}</SiteLayout>
}
