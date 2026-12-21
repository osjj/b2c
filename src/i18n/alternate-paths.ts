import { routing, type Locale } from "./routing"

/** A page supplies its verified counterparts. A missing or null entry means unavailable. */
export type AlternatePaths = Partial<Record<Locale, string | null>>

export function buildAlternatePaths(path: string, availableLocales: readonly Locale[]): AlternatePaths {
  return Object.fromEntries(
    routing.locales.map(locale => [locale, availableLocales.includes(locale) ? path : null]),
  ) as AlternatePaths
}

const sectionPaths = new Set(["products", "categories", "solutions", "blog", "cases", "tools", "account"])

function getSectionPath(pathname: string) {
  const section = pathname.split("/")[1]
  if (section === "downloads") return "/tools"
  return sectionPaths.has(section) ? `/${section}` : "/"
}

export function getLanguageSwitchHref(
  pathname: string,
  target: Locale,
  alternatePaths: AlternatePaths | undefined,
  search = "",
  hash = ""
) {
  // Product names are searched in the target language. Even when both
  // catalogs have a page 2, a translated search may have no second page.
  if (pathname === "/products" && search) {
    const params = new URLSearchParams(search)
    if (params.get("search") && params.has("page")) {
      params.delete("page")
      search = "?" + params.toString()
    }
  }

  // A streamed detail page can still be loading its verified counterparts.
  if (!alternatePaths) {
    return /^\/(blog|cases|categories|products|solutions)\/.+/.test(pathname)
      ? getSectionPath(pathname)
      : pathname + search + hash
  }

  const alternate = alternatePaths[target]
  if (!alternate || !alternate.startsWith("/") || alternate.startsWith("//") || alternate.includes("\\")) {
    return getSectionPath(pathname)
  }

  // The localized router supplies the target prefix, including for public URLs from the CMS.
  const stripped = alternate.replace(/^\/(?:en|fr|es)(?=\/|[?#]|$)/, "")
  const href = stripped.startsWith("/") ? stripped : "/" + stripped
  if (href.startsWith("//")) return getSectionPath(pathname)
  return href === pathname ? href + search + hash : href
}
