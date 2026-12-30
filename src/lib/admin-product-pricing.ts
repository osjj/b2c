import type { ProductVariant } from '@prisma/client'

type VariantPrice = { id: string; price: number | ProductVariant['price'] }

// Supply the unfiltered admin variants. Two rows already establish that the
// product has multiple options and their individual prices must be preserved.
export function getLinkedVariantPriceChange(
  variants: readonly VariantPrice[],
  previousPrice: number,
  nextPrice: number,
) {
  if (previousPrice === nextPrice || variants.length !== 1) return null
  const [variant] = variants
  if (Number(variant.price) !== previousPrice) return null
  return { id: variant.id, price: nextPrice }
}
