import { useLocale } from 'next-intl'
import { getToolCopy } from '@/lib/tool-copy'

export function useToolCopy() {
  return getToolCopy(useLocale())
}
