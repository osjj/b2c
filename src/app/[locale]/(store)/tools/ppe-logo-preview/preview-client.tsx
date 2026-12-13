'use client'

import { useCallback } from 'react'
import { useRouter } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { PpeLogoStudio } from '@/components/tools/ppe-logo-studio'
import { savePpeLogoInquiryDraft, type PpeLogoDesignConfig } from '@/lib/ppe-logo-preview/inquiry'
import type { PpeLogoItemId } from '@/lib/ppe-logo-preview/presets'

export function PpeLogoPreviewClient({
  locale,
  initialItemId,
  initialColorId,
}: {
  locale: Locale
  initialItemId?: PpeLogoItemId
  initialColorId?: string
}) {
  const router = useRouter()

  const handleRequestQuote = useCallback(
    (config: PpeLogoDesignConfig) => {
      try {
        const draftId = savePpeLogoInquiryDraft(config, locale)
        router.push(`/quote?tool=ppe-logo-preview&draft=${draftId}`)
      } catch {
        router.push('/quote?source=tool-ppe-logo-preview')
      }
    },
    [locale, router],
  )

  return (
    <PpeLogoStudio
      locale={locale}
      initialItemId={initialItemId}
      initialColorId={initialColorId}
      variant="page"
      onRequestQuote={handleRequestQuote}
    />
  )
}
