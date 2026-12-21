import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { listAdminProducts } from '@/lib/admin/content-lists'
import { parseFrenchListFilter, parseTranslationLocale, translationLocaleLabels } from '@/lib/admin/french-list-filter'
import { FrenchListActions, FrenchStatusFilter } from '@/components/admin/french-list-controls'
import { getCategories } from '@/actions/categories'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ProductFilters } from '@/components/admin/product-filters'
import { SortableProductTable } from '@/components/admin/sortable-product-table'
import { Pagination } from '@/components/admin/pagination'

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; frStatus?: string; lang?: string; category?: string | string[] }>
}) {
  const params = await searchParams
  const requestedPage = Number(params.page)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const locale = parseTranslationLocale(params.lang)
  const frStatus = parseFrenchListFilter(params.frStatus)
  const search = params.search || ''

  // Handle category filter (can be single or multiple)
  const categoryIds = Array.isArray(params.category)
    ? params.category
    : params.category
    ? [params.category]
    : []

  const [{ products, pagination }, categories] = await Promise.all([
    listAdminProducts({ page, search, categoryIds, frStatus, locale }),
    getCategories({ includeInactive: true }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/products/collect">
              采集商品
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <form className="flex flex-wrap items-center gap-3">
          {categoryIds.map(id => <input key={id} type="hidden" name="category" value={id} />)}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              name="search"
              aria-label="Search products"
              placeholder="Search products..."
              defaultValue={search}
              className="pl-10"
            />
          </div>
          <FrenchStatusFilter value={frStatus} locale={locale} />
          <Button type="submit" variant="outline">Search</Button>
        </form>
        <ProductFilters categories={categories} />
      </div>

      <FrenchListActions kind="product" locale={locale} eligible={products.filter(row => row.frStatus).map(row => row.id)}>
        <SortableProductTable products={products} translationLabel={`${translationLocaleLabels[locale]}状态`} />
      </FrenchListActions>

      <Pagination {...pagination} />
    </div>
  )
}
