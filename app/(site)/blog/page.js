import { Copy } from '@/components/layout/LanguageProvider'
import BlogIndex from '@/components/BlogIndex'
import { blogPosts } from '@/lib/db/data'
import { editorialMetadata } from '@/lib/metadata'
export const metadata = editorialMetadata('/blog')
export default function Blog() {
  return (
    <main id="main-content" className="page-shell">
      <p className="eyebrow"><Copy>Before you go</Copy></p>
      <h1><Copy>Small details. Better prepared trips.</Copy></h1>
      <p className="page-intro">
        <Copy>Practical guides from Fariela. Start here, then check current information with official
        sources for your trip.</Copy>
      </p>
      <BlogIndex posts={blogPosts} />
    </main>
  )
}
