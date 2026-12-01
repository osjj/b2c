import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import { CaseListing } from '@/components/cases/case-listing'
import { listPublishedCases } from '@/lib/cases/data'

export const dynamic = 'force-dynamic'

const title = 'PPE Procurement Cases | LAIFAPPE'
const description = 'Explore documented PPE procurement projects: buyer requirements, order quantities, customization and the sample-to-shipment process.'

export const generateMetadata = createPageMetadata('/cases', {
  title,
  description,
  openGraph: { title, description, type: 'website', images: [] },
  twitter: { card: 'summary', title, description, images: [] },
})

export default async function CasesPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <CaseListing cases={await listPublishedCases(locale)} />
}
