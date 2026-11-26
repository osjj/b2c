import { notFound } from 'next/navigation'

import { requireAdmin } from '@/lib/auth-utils'
import { getCatalogById } from '@/lib/catalog-pdf/repository'
import { CatalogEditorClient } from '@/components/admin/catalogs/catalog-editor-client'

export const dynamic = 'force-dynamic'

export default async function AdminCatalogEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const catalog = await getCatalogById(id)
  if (!catalog) {
    notFound()
  }
  return <CatalogEditorClient initialCatalog={catalog} />
}
