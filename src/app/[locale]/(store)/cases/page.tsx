import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata } from '@/i18n/metadata'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { CaseListing } from '@/components/cases/case-listing'
import { listPublishedCaseCards } from '@/lib/cases/data'

export const dynamic = 'force-dynamic'

export const generateMetadata = createPageMetadata('/cases', async locale => {
  const t = await getTranslations({ locale, namespace: 'Content' })
  const title = t('casesMetaTitle')
  const description = t('casesMetaDescription')
  return {
    title, description,
    openGraph: { title, description, type: 'website', images: [] },
    twitter: { card: 'summary', title, description, images: [] },
  }
})

export default async function CasesPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <CaseListing cases={await listPublishedCaseCards(locale)} />
}
