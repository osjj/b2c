import type { RichTextLinkContext } from '@/lib/seo-links'
'use client'

import { useTranslations } from 'next-intl'
import { AlertTriangle } from 'lucide-react'
import { ContentRenderer } from '@/components/store/content-renderer'

interface HazardsSectionProps extends RichTextLinkContext {
  content: Parameters<typeof ContentRenderer>[0]['content']
}

export function HazardsSection({ content, locale, publishedFrPaths }: HazardsSectionProps) {
  const t = useTranslations('Content')
  if (!content?.blocks?.length) return null

  return (
    <section id="hazards" className="scroll-mt-20">
      <div className="rounded-lg border border-red-200/50 bg-red-50/30">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-red-200/50 bg-red-100/40">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <h2 className="text-sm font-semibold text-red-900">{t('commonHazards')}</h2>
        </div>
        <div className="p-4 text-sm [&_.prose]:prose-sm">
          <ContentRenderer locale={locale} publishedFrPaths={publishedFrPaths} content={content} />
        </div>
      </div>
    </section>
  )
}
