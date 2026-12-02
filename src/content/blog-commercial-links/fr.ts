import type { BlogFeaturedCategoryCard, BlogCommercialLinks } from '@/lib/blog-commercial-links'

const HEAD_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de protection de la tête pour la vente en gros",
  title: "Comparez les casques de sécurité en FRP, ABS et HDPE en direct d’usine",
  description:
    "Découvrez les casques de chantier ANSI Z89.1 (type I/II, classe C/G/E) et CE EN 397, avec coiffe à 6 points et réglage à molette, impression du logo OEM, code couleur par fonction et tarifs dégressifs pour les commandes en volume selon la QMC.",
  highlights: ["FRP · ABS · HDPE", "ANSI Z89.1 et CE EN 397", "Logo OEM et QMC pour les commandes en volume"],
  href: '/categories/head-protection',
  ctaLabel: "Voir les casques de sécurité vendus en gros",
}

export const commercialLinks: Record<string, BlogCommercialLinks> = {
  'ppe-sample-approval-pre-shipment-checklist': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Approvisionnement en EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection', label: "Options de protection de la tête" },
      { href: '/categories/hand-protection', label: "Options de protection des mains" },
      { href: '/categories/foot-protection', label: "Options de protection des pieds" },
    ],
    products: [],
    cta: { href: '/quote', label: "Échanger sur les échantillons d’EPI, la documentation des modèles et le conditionnement" },
    resources: [
      {
        href: 'https://shop.laifappe.com/blog/ppe-sample-approval-pre-shipment-checklist/ppe-sample-approval-pre-shipment-checklist.txt',
        label: "Télécharger la liste de contrôle vierge pour l’approbation et l’expédition",
      },
      { href: '/blog/bulk-construction-ppe-procurement', label: "Guide d’achat d’EPI en volume" },
    ],
  },
  'mining-maintenance-welding-cutting-grinding-ppe': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Options de protection des mains" },
      { href: '/categories/eye-protection', label: "Protection oculaire principale" },
      { href: '/categories/body-protection', label: "Options de vêtements de protection" },
    ],
    products: [],
    cta: { href: '/quote', label: "Demander les options d’EPI pour la maintenance et la documentation des modèles" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/downloads/mining-ppe-rfq-worksheet.txt', label: "Fiche de demande de devis pour les EPI miniers" },
    ],
  },
  'mining-high-visibility-workwear-guide': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/body-protection', label: "Options de vêtements de travail de protection" },
    ],
    products: [],
    cta: { href: '/quote', label: "Demander les options de vêtements de travail pour les mines et la documentation" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/blog/open-pit-vs-underground-mining-ppe', label: "Guide des EPI pour les travaux en surface et souterrains" },
    ],
  },
  'quarry-eye-face-protection-guide': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/eye-protection', label: "Protection oculaire" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [],
    cta: { href: '/quote', label: "Demander les options de protection des yeux et du visage pour les carrières" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/blog/mining-hearing-protection-guide', label: "Guide de la protection auditive dans les mines" },
    ],
  },
  'mining-work-gloves-maintenance-material-handling': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Protection des mains" },
      { href: '/categories/hand-protection/cut-resistant-gloves', label: "Options de gants anti-coupure" },
      { href: '/categories/hand-protection/nitrile-coated-gloves', label: "Options de gants enduits de nitrile" },
      { href: '/categories/hand-protection/leather-work-gloves', label: "Options de gants de travail en cuir" },
    ],
    products: [],
    cta: { href: '/quote', label: "Demander des options de gants pour le secteur minier et leur documentation" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/blog/mining-quarry-safety-boots-guide', label: "Guide des bottes de sécurité pour le secteur minier" },
    ],
  },
  'construction-gloves-selection-guide': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution complète d’EPI pour la construction",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Protection des mains" },
      {
        href: '/categories/hand-protection/cut-resistant-gloves',
        label: "Gants anti-coupure",
      },
      {
        href: '/categories/hand-protection/nitrile-coated-gloves',
        label: "Gants enduits de nitrile",
      },
      {
        href: '/categories/hand-protection/leather-work-gloves',
        label: "Gants de travail en cuir",
      },
    ],
    products: [
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: "Gants de mécanicien anti-coupure A5",
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: "Gants de travail de sécurité enduits de nitrile",
      },
      {
        href: '/products/hppe-cut-resistant-nitrile-palm-coated-anti-slip-work',
        label: "Gants anti-coupure en HPPE et nitrile",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour des gants en gros",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des tailles",
      },
    ],
  },
  'construction-safety-footwear-guide': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’approvisionnement en EPI pour la construction",
    },
    categories: [
      { href: '/categories/foot-protection', label: "Protection des pieds" },
      { href: '/categories/foot-protection/safety-shoes', label: "Chaussures de sécurité" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
      {
        href: '/categories/foot-protection/safety-rain-boots',
        label: "Bottes de pluie de sécurité",
      },
    ],
    products: [
      {
        href: '/products/breathable-low-cut-safety-shoes-with-steel-toe',
        label: "Chaussures de sécurité respirantes à embout en acier",
      },
      {
        href: '/products/s3-anti-static-waterproof-steel-toe-puncture-resistant',
        label: "Chaussures S3 imperméables et résistantes à la perforation",
      },
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: "Bottes de pluie de sécurité en PVC à embout en acier",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour des chaussures de sécurité",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des tailles",
      },
    ],
  },
  'type-1-vs-type-2-hard-hats': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397 ANSI",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options de casques de chantier de type I/II",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide de lecture des marquages des casques de chantier",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'class-e-vs-class-g-vs-class-c-hard-hats': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397 ANSI",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander les classes de casques de chantier disponibles",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide de lecture des marquages des casques de chantier",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'vented-vs-non-vented-hard-hats-construction': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397 ANSI",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options de casques de chantier ventilés ou non ventilés",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide de lecture des marquages des casques de chantier",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'full-brim-vs-cap-style-hard-hats-construction': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397 ANSI",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options de casques de chantier à bord intégral ou à visière",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide de lecture des marquages des casques de chantier",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'hard-hat-color-codes-construction-sites': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397 ANSI",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options de casques de chantier avec code couleur",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide de lecture des marquages des casques de chantier",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'construction-hard-hat-types': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397 ANSI",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour des casques de chantier",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'fiberglass-vs-abs-vs-hdpe-safety-helmets': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de protection de la tête pour la construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      {
        href: '/categories/head-protection/safety-helmets',
        label: "Casques de sécurité",
      },
    ],
    products: [
      {
        href: '/products/industrial-white-fiberglass-frp-safety-helmet',
        label: "Casque de sécurité en plastique renforcé de fibres de verre (FRP)",
      },
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN 397",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis selon le matériau du casque",
    },
    resources: [
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide des classes de casques de chantier",
      },
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des normes",
      },
    ],
  },
  'bulk-construction-ppe-procurement': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’EPI en gros pour la construction",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Gants de travail" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité" },
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/fall-protection', label: "Protection antichute" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: "Gants de travail de sécurité enduits de nitrile",
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: "Harnais antichute CE EN361",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour des EPI en gros",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
    ],
  },
  'construction-ppe-checklist': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution complète d’EPI pour la construction",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/eye-protection', label: "Protection oculaire" },
      { href: '/categories/hand-protection', label: "Gants de travail" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/respiratory-protection', label: "Protection respiratoire" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/breathable-low-cut-safety-shoes-with-steel-toe',
        label: "Chaussures de sécurité respirantes à embout en acier",
      },
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire antipoussière réutilisable",
      },
    ],
    cta: {
      href: '/quote',
      label: "Composer un kit d’EPI pour la construction",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des tailles",
      },
    ],
  },
  'osha-ppe-requirements-construction': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’EPI pour la construction adaptée aux exigences de l’OSHA",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/eye-protection', label: "Protection oculaire" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité" },
      { href: '/categories/respiratory-protection', label: "Protection respiratoire" },
      { href: '/categories/fall-protection', label: "Protection antichute" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: "Harnais antichute CE EN361",
      },
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire antipoussière réutilisable",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options d’EPI conformes",
    },
  },
  'construction-hearing-protection': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’EPI pour la construction avec protection auditive",
    },
    categories: [
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
    ],
    products: [
      {
        href: '/products/3m-1100-earplugs-noise-reduction-hearing-protection',
        label: "Bouchons d’oreille antibruit 3M 1100",
      },
      {
        href: '/products/bds-flanged-ear-plugs-orange-25-db-nrr-ansi-certified-slow',
        label: "Bouchons d’oreille à ailettes BDS",
      },
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: "Serre-tête antibruit réglable",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour des EPI de protection auditive",
    },
  },
  'construction-respiratory-protection': {
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: "EPI de protection respiratoire pour la démolition et la découpe du béton",
    },
    categories: [
      { href: '/categories/respiratory-protection', label: "Protection respiratoire" },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: "Demi-masques respiratoires",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire antipoussière réutilisable",
      },
      {
        href: '/products/half-face-chemical-respirator-with-safety-goggles',
        label: "Demi-masque respiratoire contre les risques chimiques avec lunettes-masques",
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: "Lunettes-masques de sécurité antibuée étanches à la poussière",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour un appareil de protection respiratoire",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des tailles",
      },
    ],
  },
  'construction-eye-face-protection': {
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: "EPI de protection des yeux et du visage pour les travaux très poussiéreux",
    },
    categories: [
      { href: '/categories/eye-protection', label: "Protection oculaire" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux" },
    ],
    products: [
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/anti-fog-anti-scratch-transparent-safety-goggles',
        label: "Lunettes-masques de sécurité transparentes antibuée",
      },
      {
        href: '/products/clear-pc-full-face-shield-anti-impact-anti-splash',
        label: "Écran facial intégral transparent en polycarbonate (PC)",
      },
      {
        href: '/products/direct-adhesive-available-welding-helmet-flip-up-design',
        label: "Casque de soudage relevable",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options d’EPI pour les yeux et le visage",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des tailles",
      },
    ],
  },
  'demolition-concrete-cutting-ppe-checklist': {
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: "Solution d’EPI pour la démolition et la découpe du béton",
    },
    categories: [
      { href: '/categories/respiratory-protection', label: "Protection respiratoire" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
      { href: '/categories/hand-protection/cut-resistant-gloves', label: "Gants anti-coupure" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire antipoussière réutilisable",
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: "Lunettes-masques de sécurité antibuée étanches à la poussière",
      },
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: "Serre-tête antibruit réglable",
      },
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: "Gants de mécanicien anti-coupure A5",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander un devis pour les EPI de démolition",
    },
  },
  'heat-stress-ppe-construction-workers': {
    solution: {
      href: '/solutions/ppe-for-road-and-bridge-construction-projects',
      label: "Solution d’EPI pour les travaux routiers et les chantiers extérieurs",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/body-protection/safety-vests', label: "Gilets de sécurité" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/hand-protection/knit-gloves', label: "Gants légers" },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
      {
        href: '/products/250gsm-cotton-hi-vis-reflective-jacket-and-pants-workwear',
        label: "Ensemble de vêtements de travail réfléchissants haute visibilité (HV)",
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397",
      },
      {
        href: '/products/70g-thickened-cotton-knit-work-gloves-general-purpose',
        label: "Gants de travail en tricot de coton",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options d’EPI pour le travail par temps chaud",
    },
  },
  'heavy-equipment-operator-ppe-checklist': {
    solution: {
      href: '/solutions/ppe-for-heavy-equipment-operators-on-construction-sites',
      label: "Solution d’EPI pour les conducteurs d’engins lourds",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
      { href: '/categories/foot-protection/safety-shoes', label: "Chaussures de sécurité" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: "Serre-tête antibruit réglable",
      },
      {
        href: '/products/breathable-low-cut-safety-shoes-with-steel-toe',
        label: "Chaussures de sécurité respirantes à embout en acier",
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des kits d’EPI pour les conducteurs d’engins",
    },
  },
  'high-visibility-clothing-construction': {
    solution: {
      href: '/solutions/ppe-for-night-construction-and-low-visibility-work',
      label: "Solution d’EPI pour le travail de nuit et par faible visibilité",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/body-protection/safety-vests', label: "Gilets de sécurité" },
      { href: '/categories/body-protection/rainwear', label: "Vêtements de pluie réfléchissants" },
      { href: '/categories/body-protection/work-coveralls', label: "Combinaisons de travail" },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
      {
        href: '/products/250gsm-cotton-hi-vis-reflective-jacket-and-pants-workwear',
        label: "Veste et pantalon réfléchissants haute visibilité (HV)",
      },
      {
        href: '/products/yellow-pvc-polyester-waterproof-chemical-resistant',
        label: "Vêtements de protection jaunes et imperméables contre la pluie",
      },
      {
        href: '/products/flame-retardant-reflective-worker-coveralls-for-mining',
        label: "Combinaisons réfléchissantes ignifugées",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander les tarifs des vêtements de travail haute visibilité (HV)",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
    ],
  },
  'construction-safety-helmet-vs-hard-hat': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-scaffolding-and-elevated-platforms',
      label: "Casques de protection pour le travail en hauteur",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/fall-protection/safety-harness', label: "Harnais de sécurité" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
      {
        href: '/products/ce-en397-abs-safety-helmet-with-switchable-vents-slotted',
        label: "Casque de sécurité ventilé en ABS",
      },
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: "Harnais antichute CE EN361",
      },
    ],
    cta: {
      href: '/quote',
      label: "Comparer les options de casques",
    },
  },
  'contractor-ppe-kit-checklist': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de kits d’EPI pour les entreprises de construction",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité" },
      { href: '/categories/hand-protection', label: "Gants de travail" },
      { href: '/categories/foot-protection/safety-shoes', label: "Chaussures de sécurité" },
      { href: '/categories/body-protection/safety-vests', label: "Gilets de sécurité" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: "Gants de travail de sécurité enduits de nitrile",
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
    ],
    cta: {
      href: '/quote',
      label: "Composer des kits d’EPI pour les entreprises de construction",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
    ],
  },
  'contractor-ppe-supplier-bulk-checklist': {
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’approvisionnement en EPI en gros pour les entreprises de construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      { href: '/categories/eye-protection', label: "Protection oculaire" },
      { href: '/categories/hand-protection', label: "Gants de travail" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/fall-protection', label: "Protection antichute" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: "Gants de travail de sécurité enduits de nitrile",
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
    ],
    cta: {
      href: '/quote',
      label: "Comparer les fournisseurs d’EPI en gros",
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: "Modèle de demande de devis",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche des tailles et des normes",
      },
    ],
  },
  'trenching-excavation-ppe-checklist': {
    solution: {
      href: '/solutions/ppe-for-road-and-bridge-construction-projects',
      label: "Solution d’EPI pour les travaux de génie civil",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
      { href: '/categories/hand-protection/latex-coated-gloves', label: "Gants adhérents" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
    ],
    products: [
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: "Casque de sécurité ventilé CE EN397",
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
      {
        href: '/products/mens-mid-calf-waterproof-anti-slip-cushioned-work-boots',
        label: "Bottes de travail imperméables et antidérapantes",
      },
      {
        href: '/products/ce-en388-13g-polyester-cotton-latex-crinkle-anti-slip-work',
        label: "Gants de travail antidérapants en latex gaufré",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options d’EPI pour les travaux en tranchée",
    },
  },
  'scaffolding-ppe-checklist': {
    solution: {
      href: '/solutions/ppe-for-scaffolding-and-elevated-platforms',
      label: "Solution d’EPI pour les travaux sur échafaudage et en hauteur",
    },
    categories: [
      { href: '/categories/fall-protection', label: "Protection antichute" },
      { href: '/categories/fall-protection/safety-harness', label: "Harnais de sécurité" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
      { href: '/categories/hand-protection/leather-work-gloves', label: "Gants de travail" },
    ],
    products: [
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: "Harnais antichute CE EN361",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
      {
        href: '/products/mens-mid-calf-waterproof-anti-slip-cushioned-work-boots',
        label: "Bottes de travail imperméables et antidérapantes",
      },
      {
        href: '/products/heavy-duty-cowhide-leather-back-cotton-blend-work-gloves',
        label: "Gants de travail en cuir de vachette pour usage intensif",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des kits d’EPI pour les travaux sur échafaudage",
    },
  },
  'mining-hearing-protection-guide': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
      { href: '/categories/head-protection', label: "Protection de la tête" },
    ],
    products: [
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: "Casque antibruit réglable",
      },
      {
        href: '/products/bds-flanged-ear-plugs-orange-25-db-nrr-ansi-certified-slow',
        label: "Bouchons d’oreille réutilisables à ailettes avec cordon",
      },
      {
        href: '/products/3m-1100-earplugs-noise-reduction-hearing-protection',
        label: "Bouchons d’oreille jetables en mousse",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options de protection auditive pour les travaux miniers",
    },
    resources: [
      {
        href: '/tools/ppe-calculator',
        label: "Calculateur de quantités d’EPI",
      },
    ],
  },
  'mining-ppe-checklist-by-task': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: "Demi-masques respiratoires",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire réutilisable",
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: "Lunettes-masques de sécurité antibuée étanches à la poussière",
      },
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: "Gants de mécanicien A5 avec protection contre les chocs",
      },
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: "Bottes de sécurité de pluie pour les mines, à embout en acier",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options d’EPI selon les tâches minières",
    },
  },
  'mining-silica-dust-controls-respirator-selection': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      {
        href: '/categories/respiratory-protection',
        label: "Protection respiratoire",
      },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: "Demi-masques respiratoires",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire réutilisable",
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: "Lunettes-masques de sécurité antibuée étanches à la poussière",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander la documentation et les options de protection respiratoire",
    },
  },
  'mining-quarry-safety-boots-guide': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/foot-protection', label: "Protection des pieds" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
      {
        href: '/categories/foot-protection/safety-rain-boots',
        label: "Bottes de pluie de sécurité",
      },
    ],
    products: [
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: "Bottes de pluie de sécurité en PVC à embout en acier",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options de bottes de sécurité pour les mines",
    },
    resources: [
      {
        href: '/tools/size-guide',
        label: "Guide des tailles des bottes de sécurité",
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: "Fiche de planification des tailles et des normes des EPI",
      },
    ],
  },
  'mining-safety-helmet-buyer-guide': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection', label: "Protection de la tête" },
      {
        href: '/categories/head-protection/safety-helmets',
        label: "Casques de sécurité",
      },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
    ],
    products: [],
    cta: {
      href: '/quote',
      label: "Demander des options de casques et d’accessoires pour les mines",
    },
    resources: [
      {
        href: '/tools/hard-hat-class-decoder',
        label: "Guide des classes de casques de chantier",
      },
      {
        href: '/tools/ppe-calculator',
        label: "Calculateur de quantités d’EPI",
      },
    ],
  },
  'open-pit-vs-underground-mining-ppe': {
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité" },
      {
        href: '/categories/respiratory-protection',
        label: "Protection respiratoire",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques de sécurité" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive",
      },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité (HV)" },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire réutilisable",
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: "Lunettes-masques de sécurité antibuée étanches à la poussière",
      },
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: "Gants de mécanicien A5 avec protection contre les chocs",
      },
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: "Bottes de sécurité de pluie pour les mines, à embout en acier",
      },
    ],
    cta: {
      href: '/quote',
      label: "Demander des options d’EPI selon les zones de travail en mine",
    },
  },
}
