import type { AppLocale } from '@/i18n/routing'
import { prisma } from '@/lib/prisma'
import { RECOMMENDED_PPE_BLOCK_KEY } from '@/lib/solution-recommendations'

export const DEMOLITION_SOLUTION_SLUG = 'ppe-for-demolition-and-concrete-cutting-work'
export const DEMOLITION_KIT_SOURCE = 'demolition-crew-kit'
export const DEMOLITION_KIT_HREF = `/quote?source=${DEMOLITION_KIT_SOURCE}`

// The quote uses the active models selected by the editor for this solution.
export async function getDemolitionKitMessage(locale: AppLocale = 'en') {
  const published = {locale: 'fr', status: 'PUBLISHED' as const}
  const translationFilter = locale === 'fr' ? { translations: { some: published } } : {}
  const links = await prisma.solutionProductLink.findMany({
    where: {
      solution: { slug: DEMOLITION_SOLUTION_SLUG, isActive: true, ...translationFilter },
      blockKey: RECOMMENDED_PPE_BLOCK_KEY,
    },
    select: { productId: true },
    orderBy: { sort: 'asc' },
  })
  const products = await prisma.product.findMany({
    where: { id: { in: links.map((link) => link.productId) }, isActive: true, ...translationFilter },
    select: { id: true, name: true, sku: true, translations: { where: published, select: {name: true} } },
  })
  const lines = links.flatMap(({ productId }) => {
    const product = products.find((item) => item.id === productId)
    return product ? [`- ${locale === 'fr' ? product.translations[0].name : product.name}${product.sku ? ` (${product.sku})` : ''}: ${locale === 'fr' ? 'quantité / tailles' : 'quantity / sizes'}: ___`] : []
  })
  if (locale === 'fr') return [
    'Veuillez établir un devis pour les EPI de notre équipe de démolition.', ...lines,
    'Effectif et tâches : ___', 'Protections supplémentaires ou documents propres aux modèles : ___',
    'Pays et date de livraison souhaitée : ___',
  ].join('\n')
  return [
    'Please quote PPE for our demolition crew.',
    ...lines,
    'Crew size and tasks: ___',
    'Additional protection or model-specific documents required: ___',
    'Delivery country and required date: ___',
  ].join('\n')
}
