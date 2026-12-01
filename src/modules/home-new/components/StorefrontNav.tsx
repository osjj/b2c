import type { AppLocale } from "@/i18n/routing"
import { getCategories } from "@/actions/categories"
import type { AlternatePaths } from "@/i18n/alternate-paths"
import { buildProductCategoryNavigation } from "@/lib/product-category-navigation"
import { NewHomeNav } from "./NewHomeNav"

export async function StorefrontNav({
  locale,
  categoryData = getCategories({}, locale),
  alternatePaths,
}: { locale: AppLocale; categoryData?: ReturnType<typeof getCategories>; alternatePaths?: AlternatePaths }) {
  let categories: ReturnType<typeof buildProductCategoryNavigation> = []

  try {
    categories = buildProductCategoryNavigation(await categoryData)
  } catch {
    console.error("Unable to load product categories for storefront navigation")
  }

  return <NewHomeNav categories={categories} alternatePaths={alternatePaths} />
}
