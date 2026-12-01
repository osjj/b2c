import { hasLocale } from 'next-intl'
import { notFound } from 'next/navigation'
import { routing } from './routing'

export type LocalePageProps = { params: Promise<{ locale: string }> }

/** Next supplies a string for dynamic segments, including unmatched paths. */
export async function getLocaleParams<T extends { locale: string }>(params: Promise<T>) {
  const values = await params
  const { locale } = values
  if (!hasLocale(routing.locales, locale)) notFound()
  return { ...values, locale }
}
