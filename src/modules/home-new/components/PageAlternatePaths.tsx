"use client"

import { createContext, useContext, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react"
import { usePathname } from "@/i18n/navigation"
import type { AlternatePaths } from "@/i18n/alternate-paths"

type PageRegistration = { pathname: string; paths: AlternatePaths }
const PagePathsContext = createContext<RefObject<PageRegistration | null> | null>(null)

export function PagePathsProvider({ children }: { children: ReactNode }) {
  const registrationRef = useRef<PageRegistration | null>(null)
  return <PagePathsContext.Provider value={registrationRef}>{children}</PagePathsContext.Provider>
}

/** Allows a nested server page to give the shared storefront header its available translations. */
export function PageAlternatePaths({ alternatePaths }: { alternatePaths: AlternatePaths }) {
  const registrationRef = useContext(PagePathsContext)
  const pathname = usePathname()
  useLayoutEffect(() => {
    if (!registrationRef) return
    const page = { pathname, paths: alternatePaths }
    registrationRef.current = page
    return () => {
      if (registrationRef.current === page) registrationRef.current = null
    }
  }, [registrationRef, alternatePaths, pathname])
  return null
}

export function usePagePathsRef() {
  return useContext(PagePathsContext)
}
