import { getTranslations } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { OrganizationJsonLd } from "@/components/seo"
import { getSiteUrl } from "@/lib/site-url"
import { buildPageTitle } from "@/lib/seo-title"
import { NewHomePage } from "@/modules/home-new"




// Limit only the homepage locale segment. Nested catalog and article slugs render on demand.
export const dynamicParams = false
export const revalidate = 300

export const generateMetadata = createPageMetadata('/', async locale => {
  const t = await getTranslations({ locale, namespace: 'Static' })
  return {
    title: {
      absolute: buildPageTitle(t('homepageMetaTitle'), { locale }),
    },
    description: t('homepageMetaDescription'),
    openGraph: {
      type: "website",
      title: buildPageTitle(t('homepageMetaTitle'), { locale }),
      description: t('homepageMetaDescription'),
      images: [
        {
          url: "/og-image-main.webp",
          width: 1200,
          height: 630,
          alt: t('homepageMetaCoverAlt'),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: buildPageTitle(t('homepageMetaTitle'), { locale }),
      description: t('homepageMetaDescription'),
      images: ["/og-image-main.webp"],
    },
  }
})

export default async function HomePage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  const baseUrl = getSiteUrl()

  return (
    <>
      <OrganizationJsonLd locale={locale} baseUrl={baseUrl} />
      <NewHomePage locale={locale} />
    </>
  )
}
