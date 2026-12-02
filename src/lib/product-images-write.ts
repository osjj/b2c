import type { Prisma } from '@prisma/client'

/** The English form and import endpoints identify images by URL. Keep retained image IDs and translated alt text. */
export async function syncProductImages(tx: Prisma.TransactionClient, productId: string, images: { url: string; alt?: string }[]) {
  const existing = await tx.productImage.findMany({ where: { productId }, select: { id: true, url: true, alt: true, sortOrder: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }] })
  const byUrl = new Map<string, typeof existing>()
  for (const image of existing) {
    const rows = byUrl.get(image.url) ?? []
    rows.push(image)
    byUrl.set(image.url, rows)
  }
  for (const [sortOrder, { url, alt }] of images.entries()) {
    const previous = byUrl.get(url)?.shift()
    if (!previous) await tx.productImage.create({ data: { productId, url, alt, sortOrder } })
    else if (previous.sortOrder !== sortOrder || (alt !== undefined && previous.alt !== alt)) {
      await tx.productImage.update({ where: { id: previous.id }, data: { sortOrder, alt } })
    }
  }
  const removed = [...byUrl.values()].flat().map(row => row.id)
  if (removed.length) await tx.productImage.deleteMany({ where: { productId, id: { in: removed } } })
}
