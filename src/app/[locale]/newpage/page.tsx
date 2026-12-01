import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { setRequestLocale } from 'next-intl/server'
import { permanentRedirect } from '@/i18n/navigation'

export default async function NewPageRedirect({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  permanentRedirect({ href: "/", locale })
}
