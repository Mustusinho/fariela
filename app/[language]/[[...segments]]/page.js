import { notFound } from 'next/navigation'
import Home from '@/app/(site)/page'
import Destinations from '@/app/(site)/destinations/page'
import Destination from '@/app/(site)/destinations/[slug]/page'
import Blog from '@/app/(site)/blog/page'
import Article from '@/app/(site)/blog/[slug]/page'
import FreeKit from '@/app/(site)/free-kit/page'
import { alternatePages } from '@/lib/marketing-pages'
import { editorialMetadata } from '@/lib/metadata'

export const dynamicParams = false

export function generateStaticParams() {
  return alternatePages.map((path) => ({ segments: path.split('/').filter(Boolean) }))
}

export async function generateMetadata({ params }) {
  const { language, segments = [] } = await params
  return editorialMetadata('/' + segments.join('/'), language)
}

export default async function LocalizedPage({ params }) {
  const { language, segments = [] } = await params
  const path = '/' + segments.join('/')
  if (!alternatePages.includes(path)) notFound()
  const [section, slug] = segments
  switch (section) {
    case 'destinations':
      return slug ? <Destination params={{ slug }} language={language} /> : <Destinations />
    case 'blog':
      return slug ? <Article params={{ slug }} language={language} /> : <Blog />
    case 'free-kit':
      return <FreeKit />
    default:
      return <Home language={language} />
  }
}
