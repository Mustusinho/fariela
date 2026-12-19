'use client'
import { Copy } from '@/components/layout/LanguageProvider'

export default function PrintKitButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary">
      <Copy>Print or save kit as PDF</Copy>
    </button>
  )
}
