'use client'

import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from 'react'
import { Link } from './navigation-base'
import { canShowStorefrontLink } from './published-links'
import { deferStorefrontPrefetch } from './navigation-feedback'

const PublishedPaths = createContext<ReadonlySet<string> | null>(null)

export function PublishedPathsProvider({ paths, children }: { paths: string[] | null; children: ReactNode }) {
  const published = useMemo(() => paths ? new Set(paths) : null, [paths])
  return <PublishedPaths.Provider value={published}>{children}</PublishedPaths.Provider>
}

export function PublishedLink({
  unpublishedLabel, ...props
}: ComponentProps<typeof Link> & { unpublishedLabel?: string }) {
  const published = useContext(PublishedPaths)
  const href = typeof props.href === 'string' ? props.href : props.href.pathname ?? ''
  if (published && props.locale !== 'en' && !canShowStorefrontLink(href, published)) return unpublishedLabel ?? null
  const prefetch = props.prefetch === undefined && deferStorefrontPrefetch(href) ? false : props.prefetch
  return <Link {...props} prefetch={prefetch} />
}
