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

const HAND_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de protection des mains en gros",
  title: "Comparez les gants anti-coupure, nitrile, cuir et soudage en volume",
  description:
    "Découvrez nos gants anti-coupure HPPE, gants enduits nitrile lisse/mousse/sablé et gants de soudage en cuir avec options EN 388 et ANSI, impression de logo OEM et cartons multi-tailles.",
  highlights: ["Options coupure EN 388 et ANSI", "Nitrile · Cuir · HPPE", "Logo OEM et QMC par paliers"],
  href: '/categories/hand-protection',
  ctaLabel: "Voir les gants de travail en gros",
}

const FOOT_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de chaussures de sécurité en gros",
  title: "Comparez les chaussures S1P, bottes S3 et bottes de pluie en volume",
  description:
    "Découvrez nos chaussures de sécurité à embout acier ou composite, bottes cuir hydrofuges S3 et bottes PVC minières avec assortiments de pointures EU/US et marquage OEM.",
  highlights: ["S1P · S3 · PVC imperméable", "Assortiments de pointures EU/US", "Logo OEM et boîtes personnalisées"],
  href: '/categories/foot-protection',
  ctaLabel: "Voir les chaussures de sécurité en gros",
}

const HI_VIS_WORKWEAR_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue haute visibilité et vêtements de travail en gros",
  title: "Comparez les gilets, vestes et ensembles haute visibilité en volume",
  description:
    "Découvrez nos gilets ANSI/ISEA 107 classe 2/3 et EN ISO 20471, parkas imperméables 300D et tenues réfléchissantes avec logo personnalisé et cartons multi-tailles S–4XL.",
  highlights: ["Options ANSI 107 et EN 20471", "Logo personnalisé poitrine/dos", "QMC de gros tailles S–4XL"],
  href: '/categories/body-protection/hi-vis-workwear',
  ctaLabel: "Voir les vêtements haute visibilité en gros",
}

const RESPIRATORY_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de protection respiratoire en gros",
  title: "Comparez les demi-masques réutilisables, masques et filtres en volume",
  description:
    "Découvrez nos demi-masques en silicone ou TPE avec filtres particules coton et cartouches gaz/vapeurs pour poussières de silice, mines, peinture et maintenance chimique.",
  highlights: ["Formats réutilisables et jetables", "Cartons de filtres de rechange", "Documentation et QMC par paliers"],
  href: '/categories/respiratory-protection',
  ctaLabel: "Voir les appareils respiratoires en gros",
}

const EYE_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de protection des yeux et du visage en gros",
  title: "Comparez les lunettes antibuée, lunettes-masques et visières en volume",
  description:
    "Découvrez nos lunettes de sécurité ANSI Z87.1 et CE EN 166, lunettes-masques anti-poussière à ventilation indirecte et écrans faciaux montables sur casque avec logo OEM.",
  highlights: ["ANSI Z87.1 et CE EN 166", "Antibuée et étanchéité projections", "Logo OEM sur branches et QMC"],
  href: '/categories/eye-protection',
  ctaLabel: "Voir les protections oculaires en gros",
}

const FALL_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de protection antichute en gros",
  title: "Comparez les harnais complets EN 361 / ANSI Z359 et kits longes",
  description:
    "Découvrez nos harnais antichute 1 point et multipoints, longes doubles à absorbeur d’énergie et kits travaux en hauteur avec traçabilité par lot et sacs de transport OEM.",
  highlights: ["Options EN 361 et ANSI Z359", "Kits harnais + longe", "Traçabilité lot et QMC"],
  href: '/categories/fall-protection',
  ctaLabel: "Voir les équipements antichute en gros",
}

const HEARING_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue de protection auditive en gros",
  title: "Comparez les bouchons d’oreilles et serre-tête antibruit en volume",
  description:
    "Découvrez nos bouchons en mousse jetables, bouchons réutilisables à ailettes et casques antibruit pliables ou montables sur casque avec données d’atténuation par modèle.",
  highlights: ["Bouchons et serre-tête antibruit", "Compatibles casques de chantier", "Cartons export de gros"],
  href: '/categories/head-protection/hearing-protection',
  ctaLabel: "Voir les protections auditives en gros",
}

const WHOLESALE_PPE_CATALOG_CARD: BlogFeaturedCategoryCard = {
  eyebrow: "Catalogue global d’EPI en gros",
  title: "Regroupez vos commandes multi-catégories d’EPI en un seul envoi",
  description:
    "Approvisionnez casques, gants, bottes de sécurité, vêtements haute visibilité, respirateurs, lunettes et harnais auprès d’un seul fournisseur B2B avec options OEM et QMC par paliers.",
  highlights: ["EPI industriels de la tête aux pieds", "Consolidation conteneur", "Logo OEM et QMC par paliers"],
  href: '/products',
  ctaLabel: "Voir tout le catalogue EPI en gros",
}

export const commercialLinks: Record<string, BlogCommercialLinks> = {
  'ppe-sample-approval-pre-shipment-checklist': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Approvisionnement en EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection', label: "Casques de sécurité et de chantier en gros" },
      { href: '/categories/hand-protection', label: "Gants de travail industriels en gros" },
      { href: '/categories/foot-protection', label: "Chaussures et bottes de sécurité en gros" },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/s3-anti-static-waterproof-steel-toe-puncture-resistant',
        label: "Chaussures S3 imperméables à embout acier",
      },
      {
        href: '/products/hppe-cut-resistant-nitrile-palm-coated-anti-slip-work',
        label: "Gants anti-coupure HPPE enduits nitrile",
      },
    ],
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
    featuredCategory: HAND_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Gants de travail et de soudage en gros" },
      { href: '/categories/eye-protection', label: "Lunettes de sécurité et visières en gros" },
      { href: '/categories/body-protection', label: "Vêtements FR et de protection en gros" },
    ],
    products: [
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: "Gants de mécanicien anti-coupure A5 TPR",
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: "Demi-masque respiratoire antipoussière réutilisable",
      },
    ],
    cta: { href: '/quote', label: "Demander les options d’EPI pour la maintenance et la documentation des modèles" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/downloads/mining-ppe-rfq-worksheet.txt', label: "Fiche de demande de devis pour les EPI miniers" },
    ],
  },
  'mining-high-visibility-workwear-guide': {
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements et vestes haute visibilité en gros" },
      { href: '/categories/body-protection', label: "Vêtements de travail et combinaisons en gros" },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: "Gilet de sécurité réfléchissant pour le travail",
      },
      {
        href: '/products/250gsm-cotton-hi-vis-reflective-jacket-and-pants-workwear',
        label: "Ensemble veste et pantalon haute visibilité 250 g/m²",
      },
      {
        href: '/products/flame-retardant-reflective-worker-coveralls-for-mining',
        label: "Combinaisons réfléchissantes ignifugées pour mines",
      },
    ],
    cta: { href: '/quote', label: "Demander les options de vêtements de travail pour les mines et la documentation" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/blog/open-pit-vs-underground-mining-ppe', label: "Guide des EPI pour les travaux en surface et souterrains" },
    ],
  },
  'quarry-eye-face-protection-guide': {
    featuredCategory: EYE_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/eye-protection', label: "Protection des yeux et du visage en gros" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité en gros" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques anti-poussière en gros" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux industriels" },
    ],
    products: [
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: "Lunettes de sécurité antibuée EN166F",
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: "Lunettes-masques PC antibuée anti-poussière",
      },
      {
        href: '/products/clear-pc-full-face-shield-anti-impact-anti-splash',
        label: "Écran facial intégral transparent en polycarbonate",
      },
    ],
    cta: { href: '/quote', label: "Demander les options de protection des yeux et du visage pour les carrières" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/blog/mining-hearing-protection-guide', label: "Guide de la protection auditive dans les mines" },
    ],
  },
  'mining-work-gloves-maintenance-material-handling': {
    featuredCategory: HAND_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Gants de travail industriels en gros" },
      { href: '/categories/hand-protection/cut-resistant-gloves', label: "Gants anti-coupure en gros" },
      { href: '/categories/hand-protection/nitrile-coated-gloves', label: "Gants enduits nitrile en gros" },
      { href: '/categories/hand-protection/leather-work-gloves', label: "Gants de travail en cuir en gros" },
    ],
    products: [
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: "Gants de mécanicien anti-coupure A5 TPR",
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: "Gants de travail enduits nitrile bleu",
      },
      {
        href: '/products/heavy-duty-cowhide-leather-back-cotton-blend-work-gloves',
        label: "Gants de travail en cuir de vachette renforcés",
      },
    ],
    cta: { href: '/quote', label: "Demander des options de gants pour le secteur minier et leur documentation" },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: "Liste de contrôle des tâches minières" },
      { href: '/blog/mining-quarry-safety-boots-guide', label: "Guide des bottes de sécurité pour le secteur minier" },
    ],
  },
  'construction-gloves-selection-guide': {
    featuredCategory: HAND_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution complète d’EPI pour la construction",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Gants de travail industriels en gros" },
      {
        href: '/categories/hand-protection/cut-resistant-gloves',
        label: "Gants anti-coupure en gros",
      },
      {
        href: '/categories/hand-protection/nitrile-coated-gloves',
        label: "Gants enduits nitrile en gros",
      },
      {
        href: '/categories/hand-protection/leather-work-gloves',
        label: "Gants de travail en cuir en gros",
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
    featuredCategory: FOOT_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’approvisionnement en EPI pour la construction",
    },
    categories: [
      { href: '/categories/foot-protection', label: "Chaussures et bottes de sécurité en gros" },
      { href: '/categories/foot-protection/safety-shoes', label: "Chaussures de sécurité basses en gros" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité industrielles en gros" },
      {
        href: '/categories/foot-protection/safety-rain-boots',
        label: "Bottes de pluie de sécurité imperméables",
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’EPI en gros pour la construction",
    },
    categories: [
      { href: '/categories/hand-protection', label: "Gants de travail en gros" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité en gros" },
      { href: '/categories/head-protection', label: "Casques de sécurité en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
      { href: '/categories/fall-protection', label: "Protection antichute en gros" },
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution complète d’EPI pour la construction",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      { href: '/categories/eye-protection', label: "Protection oculaire en gros" },
      { href: '/categories/hand-protection', label: "Gants de travail en gros" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
      { href: '/categories/respiratory-protection', label: "Appareils respiratoires en gros" },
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’EPI pour la construction adaptée aux exigences de l’OSHA",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      { href: '/categories/eye-protection', label: "Protection oculaire en gros" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité en gros" },
      { href: '/categories/respiratory-protection', label: "Appareils respiratoires en gros" },
      { href: '/categories/fall-protection', label: "Protection antichute en gros" },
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
    featuredCategory: HEARING_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’EPI pour la construction avec protection auditive",
    },
    categories: [
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Bouchons et serre-tête antibruit en gros",
      },
      { href: '/categories/head-protection', label: "Casques de sécurité en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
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
    featuredCategory: RESPIRATORY_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: "EPI de protection respiratoire pour la démolition et la découpe du béton",
    },
    categories: [
      { href: '/categories/respiratory-protection', label: "Appareils respiratoires industriels en gros" },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: "Demi-masques réutilisables en gros",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques antibuée en gros" },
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
    featuredCategory: EYE_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: "EPI de protection des yeux et du visage pour les travaux très poussiéreux",
    },
    categories: [
      { href: '/categories/eye-protection', label: "Protection des yeux et du visage en gros" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité en gros" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques anti-poussière en gros" },
      { href: '/categories/head-protection/face-shields', label: "Écrans faciaux industriels" },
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
    featuredCategory: RESPIRATORY_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: "Solution d’EPI pour la démolition et la découpe du béton",
    },
    categories: [
      { href: '/categories/respiratory-protection', label: "Appareils respiratoires industriels en gros" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques antibuée en gros" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive en gros",
      },
      { href: '/categories/hand-protection/cut-resistant-gloves', label: "Gants anti-coupure en gros" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité industrielles en gros" },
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
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-road-and-bridge-construction-projects',
      label: "Solution d’EPI pour les travaux routiers et les chantiers extérieurs",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
      { href: '/categories/body-protection/safety-vests', label: "Gilets maille respirants en gros" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité ventilés en gros" },
      { href: '/categories/hand-protection/knit-gloves', label: "Gants tricotés légers en gros" },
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
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-heavy-equipment-operators-on-construction-sites',
      label: "Solution d’EPI pour les conducteurs d’engins lourds",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive en gros",
      },
      { href: '/categories/foot-protection/safety-shoes', label: "Chaussures de sécurité en gros" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité en gros" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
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
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-night-construction-and-low-visibility-work',
      label: "Solution d’EPI pour le travail de nuit et par faible visibilité",
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements et vestes haute visibilité en gros" },
      { href: '/categories/body-protection/safety-vests', label: "Gilets de sécurité logotés en gros" },
      { href: '/categories/body-protection/rainwear', label: "Vêtements de pluie réfléchissants industriels" },
      { href: '/categories/body-protection/work-coveralls', label: "Combinaisons de travail en gros" },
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution de kits d’EPI pour les entreprises de construction",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      { href: '/categories/eye-protection/safety-glasses', label: "Lunettes de sécurité en gros" },
      { href: '/categories/hand-protection', label: "Gants de travail en gros" },
      { href: '/categories/foot-protection/safety-shoes', label: "Chaussures de sécurité en gros" },
      { href: '/categories/body-protection/safety-vests', label: "Gilets de sécurité logotés en gros" },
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: "Solution d’approvisionnement en EPI en gros pour les entreprises de construction",
    },
    categories: [
      { href: '/categories/head-protection', label: "Casques de sécurité en gros" },
      { href: '/categories/eye-protection', label: "Protection oculaire en gros" },
      { href: '/categories/hand-protection', label: "Gants de travail en gros" },
      { href: '/categories/foot-protection', label: "Chaussures de sécurité en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
      { href: '/categories/fall-protection', label: "Protection antichute en gros" },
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
    featuredCategory: FOOT_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-road-and-bridge-construction-projects',
      label: "Solution d’EPI pour les travaux de génie civil",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité imperméables en gros" },
      { href: '/categories/hand-protection/latex-coated-gloves', label: "Gants adhérents latex en gros" },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques anti-poussière en gros" },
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
    featuredCategory: FALL_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-scaffolding-and-elevated-platforms',
      label: "Solution d’EPI pour les travaux sur échafaudage et en hauteur",
    },
    categories: [
      { href: '/categories/fall-protection', label: "Protection antichute en gros" },
      { href: '/categories/fall-protection/safety-harness', label: "Harnais antichute complets en gros" },
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité en gros" },
      { href: '/categories/hand-protection/leather-work-gloves', label: "Gants de travail en cuir en gros" },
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
    featuredCategory: HEARING_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Bouchons et serre-tête antibruit en gros",
      },
      { href: '/categories/head-protection', label: "Casques de sécurité en gros" },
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: "Demi-masques réutilisables en gros",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques anti-poussière en gros" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive en gros",
      },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité minières en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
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
    featuredCategory: RESPIRATORY_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      {
        href: '/categories/respiratory-protection',
        label: "Appareils respiratoires industriels en gros",
      },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: "Demi-masques réutilisables en gros",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques anti-poussière en gros" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive en gros",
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
    featuredCategory: FOOT_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/foot-protection', label: "Chaussures de sécurité en gros" },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité minières en gros" },
      {
        href: '/categories/foot-protection/safety-rain-boots',
        label: "Bottes de pluie de sécurité en gros",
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
      { href: '/categories/head-protection', label: "Casques de sécurité et de chantier en gros" },
      {
        href: '/categories/head-protection/safety-helmets',
        label: "Casques de sécurité industriels en gros",
      },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Casques antibruit et bouchons en gros",
      },
    ],
    products: [
      {
        href: '/products/industrial-white-fiberglass-frp-safety-helmet',
        label: "Casque de sécurité haute chaleur en fibre de verre FRP",
      },
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: "Casque de sécurité en ABS EN397",
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: "Casque de sécurité en PEHD avec jugulaire",
      },
    ],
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
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: "Solution d’EPI pour les mines et carrières",
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: "Casques de sécurité en gros" },
      {
        href: '/categories/respiratory-protection',
        label: "Appareils respiratoires industriels en gros",
      },
      { href: '/categories/eye-protection/safety-goggles', label: "Lunettes-masques anti-poussière en gros" },
      {
        href: '/categories/head-protection/hearing-protection',
        label: "Protection auditive en gros",
      },
      { href: '/categories/foot-protection/safety-boots', label: "Bottes de sécurité minières en gros" },
      { href: '/categories/body-protection/hi-vis-workwear', label: "Vêtements haute visibilité en gros" },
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
