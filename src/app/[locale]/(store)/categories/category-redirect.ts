import { buildCategoryPagePath } from '@/lib/category-pagination'
import { getCatalogSort } from '@/lib/catalog-sort'

// Redirects preserve an explicit valid sort. Canonical and hreflang URLs
// continue to use buildCategoryPagePath alone, independent of display order.
export function categoryRedirectPath(
  slug: string, parentSlug: string | null, page: number, requestedSort: unknown,
) {
  const path = buildCategoryPagePath(slug, parentSlug, page)
  const { value } = getCatalogSort(requestedSort)
  if (requestedSort !== value) return path
  return path + (path.includes('?') ? '&' : '?') + 'sort=' + value
}
