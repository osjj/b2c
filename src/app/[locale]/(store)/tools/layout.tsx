import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { setRequestLocale } from 'next-intl/server'
import type { ReactNode } from 'react'
import { ToolsFrame } from './tools-frame'

export default async function ToolsLayout({ children, params }: LocalePageProps & { children: ReactNode }) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)

  return <ToolsFrame>{children}</ToolsFrame>
}
