import { JsonLd } from './json-ld'
import { isNonDefaultLocale, type AppLocale } from '@/i18n/routing'
import { COMPANY_NAME } from '@/lib/company'

interface OrganizationJsonLdProps {
  locale?: AppLocale
  baseUrl: string
}

const organizationDescriptions: Record<AppLocale, string> = {
  en: 'PPE manufacturer and supplier for safety gloves, safety footwear, workwear, head protection, eye protection, respiratory protection, and fall protection equipment.',
  fr: 'Fabricant et fournisseur d’EPI : gants de protection, chaussures de sécurité, vêtements de travail, protections de la tête, des yeux et des voies respiratoires, et équipements antichute.',
  es: 'Fabricante y proveedor de EPP y EPI: guantes de seguridad, calzado de seguridad, ropa de trabajo, protección para la cabeza, ocular y respiratoria, y equipos anticaídas.',
}

const salesContactType: Record<AppLocale, string> = {
  en: 'sales',
  fr: 'service commercial',
  es: 'ventas',
}

export function OrganizationJsonLd({ baseUrl, locale = 'en' }: OrganizationJsonLdProps) {
  const origin = new URL(baseUrl).origin
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: COMPANY_NAME,
    legalName: COMPANY_NAME,
    alternateName: ['Laifappe', 'YUELAIFA PPE'],
    url: isNonDefaultLocale(locale) ? `${origin}/${locale}` : origin,
    logo: `${origin}/logo.png`,
    description: organizationDescriptions[locale],
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'CN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'sales@laifappe.com',
      contactType: salesContactType[locale],
      availableLanguage: ['English', 'French', 'Spanish'],
    },
    sameAs: [],
  }

  return <JsonLd data={jsonLd} />
}
