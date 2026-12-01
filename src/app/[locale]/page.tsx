import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { OrganizationJsonLd } from "@/components/seo"
import { getSiteUrl } from "@/lib/site-url"
import { buildPageTitle } from "@/lib/seo-title"
import { NewHomePage } from "@/modules/home-new"

const title = buildPageTitle("Professional PPE Manufacturer & OEM Supplier")
const description =
  "Laifappe manufactures professional PPE for bulk buyers, including safety gloves, footwear, workwear, helmets, and respiratory protection with OEM/ODM service."

export const revalidate = 300

export const generateMetadata = createPageMetadata('/', {
  title: {
    absolute: title,
  },
  description,
  openGraph: {
    type: "website",
    title,
    description,
    images: [
      {
        url: "/og-image-main.webp",
        width: 1200,
        height: 630,
        alt: "Laifappe PPE Factory Production Line",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image-main.webp"],
  },
})

export default async function HomePage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  const baseUrl = getSiteUrl()

  return (
    <>
      <OrganizationJsonLd baseUrl={baseUrl} />
      <NewHomePage locale={locale} />
    </>
  )
}
