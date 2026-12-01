import type { ReactNode } from 'react'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { AddToQuoteButton } from '@/components/store/add-to-quote-button'
import { calculateTierPrice } from '@/lib/pricing'
import { prisma } from '@/lib/prisma'
import { getStorefrontVisibleProductSpecifications } from '@/lib/product-specification-visibility'
import { getSiteUrl } from '@/lib/site-url'
import styles from './inline-product-cards.module.css'

type ProductPlacement = {
  slug: string
  variantSku?: string
  fields: string[]
  unit: string
  note: string
}

const guides = new Map<string, ProductPlacement[]>([
  ['construction-respiratory-protection', [
    {
      slug: 'reusable-half-face-respirator-dual-filters-dust',
      fields: ['Model Number', 'Size', 'Material', 'Type', 'Packing', 'MOQ'],
      unit: 'pieces',
      note: 'For a NIOSH-specified order, request the TC approval number and verify the exact facepiece and filter combination on the Certified Equipment List.',
    },
    {
      slug: 'half-face-chemical-respirator-with-safety-goggles',
      fields: ['Model Number', 'Material', 'Dimensions', 'Weight', 'Packaging', 'Minimum Order Quantity'],
      unit: 'pieces',
      note: 'Confirm the kit contents and cartridge part number against the airborne hazard. Ask for the approval label for the proposed configuration.',
    },
  ]],
  ['construction-gloves-selection-guide', [
    {
      slug: 'hppe-cut-resistant-nitrile-palm-coated-anti-slip-work',
      fields: ['EN 388 Performance Level', 'Coating', 'Available Sizes', 'Liner Material', 'Nominal Total Length', 'Standards'],
      unit: 'pairs',
      note: 'Match the listed EN 388 marking to the glove label and the model-specific report before specifying it for a crew.',
    },
    {
      slug: 'blue-nitrile-coated-safety-work-gloves-n518',
      variantSku: 'SG-GE-518-BLU-12P-THK',
      fields: ['SKU Option', 'Size / Length', 'Minimum Order', 'Material', 'Color', 'Package'],
      unit: 'packages',
      note: 'Order quantities for this thick-coated option are in packages of 12 pairs. For a specified cut rating, request the model-specific test report.',
    },
  ]],
])

export async function getInlineProductCards(slug: string, blocks: ReadonlyArray<{ type: string }>) {
  const placements = guides.get(slug)
  if (!placements || blocks.length < 2) return

  const products = await prisma.product.findMany({
    where: { isActive: true, slug: { in: placements.map((entry) => entry.slug) } },
    select: {
      id: true, slug: true, name: true, sku: true, price: true, specifications: true,
      images: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], take: 1, select: { url: true } },
      variants: { select: { id: true, name: true, sku: true, price: true } },
      priceTiers: { orderBy: { minQuantity: 'asc' }, select: { id: true, minQuantity: true, maxQuantity: true, price: true, sortOrder: true } },
    },
  })

  const cards = new Map<number, ReactNode>()
  for (const [slot, entry] of placements.entries()) {
    const product = products.find((item) => item.slug === entry.slug)
    if (!product) continue
    const variant = product.variants.find((item) => item.sku === entry.variantSku)
    if ((entry.variantSku || product.variants.length > 0) && !variant) continue

    const visible = getStorefrontVisibleProductSpecifications(product.specifications)
    const specs = entry.fields.flatMap((field) => visible.filter((spec) => spec.name === field && spec.value.trim()))
    if (!specs.length) continue
    const moq = specs.find((spec) => /^(MOQ|Minimum Order|Minimum Order Quantity)$/i.test(spec.name))
    const minimum = Number(moq?.value.match(/^(\d+)\s+(?:pcs|pieces|packages|pairs)$/i)?.[1] ?? 1)
    const quantity = Math.max(minimum, product.priceTiers[0]?.minQuantity ?? 1)
    const basePrice = Number(product.price)
    const optionPrice = variant ? Number(variant.price) : basePrice
    const tiers = product.priceTiers.map((tier) => ({ ...tier, price: Number(tier.price) }))
    const price = Math.max(0, calculateTierPrice(tiers, quantity, basePrice) + (optionPrice - basePrice))
    const href = `/products/${product.slug}`
    const sku = variant?.sku ?? product.sku ?? undefined
    const name = variant ? `${product.name} - ${variant.name}` : product.name
    const image = product.images[0]?.url
    const sheet = [
      'LAIFAPPE | Product specification sheet', name, ...(sku ? [`SKU: ${sku}`] : []),
      `${getSiteUrl()}${href}`, '', ...specs.map((spec) => `${spec.name}: ${spec.value}`), '', entry.note,
    ].join('\r\n')
    const start = Math.round(blocks.length * [0.3, 0.8][slot]) - 1
    const index = blocks.findIndex((block, i) => i >= start && ['paragraph', 'list', 'table'].includes(block.type))
    if (index < 0) continue
    cards.set(index, (
      <aside className={styles.card} aria-label={product.name} data-article-product={product.slug}>
        {image && <Link href={href} aria-label={product.name}><Image src={image} alt={product.name} width={160} height={160} className={styles.photo} sizes="(max-width: 600px) 80px, 140px" /></Link>}
        <div className={styles.details}>
          <Link className={styles.name} href={href}>{product.name}</Link>
          <dl>{specs.slice(0, 3).map((spec) => <div key={spec.name}><dt>{spec.name}</dt><dd>{spec.value}</dd></div>)}</dl>
          <p>{entry.note}</p>
          <p>Quote quantity ({entry.unit}): {quantity.toLocaleString('en-US')}</p>
          <div className={styles.actions}>
            <AddToQuoteButton type="button" size="sm" productId={product.id} productName={name} productPrice={price} productImage={image} sku={sku} variantId={variant?.id} quantity={quantity} />
            <a download={`${sku ?? product.slug}-specifications.txt`} href={`data:text/plain;charset=utf-8,${encodeURIComponent(sheet)}`}>Download spec sheet (.txt)</a>
          </div>
        </div>
      </aside>
    ))
  }
  return cards
}
