import { JsonLd } from './json-ld'
import type { AppLocale } from '@/i18n/routing'
interface BreadcrumbItem {
  name: string;
  url: string;
}

interface BreadcrumbJsonLdProps {
  locale?: AppLocale
  items: BreadcrumbItem[];
}

export function BreadcrumbJsonLd({ items, locale = 'en' }: BreadcrumbJsonLdProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    inLanguage: locale,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return <JsonLd data={jsonLd} />
}
