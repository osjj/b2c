import { JsonLd } from './json-ld'
import type { AppLocale } from '@/i18n/routing'
import { COMPANY_NAME } from '@/lib/company'

interface OrganizationJsonLdProps {
  locale?: AppLocale
  baseUrl: string
}

export function OrganizationJsonLd({ baseUrl, locale = 'en' }: OrganizationJsonLdProps) {
  const origin = new URL(baseUrl).origin
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: COMPANY_NAME,
    legalName: COMPANY_NAME,
    alternateName: ['Laifappe', 'YUELAIFA PPE'],
    url: locale === 'fr' ? origin + '/fr' : origin,
    logo: `${origin}/logo.png`,
    description: locale === 'fr'
      ? 'Fabricant et fournisseur d’EPI : gants de protection, chaussures de sécurité, vêtements de travail, protections de la tête, des yeux et des voies respiratoires, et équipements antichute.'
      : 'PPE manufacturer and supplier for safety gloves, safety footwear, workwear, head protection, eye protection, respiratory protection, and fall protection equipment.',
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'CN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'sales@laifappe.com',
      contactType: locale === 'fr' ? 'service commercial' : 'sales',
      availableLanguage: ['English', 'French'],
    },
    sameAs: [],
  }

  return <JsonLd data={jsonLd} />
}
