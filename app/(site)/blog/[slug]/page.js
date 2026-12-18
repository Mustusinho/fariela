import { guides } from '@/lib/guide-translations'
import { Copy, LocalizedContent } from '@/components/layout/LanguageProvider'
import { notFound } from 'next/navigation'
import Link from '@/components/layout/SiteLink'
import Image from 'next/image'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { blogPosts } from '@/lib/db/data'
import { editorialMetadata } from '@/lib/metadata'
import { translate } from '@/lib/translate.mjs'
import { publicLanguagePath } from '@/lib/public-language-path.mjs'
import { readConfig } from '@/lib/config.mjs'
import ShareButton from '@/components/ShareButton'
export function generateStaticParams() {
  return blogPosts.map((p) => ({ slug: p.slug }))
}
export async function generateMetadata({ params }) {
  const { slug } = await params
  return editorialMetadata(`/blog/${slug}`)
}
export default async function Article({ params, language = 'en' }) {
  params = await params
  const p = blogPosts.find((p) => p.slug === params.slug)
  if (!p) notFound()
  const translation = guides[p.slug]
  const renderGuide = (text) =>
    text && <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
  const base = readConfig().appUrl
  const schema = base
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: translate(language, p.title),
        inLanguage: language,
        datePublished: p.publishedAt,
        dateModified: p.updatedAt,
        author: { '@type': 'Organization', name: 'Fariela' },
        mainEntityOfPage: new URL(publicLanguagePath(`/blog/${p.slug}`, language), base).toString()
      }
    : null
  return (
    <main id="main-content" className="page-shell narrow">
      <nav aria-label={translate(language, 'Breadcrumb')} className="text-sm mb-6">
        <Link href="/blog" className="underline">
          <Copy>Travel guides</Copy>
        </Link>{' '}
        / <Copy>{p.category}</Copy>
      </nav>
      <p className="eyebrow">
        <Copy>{p.category}</Copy> <Copy>· Fariela</Copy>
      </p>
      <h1>
        <Copy>{p.title}</Copy>
      </h1>
      <p className="page-intro">
        <Copy>{p.excerpt}</Copy>
      </p>
      <p className="text-xs text-gray-600 mb-6">
        <Copy>Published</Copy> <time dateTime={p.publishedAt}>{p.publishedAt}</time>{' '}
        <Copy>· Updated</Copy> <time dateTime={p.updatedAt}>{p.updatedAt}</time>
      </p>
      <div className="relative aspect-[16/9] rounded-3xl overflow-hidden mb-8">
        <Image
          src={p.image}
          alt=""
          fill
          sizes="(max-width:820px) 90vw, 760px"
          priority
          className="object-cover"
        />
      </div>
      <article className="prose-fariela">
        <LocalizedContent
          en={renderGuide(p.content)}
          es={renderGuide(translation?.es)}
          ka={renderGuide(translation?.ka)}
        />
      </article>
      <div className="planner-note mt-8">
        <Copy>
          General preparation guidance. Verify entry rules, advisories, opening hours and prices
          with official sources.
        </Copy>
      </div>
      <ShareButton title={p.title} />
      <Link href="/plan" className="btn-primary inline-block mt-8">
        <Copy>Plan My Trip</Copy>
      </Link>
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
      )}
    </main>
  )
}
