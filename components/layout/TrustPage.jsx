import { Copy } from '@/components/layout/LanguageProvider'
export default function TrustPage({ title, intro, children }) {
  return (
    <main id="main-content" className="page-shell narrow">
      <p className="eyebrow"><Copy>Fariela · transparency</Copy></p>
      <h1><Copy>{title}</Copy></h1>
      {intro && <p className="page-intro"><Copy>{intro}</Copy></p>}
      <div className="prose-fariela">{children}</div>
    </main>
  )
}
