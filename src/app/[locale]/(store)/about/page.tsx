import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { AboutNewPage } from "@/modules/about-new"
import { buildPageTitle } from "@/lib/seo-title"

// Refresh the shared company identity along with this otherwise static page.
export const revalidate = 3600

export const generateMetadata = createPageMetadata('/about', {
  title: {
    absolute: buildPageTitle("About Laifappe PPE Manufacturer"),
  },
  description:
    "Inspect Laifappe's PPE manufacturing capability, certifications, OEM/ODM workflow, warehouse, export process, and contact details before sourcing bulk safety equipment.",
})

export default async function AboutPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <AboutNewPage />
}
