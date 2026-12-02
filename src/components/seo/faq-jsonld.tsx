import { JsonLd } from './json-ld'
import type { AppLocale } from '@/i18n/routing'
interface FaqItem {
  question: string
  answer: string
}

interface FaqJsonLdProps {
  locale?: AppLocale
  items: FaqItem[]
}

export function FaqJsonLd({ items, locale = 'en' }: FaqJsonLdProps) {
  if (items.length === 0) {
    return null
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: locale,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }

  return <JsonLd data={jsonLd} />
}
