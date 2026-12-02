import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { setRequestLocale } from 'next-intl/server'
import { OrganizationJsonLd } from "@/components/seo"
import { AttributionLinkTracker } from "@/components/store/attribution-link-tracker"
import { getSiteUrl } from "@/lib/site-url"
import { NewHomeFooter, NewHomeShell } from "@/modules/home-new"
import { StorefrontNav } from "@/modules/home-new/components/StorefrontNav"

export default async function StoreLayout({ children, params }: LocalePageProps & { children: React.ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  const baseUrl = getSiteUrl()

  return (
    <>
      {/* SEO: Organization Structured Data */}
      <OrganizationJsonLd locale={locale} baseUrl={baseUrl} />
      <AttributionLinkTracker />

      <NewHomeShell>
        <StorefrontNav locale={locale} />
        <main className="flex-1">{children}</main>
        <NewHomeFooter />
      </NewHomeShell>
    </>
  )
}
