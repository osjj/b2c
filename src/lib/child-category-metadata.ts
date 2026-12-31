import type { CategorySeoContent } from '@/content/category-seo/types'
import type { AppLocale } from '@/i18n/routing'

type PageMeta = Pick<CategorySeoContent, 'metaTitle' | 'metaDescription'>

// Initial translations copied these old defaults into the CMS.
// Ignore only those exact values, field by field, so future editorial overrides still win.
const legacyFrenchDefaults: Partial<Record<string, PageMeta>> = {
  'welding-gloves': {
    metaTitle: 'Gants de soudage en cuir contre la chaleur',
    metaDescription: 'Gants en cuir pour les opérations de soudage. Comparez la protection contre la chaleur et les étincelles selon les travaux à réaliser.',
  },
  'cut-resistant-gloves': {
    metaTitle: 'Gants anti-coupure pour la manutention',
    metaDescription: 'Choisissez des gants anti-coupure adaptés à la manipulation d’outils et de matériaux tranchants selon les tâches de votre équipe.',
  },
  'nitrile-coated-gloves': {
    metaTitle: 'Gants de travail enduits de nitrile',
    metaDescription: 'Gants de travail à enduction nitrile pour les tâches de manutention qui demandent une bonne adhérence et une résistance à l’abrasion.',
  },
  'safety-shoes': {
    metaTitle: 'Chaussures de sécurité basses avec embout',
    metaDescription: 'Chaussures de sécurité basses avec embout de protection des orteils et semelle anti-perforation. Comparez les modèles selon les risques du poste.',
  },
  'safety-boots': {
    metaTitle: 'Bottes de sécurité pour les sites industriels',
    metaDescription: 'Bottes de sécurité pour le travail sur les sites industriels. Comparez les modèles montant à la cheville et les modèles à mi-mollet.',
  },
  'safety-rain-boots': {
    metaTitle: 'Bottes de sécurité imperméables en PVC',
    metaDescription: 'Bottes de pluie de sécurité et bottes de type Wellington en PVC imperméable pour les équipes travaillant en milieu humide.',
  },
  'flame-resistant-coveralls': {
    metaTitle: 'Combinaisons résistantes aux flammes et antistatiques',
    metaDescription: 'Combinaisons de travail résistantes aux flammes et antistatiques pour les équipes de soudage, les sites miniers et les environnements industriels.',
  },
  'disposable-coveralls': {
    metaTitle: 'Combinaisons jetables pour l’hygiène industrielle',
    metaDescription: 'Combinaisons jetables pour les métiers de l’agroalimentaire et les postes soumis à des règles d’hygiène et de maîtrise de la contamination.',
  },
  'safety-harness': {
    metaTitle: 'Harnais antichute pour le travail en hauteur',
    metaDescription: 'Découvrez les harnais antichute pour les travaux de toiture, les interventions sur échafaudage et les autres postes de travail en hauteur.',
  },
  'safety-vests': {
    metaTitle: 'Gilets de sécurité réfléchissants pour le chantier',
    metaDescription: 'Choisissez des gilets de sécurité réfléchissants pour améliorer la visibilité des équipes lors de leurs déplacements et de leurs interventions sur site.',
  },
  'hi-vis-workwear': {
    metaTitle: 'Vêtements haute visibilité pour le travail',
    metaDescription: 'Vestes, pantalons réfléchissants et ensembles haute visibilité (HV) pour les équipes qui doivent rester visibles sur leur lieu de travail.',
  },
  'half-face-respirators': {
    metaTitle: 'Demi-masques respiratoires réutilisables',
    metaDescription: 'Demi-masques réutilisables pour les postes exposés aux poussières, aux gaz ou aux produits chimiques. Vérifiez les filtres adaptés à chaque risque.',
  },
}

const legacyDefaults: Partial<Record<AppLocale, Partial<Record<string, PageMeta>>>> = {
  fr: legacyFrenchDefaults,
  es: {
    'safety-rain-boots': {
      metaTitle: 'Botas de seguridad de PVC para la lluvia',
      metaDescription: 'Consulte botas impermeables de PVC tipo Wellington para el trabajo bajo la lluvia. Compare la altura de la caña y las opciones con puntera de acero.',
    },
  },
}

export function resolveChildCategoryMetadata(
  category: { slug: string; metaTitle: string | null; metaDescription: string | null },
  content: PageMeta,
  locale: AppLocale,
): PageMeta {
  const legacy = legacyDefaults[locale]?.[category.slug]
  const title = category.metaTitle?.trim()
  const description = category.metaDescription?.trim()
  return {
    metaTitle: title && title !== legacy?.metaTitle ? title : content.metaTitle,
    metaDescription: description && description !== legacy?.metaDescription ? description : content.metaDescription,
  }
}
