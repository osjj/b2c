import NextLink from 'next/link'
import type { ComponentProps } from 'react'
import { Link } from './navigation'

/** Editorial links may point to files and other routes outside the locale tree. */
export function StorefrontLink(props: Omit<ComponentProps<typeof NextLink>, 'locale'>) {
  const href = typeof props.href === 'string' ? props.href : props.href.pathname ?? ''
  const pathname = href.split(/[?#]/, 1)[0]
  if (/^\/(?:admin|api|fonts|homepage|_next)(?:\/|$)/.test(pathname) || /\.[^/]+$/.test(pathname)) {
    return <NextLink {...props} />
  }
  return <Link {...props} />
}
