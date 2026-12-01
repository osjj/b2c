import type { AppLocale } from "@/i18n/routing";
import { Category } from "@prisma/client";
import { getCategorySeoContent } from "@/lib/category-seo-content";

interface ProductForJsonLd {
  name: string;
  slug: string;
}

interface CategoryJsonLdProps {
  locale?: AppLocale;
  category: Category;
  products: ProductForJsonLd[];
  baseUrl: string;
  // Optional canonical path override — nested subcategory pages pass
  // `/categories/{parent}/{slug}` so JSON-LD matches the actual canonical
  // URL instead of the flat path that would 301-redirect.
  url?: string;
}

export function CategoryJsonLd({ category, products, baseUrl, url, locale = "en" }: CategoryJsonLdProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category.name,
    description: getCategorySeoContent(category, undefined, locale).heroDescription ?? category.description,
    url: url ?? `${baseUrl}/categories/${category.slug}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 10).map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: product.name,
        url: `${baseUrl}/products/${product.slug}`,
      })),
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
