import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import Image from 'next/image'
import type { ProductImage, Category } from '@prisma/client'
import { PriceDisplay } from '@/components/currency/PriceDisplay'
import { Button } from '@/components/ui/button'
import { getLowestTierPrice } from '@/lib/pricing'
import { AddToCartButton } from './add-to-cart-button'
import { AddToQuoteButton } from './add-to-quote-button'
import { ViewportImage } from '@/components/ui/viewport-image'
import { ArrowRight, ShieldCheck, Zap } from 'lucide-react'
import styles from './catalog-listing.module.css'

type ProductWithRelations = {
  id: string
  name: string
  slug: string
  description: string | null
  price: number
  comparePrice: number | null
  stock: number
  isActive: boolean
  isFeatured: boolean
  requiresVariantSelection?: boolean
  images: ProductImage[]
  category: Category | null
  priceTiers?: Array<{
    id: string
    minQuantity: number
    maxQuantity: number | null
    price: number
    sortOrder: number
  }>
}

interface ProductCardProps {
  product: ProductWithRelations
  index?: number
  deferImage?: boolean
  variant?: 'default' | 'catalog' | 'category' | 'featured'
  featuredLabel?: string
}

export function ProductCard({
  product,
  index = 0,
  deferImage = false,
  variant = 'default',
  featuredLabel,
}: ProductCardProps) {
  const t = useTranslations('Catalog')
  const CardImage = deferImage ? ViewportImage : Image
  const imageUrl = product.images[0]?.url
  const hasDiscount = product.comparePrice && Number(product.comparePrice) > Number(product.price)
  const isB2B = process.env.NEXT_PUBLIC_PROJECT_TYPE === 'B2B'
  const displayPrice = isB2B && product.priceTiers && product.priceTiers.length > 0
    ? getLowestTierPrice(
        product.priceTiers.map(t => ({
          id: t.id,
          minQuantity: t.minQuantity,
          maxQuantity: t.maxQuantity,
          price: Number(t.price),
          sortOrder: t.sortOrder,
        })),
        Number(product.price)
      )
    : Number(product.price)
  const showFromPrice = isB2B && product.priceTiers && product.priceTiers.length > 0
  const discountPercent = hasDiscount
    ? Math.round((1 - Number(product.price) / Number(product.comparePrice)) * 100)
    : 0
  const href = `/products/${product.slug}`
  const isCatalog = variant !== 'default'
  const isCategoryCard = variant === 'category'
  const isFeaturedCard = variant === 'featured'
  const actionClass = isCatalog ? styles.cardAction : 'h-auto min-h-11 flex-1 whitespace-normal text-balance text-center text-xs'
  const actionLabel = (
    <>
      {isB2B ? t('addToQuote') : t('addToCart')}
      {isCatalog && <ArrowRight size={15} aria-hidden="true" />}
    </>
  )
  const action = product.requiresVariantSelection ? (
    <Button asChild size="sm" className={actionClass}>
      <Link href={href}>
        {t('productDetails')}
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </Button>
  ) : isB2B ? (
    <AddToQuoteButton
      productId={product.id}
      productName={product.name}
      productPrice={Number(product.price)}
      productImage={imageUrl}
      variant="default"
      size="sm"
      className={actionClass}
    >
      {actionLabel}
    </AddToQuoteButton>
  ) : (
    <AddToCartButton
      productId={product.id}
      variant="default"
      size="sm"
      className={actionClass}
    >
      {actionLabel}
    </AddToCartButton>
  )
  const price = (
    <>
      <span className={isCatalog ? styles.cardPriceAmount : 'text-lg font-bold text-accent'}>
        {showFromPrice && <span className="text-sm font-normal">{t('from')} </span>}
        <PriceDisplay amountUsd={displayPrice} />
      </span>
      {!showFromPrice && hasDiscount && (
        <span className="text-xs text-muted-foreground line-through">
          <PriceDisplay amountUsd={Number(product.comparePrice)} />
        </span>
      )}
    </>
  )

  if (isCatalog) {
    return (
      <article className={isFeaturedCard ? styles.featuredCard : styles.productCard}>
        <Link href={href} className={styles.cardLink}>
          <div className={styles.cardImage}>
            {imageUrl ? (
              <CardImage
                src={imageUrl}
                alt={isCategoryCard ? product.name : ''}
                fill
                loading={isCategoryCard ? 'lazy' : undefined}
                className="object-contain"
                sizes={isFeaturedCard ? '(min-width: 1280px) 120px, 88px' : '(min-width: 1024px) 26vw, (min-width: 640px) 33vw, 50vw'}
              />
            ) : <span className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">{t('noImage')}</span>}
            {!isFeaturedCard && hasDiscount && (
              <span className={styles.cardDiscount}>-{discountPercent}%</span>
            )}
          </div>
          <h3 className={styles.cardTitle} title={isFeaturedCard ? product.name : undefined}>
            {isFeaturedCard && featuredLabel ? featuredLabel : product.name}
          </h3>
        </Link>
        {!isFeaturedCard && <div className={styles.cardPrice}>{price}</div>}
        {action}
      </article>
    )
  }

  return (
    <div
      className="group animate-fade-up"
      style={{ animationDelay: `${0.02 + index * 0.03}s`, animationFillMode: 'both' }}
    >
      {/* Card Container */}
      <div className="relative flex h-full flex-col bg-card rounded-lg border border-border/60 overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:border-primary/20">
        {/* Image Section */}
        <Link href={href}>
          <div className="relative aspect-square overflow-hidden bg-gradient-to-b from-secondary/30 to-secondary/60">
            <div className="absolute inset-3 sm:inset-4">
              {imageUrl ? (
                <CardImage
                  src={imageUrl}
                  alt={product.name}
                  fill
                  className="object-contain transition-transform duration-500 group-hover:scale-105 drop-shadow-sm"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              ) : <span className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">{t('noImage')}</span>}
            </div>

            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            {/* Badges */}
            <div className="absolute top-3 left-3 flex flex-col gap-2">
              {product.isFeatured && (
                <span className="inline-flex items-center gap-1 bg-primary text-primary-foreground text-[10px] font-semibold px-2 py-1 rounded">
                  <Zap className="w-3 h-3" />{t('hOT')}</span>
              )}
              {hasDiscount && (
                <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded">
                  -{discountPercent}%
                </span>
              )}
            </div>

          </div>
        </Link>

        {/* Content Section */}
        <div className="flex flex-1 flex-col p-4">
          {/* Category */}
          <div className="flex items-center gap-1.5 mb-2">
            <ShieldCheck className="w-3 h-3 text-primary" />
            <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
              {product.category?.name || t('otherSupplies')}
            </span>
          </div>

          {/* Product Name */}
          <Link href={href}>
            <h3 className="font-semibold text-sm leading-tight mb-2 line-clamp-2 group-hover:text-primary transition-colors min-h-[2.5rem]">
              {product.name}
            </h3>
          </Link>

          {/* Price */}
          <div className="mt-auto mb-3 flex flex-wrap items-baseline gap-2">
            {price}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            {action}
          </div>
        </div>
      </div>
    </div>
  )
}
