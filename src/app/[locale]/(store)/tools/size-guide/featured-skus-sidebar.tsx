import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { ArrowRight, Package, ShieldCheck } from 'lucide-react'
import { AddToQuoteButton } from '@/components/store/add-to-quote-button'

export interface SizeGuideFeaturedSku {
  id: string
  slug: string
  name: string
  price: number
  unitLabel: string
  sku?: string
  image: string
  badge: string
  specNote: string
}

export function FeaturedSkusSidebar({ skus }: { skus: SizeGuideFeaturedSku[] }) {
  return (
    <aside
      aria-labelledby="size-guide-featured-skus"
      className="space-y-4 lg:sticky lg:top-6"
    >
      <div className="border border-foreground/80 bg-background p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
          <Package className="h-4 w-4" aria-hidden="true" />
          <span>Factory-Direct SKUs</span>
        </div>
        <h2
          id="size-guide-featured-skus"
          className="mt-1.5 text-lg font-extrabold leading-snug text-foreground"
        >
          Popular boots &amp; gloves for bulk team orders
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Add flagship footwear or glove models straight to your quote list alongside your size
          breakdown.
        </p>

        <ul className="mt-4 divide-y divide-border">
          {skus.map((item) => (
            <li key={item.slug} className="py-4 first:pt-2 last:pb-1">
              <div className="flex gap-3">
                <Link
                  href={`/products/${item.slug}`}
                  className="relative h-20 w-20 flex-shrink-0 overflow-hidden border border-border bg-muted/30"
                >
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <span className="inline-block bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                    {item.badge}
                  </span>
                  <h3 className="mt-1 text-sm font-bold leading-snug text-foreground">
                    <Link
                      href={`/products/${item.slug}`}
                      className="hover:text-primary transition-colors"
                    >
                      {item.name}
                    </Link>
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.specNote}</p>
                  <p className="mt-1.5 text-sm font-extrabold tabular-nums text-foreground">
                    From ${item.price.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      / {item.unitLabel}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <AddToQuoteButton
                  productId={item.id}
                  productName={item.name}
                  productPrice={item.price}
                  productImage={item.image}
                  sku={item.sku}
                  quantity={50}
                  size="sm"
                  className="flex-1 rounded-none text-xs font-bold"
                >
                  Add to Quote
                </AddToQuoteButton>
                <Link
                  href={`/products/${item.slug}`}
                  className="inline-flex h-8 items-center justify-center border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Specs
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="border border-border bg-primary/5 p-4 sm:p-5">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-extrabold text-foreground">
              Need wide-fit samples or OEM logo?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Request sample pairs across EU 38–48, custom private-label boxes, or EN ISO 20345 /
              ASTM F2413 test reports.
            </p>
            <Link
              href="/quote?source=tool-size-guide-sidebar"
              data-source="tool-size-guide-sidebar"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              Request factory-direct pricing
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </aside>
  )
}
