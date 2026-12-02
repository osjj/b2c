import type { AppLocale } from '@/i18n/routing'
import type { CategoryLike, CategorySeoContent } from '@/content/category-seo/types'
import { categorySeoPages as en } from '@/content/category-seo/en'
import { categorySeoPages as fr } from '@/content/category-seo/fr'
type ProductSignalMatcher = {
  label: string
  productType: RegExp
  feature?: RegExp
}

const gloveType = /\bgloves?\b/
const footwearType = /\b(?:shoes?|boots?|wellingtons?)\b/
const garmentType = /\b(?:coveralls?|overalls?|workwear|apparel|garments?|jackets?|shirts?|vests?|coats?|raincoats?|rain[-\s]*suits?|trousers?|pants|aprons?|hoods?)\b/
const eyewearType = /\b(?:glasses|goggles?|eyewear)\b/

// A feature and its product type must occur in the same name. Material names,
// model codes, or a feature on another product cannot establish a protection claim.
const signalMatchers: ProductSignalMatcher[] = [
  { label: 'Cut-resistant gloves', productType: gloveType, feature: /\b(?:cut[-\s]+resistant|anti[-\s]*cut)\b/ },
  { label: 'Nitrile gloves', productType: gloveType, feature: /\bnitrile\b/ },
  { label: 'Latex gloves', productType: gloveType, feature: /\blatex\b/ },
  { label: 'Welding gloves', productType: gloveType, feature: /\bweld(?:ing|er)\b/ },
  { label: 'Leather gloves', productType: gloveType, feature: /\b(?:cowhide|leather)\b/ },
  { label: 'Helmet styles', productType: /\b(?:helmets?|hard[-\s]*hats?)\b/ },
  { label: 'Bump caps', productType: /\bbump[-\s]*caps?\b/ },
  { label: 'Face shields', productType: /\bface[-\s]*shields?\b/ },
  { label: 'Earplug formats', productType: /\bear[-\s]*plugs?\b/ },
  { label: 'Earmuff formats', productType: /\bear[-\s]*muffs?\b/ },
  { label: 'Steel toe footwear', productType: footwearType, feature: /\bsteel[-\s]+toe\b/ },
  { label: 'Waterproof footwear', productType: footwearType, feature: /\bwaterproof\b/ },
  { label: 'Reflective or hi-vis garments', productType: garmentType, feature: /\b(?:reflective|hi[-\s]*vis|high[-\s]+visibility)\b/ },
  { label: 'Coverall styles', productType: /\bcoveralls?\b/ },
  { label: 'Flame-resistant or flame-retardant garments', productType: garmentType, feature: /\b(?:flame[-\s]+(?:resistant|retardant)|fire[-\s]+resistant)\b/ },
  { label: 'Disposable garments', productType: garmentType, feature: /\bdisposable\b/ },
  { label: 'Rainwear styles', productType: /\b(?:raincoats?|rain[-\s]*suits?|rainwear)\b/ },
  { label: 'Anti-fog eyewear', productType: eyewearType, feature: /\banti[-\s]*fog\b/ },
  { label: 'Goggle styles', productType: /\bgoggles?\b/ },
  { label: 'Glasses styles', productType: /\bglasses\b/ },
  { label: 'Respirator styles', productType: /\brespirators?\b/ },
]

function buildGenericMetaTitle(category: CategoryLike, parent?: CategoryLike | null) {
  if (parent) {
    return `${category.name} for ${parent.name}`
  }

  return `${category.name} Products`
}

function buildGenericMetaDescription(category: CategoryLike, parent?: CategoryLike | null) {
  if (parent) {
    return `Compare ${category.name} in our ${parent.name} range by intended use, fit, materials and compatibility. Review each model before requesting a quote.`
  }

  return `Compare ${category.name} by intended use, fit, materials and compatibility. Review individual product details or send a specification for an enquiry.`
}

function buildGenericContent(
  category: CategoryLike,
  parent?: CategoryLike | null,
): CategorySeoContent {
  const parentName = parent?.name ?? 'industrial PPE'

  return {
    metaTitle: buildGenericMetaTitle(category, parent),
    metaDescription: buildGenericMetaDescription(category, parent),
    eyebrow: parent ? `${parent.name} range` : 'Industrial PPE category',
    leadTitle: `Compare ${category.name} for your workplace requirements`,
    intro: [
      `Compare ${category.name} within the ${parentName} range by the task, intended users, and equipment it needs to work with.`,
      'Review the individual product specification, fit, materials, and care requirements. Confirm any required performance or documentation for the exact model before ordering.',
    ],
    guideTitle: `How to evaluate ${category.name}`,
    guideSteps: [
      `Start with the task, work environment, and protection requirement driving demand for ${category.name.toLowerCase()}.`,
      'Compare comfort, durability, and PPE compatibility rather than choosing on product image alone.',
      'Compare the relevant product family and review the details of each shortlisted model.',
      'Keep replenishment and cross-team standardization in mind when comparing product families.',
    ],
    applicationsTitle: `Where ${category.name} is commonly used`,
    applications: [
      'Construction and contracting',
      'Industrial maintenance',
      'Manufacturing operations',
      'Warehouse and logistics',
      'General workplace safety programs',
    ],
    differentiatorsTitle: `What buyers compare in ${category.name}`,
    differentiators: [
      'Protection level for the target hazard',
      'Comfort and shift-length wearability',
      'Compatibility with surrounding PPE',
      'Consistency for repeat purchasing',
    ],
    faqTitle: `${category.name} FAQ`,
    faqs: [
      {
        question: `How should buyers compare products in ${category.name}?`,
        answer:
          'Start with the real task and hazard, then compare fit, protection level, comfort, and catalog consistency across repeat purchasing cycles.',
      },
      {
        question: `What information should I include in a ${category.name} enquiry?`,
        answer:
          'Include the product name or reference, intended task, quantities, sizes or dimensions, delivery destination, and any model-specific performance or documentation requirements.',
      },
      {
        question: 'How should I check compatibility with other PPE?',
        answer:
          'Review the exact combination of products, including fit, attachments, and any manufacturer compatibility information. Check the combination with the intended users before approving a bulk order.',
      },
    ],
  }
}

const frenchSignals: ProductSignalMatcher[] = [
  { label: 'Gants anti-coupure', productType: /\bgants?\b/, feature: /anti[- ]?coupures?/ },
  { label: 'Gants en nitrile', productType: /\bgants?\b/, feature: /nitrile/ },
  { label: 'Gants en latex', productType: /\bgants?\b/, feature: /latex/ },
  { label: 'Gants de soudage', productType: /\bgants?\b/, feature: /soud(?:age|eur)/ },
  { label: 'Gants en cuir', productType: /\bgants?\b/, feature: /cuir/ },
  { label: 'Casques de chantier', productType: /casques? (?:de chantier|de sécurité)/ },
  { label: 'Écrans faciaux', productType: /(?:écrans? facia(?:l|ux)|visières?)/ },
  { label: 'Bouchons d’oreilles', productType: /bouchons? d['’]oreilles?/ },
  { label: 'Chaussures à embout en acier', productType: /(?:chaussures?|bottes?)/, feature: /embout (?:en |d['’])?acier/ },
  { label: 'Chaussures imperméables', productType: /(?:chaussures?|bottes?)/, feature: /imperméables?/ },
  { label: 'Vêtements haute visibilité (HV)', productType: /(?:vêtements?|gilets?|vestes?|pantalons?)/, feature: /(?:haute visibilité|réfléchissant)/ },
  { label: 'Lunettes antibuée', productType: /lunettes?/, feature: /anti[- ]?buée/ },
]

function buildFrenchCategoryContent(category: CategoryLike, parent?: CategoryLike | null): CategorySeoContent {
  const family = parent?.name || 'équipements de protection individuelle'
  return {
    metaTitle: category.name,
    metaDescription: category.description || `Comparez les modèles de la catégorie « ${category.name} » selon leur usage, leurs matériaux et les exigences de votre équipe.`,
    eyebrow: family,
    leadTitle: `Choisir parmi les modèles de la catégorie « ${category.name} »`,
    intro: [`Précisez la tâche, le risque et les conditions de travail. Comparez les références de la gamme « ${family} » et vérifiez les caractéristiques de chaque modèle.`],
    guideTitle: 'Préparer la sélection',
    guideSteps: ['Identifiez les risques, les utilisateurs et les conditions réelles du poste.', 'Vérifiez les matériaux, les tailles, les ajustements et la compatibilité avec les autres EPI.', 'Demandez les documents correspondant à la référence retenue avant de valider la commande.'],
    applicationsTitle: 'Informations à préciser', applications: ['Tâche et environnement', 'Fréquence et durée d’utilisation', 'Équipements portés simultanément'],
    differentiatorsTitle: 'Points à comparer', differentiators: ['Caractéristiques du modèle', 'Confort et ajustement', 'Conditionnement et disponibilité'],
    faqTitle: 'Questions fréquentes',
    faqs: [
      { question: 'Quelles informations joindre à une demande de devis ?', answer: 'Indiquez la référence, l’utilisation prévue, les quantités, les tailles, la destination et les documents exigés.' },
      { question: 'Comment vérifier la compatibilité des EPI ?', answer: 'Consultez les instructions des fabricants pour la combinaison prévue et vérifiez son ajustement auprès des utilisateurs.' },
    ],
  }
}

export function extractCatalogSignals(productNames: string[], locale: AppLocale = 'en'): string[] {
  const normalized = productNames.map((name) => name.toLowerCase().replace(/[‐‑‒–—]/g, '-'))

  return (locale === 'fr' ? frenchSignals : signalMatchers)
    .filter((matcher) =>
      normalized.some((name) => matcher.productType.test(name) && (!matcher.feature || matcher.feature.test(name))),
    )
    .map((matcher) => matcher.label)
    .slice(0, 6)
}


export function getCategorySeoContent(category: CategoryLike, parent?: CategoryLike | null, locale: AppLocale = 'en'): CategorySeoContent {
  return (locale === 'fr' ? fr : en)[category.slug] ?? (locale === 'fr' ? buildFrenchCategoryContent(category, parent) : buildGenericContent(category, parent))
}

export type { CategoryFaq, CategorySeoContent } from '@/content/category-seo/types'
