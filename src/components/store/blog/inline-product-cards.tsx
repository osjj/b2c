import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { AddToQuoteButton } from '@/components/store/add-to-quote-button'
import { calculateTierPrice } from '@/lib/pricing'
import type { AppLocale } from '@/i18n/routing'
import { getArticleProducts } from '@/lib/blog-product-data'
import type { BlogCommercialLink } from '@/lib/blog-commercial-links'
import {
  getArticleProductSlugs, getArticleProductSlots, getArticleProductSpecs, getArticleQuoteQuantity,
} from '@/lib/blog-product-cards'
import { getSiteUrl } from '@/lib/site-url'
import styles from './inline-product-cards.module.css'

type ProductPlacement = {
  slug: string
  variantSku?: string
  fields?: string[]
  unit?: 'pieces' | 'pairs' | 'packages'
  note?: string
}

export async function getInlineProductCards(
  slug: string,
  blocks: ReadonlyArray<{ type: string }>,
  locale: AppLocale,
  links: BlogCommercialLink[] = [],
) {
  const slots = getArticleProductSlots(blocks, slug)
  if (!slots.length) return
  const t = await getTranslations({ locale, namespace: 'Content' })
  const catalog = await getTranslations({ locale, namespace: 'Catalog' })
  const guides = new Map<string, ProductPlacement[]>([
    ['construction-respiratory-protection', [
      {
        slug: 'reusable-half-face-respirator-dual-filters-dust',
        fields: ['Model Number', 'Size', 'Material', 'Type', 'Packing', 'MOQ'],
        unit: 'pieces',
        note: t('forANIOSHSpecifiedOrderRequestTheTC'),
      },
      {
        slug: 'half-face-chemical-respirator-with-safety-goggles',
        fields: ['Model Number', 'Material', 'Dimensions', 'Weight', 'Packing', 'MOQ'],
        unit: 'pieces',
        note: t('confirmTheKitContentsAndCartridgePartNumber'),
      },
    ]],
    ['construction-gloves-selection-guide', [
      {
        slug: 'hppe-cut-resistant-nitrile-palm-coated-anti-slip-work',
        fields: ['EN 388 Performance Level', 'Coating', 'Available Sizes', 'Liner Material', 'Nominal Total Length', 'Standards'],
        unit: 'pairs',
        note: t('matchTheListedEN388MarkingToThe'),
      },
      {
        slug: 'blue-nitrile-coated-safety-work-gloves-n518',
        variantSku: 'SG-GE-518-BLU-12P-THK',
        fields: ['SKU Option', 'Size / Length', 'MOQ', 'Material', 'Color', 'Packing'],
        unit: 'pairs',
        note: t('orderQuantitiesForThisThickCoatedOptionAre'),
      },
    ]],
  ])
  const guide = guides.get(slug)
  const slugs = getArticleProductSlugs(links)
  const placements: ProductPlacement[] = guide ?? slugs.map(slug => ({ slug }))
  if (!placements.length) return

  const products = await getArticleProducts(placements, locale, !guide)

  const cards = new Map<number, ReactNode>()
  for (const entry of placements) {
    if (cards.size >= slots.length) break
    const product = products.find((item) => item.slug === entry.slug)
    if (!product) continue
    const variant = entry.variantSku
      ? product.variants.find(item => item.sku === entry.variantSku) : undefined
    if (entry.variantSku && !variant) continue
    const specs = getArticleProductSpecs(product.specifications, entry.fields)
    if (!specs.length) continue
    const quantity = !variant && product.hasOptions
      ? null : getArticleQuoteQuantity(product.specifications, product.priceTiers)
    const basePrice = product.price
    const optionPrice = variant?.price ?? basePrice
    const price = quantity ? Math.max(0, calculateTierPrice(product.priceTiers, quantity, basePrice) + (optionPrice - basePrice)) : 0
    const href = `/products/${product.slug}`
    const source = `blog-${slug}`
    const sku = variant?.sku ?? product.sku ?? undefined
    const name = variant ? `${product.name} - ${variant.name}` : product.name
    const image = product.image
    const sheet = [
      t('lAIFAPPEProductSpecificationSheet'), name, ...(sku ? [`SKU: ${sku}`] : []),
      `${getSiteUrl()}${locale !== 'en' ? `/${locale}` : ''}${href}`, '', ...specs.map((spec) => `${spec.name}: ${spec.value}`), '', entry.note,
    ].join('\r\n')
    cards.set(slots[cards.size], (
      <aside className={styles.card} aria-label={product.name} data-article-product={product.slug}>
        {image && <Link href={href} prefetch={false} data-source={source} aria-label={product.name}><Image src={image} alt={product.name} width={160} height={160} className={styles.photo} sizes="(max-width: 600px) 80px, 140px" /></Link>}
        <div className={styles.details}>
          <Link className={styles.name} href={href} prefetch={false} data-source={source}>{product.name}</Link>
          <dl>{specs.slice(0, 3).map((spec) => <div key={spec.name}><dt>{spec.name}</dt><dd>{spec.value}</dd></div>)}</dl>
          {entry.note && <p>{entry.note}</p>}
          {quantity && <p>{entry.unit
            ? t('quantityWithUnit', { unit: t(`orderUnits.${entry.unit}`), quantity: quantity.toLocaleString(locale) })
            : t('articleQuoteQuantity', { quantity: quantity.toLocaleString(locale) })}</p>}
          <div className={styles.actions}>
            {quantity ? (
              <AddToQuoteButton type="button" size="sm" productId={product.id} productName={name} productPrice={price} productImage={image} sku={sku} variantId={variant?.id} quantity={quantity} />
            ) : (
              <Link href={href} prefetch={false} data-source={source}>{catalog('productDetails')}</Link>
            )}
            <a download={`${sku ?? product.slug}-specifications.txt`} href={`data:text/plain;charset=utf-8,${encodeURIComponent(sheet)}`}>{t('downloadSpecSheetTxt')}</a>
          </div>
        </div>
      </aside>
    ))
  }
  return cards
}
