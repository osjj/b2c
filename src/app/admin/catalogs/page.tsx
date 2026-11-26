import { requireAdmin } from '@/lib/auth-utils'
import { listCatalogs, serializeCatalogFile } from '@/lib/catalog-pdf/repository'
import { prisma } from '@/lib/prisma'
import { CatalogListClient } from '@/components/admin/catalogs/catalog-list-client'

export const dynamic = 'force-dynamic'

export default async function AdminCatalogsPage() {
  await requireAdmin()
  const [catalogs, files] = await Promise.all([
    listCatalogs(),
    prisma.productCatalogFile.findMany({
      orderBy: { createdAt: 'desc' },
      include: { catalog: { select: { title: true, slug: true } } },
      take: 100,
    }),
  ])

  const serializedFiles = files.map((file) => ({
    ...serializeCatalogFile(file),
    catalogTitle: file.catalog?.title ?? null,
    catalogSlug: file.catalog?.slug ?? null,
  }))

  return <CatalogListClient initialCatalogs={catalogs} initialFiles={serializedFiles} />
}
