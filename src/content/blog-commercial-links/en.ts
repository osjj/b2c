import type { BlogFeaturedCategoryCard, BlogCommercialLinks } from '@/lib/blog-commercial-links'

const HEAD_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Head Protection Catalog',
  title: 'Compare FRP, ABS & HDPE Safety Helmets Factory-Direct',
  description:
    'Browse ANSI Z89.1 (Type I/II, Class C/G/E) and CE EN 397 construction hard hats with 6-point ratchet suspensions, OEM logo printing, role color-coding, and tiered bulk MOQ pricing.',
  highlights: ['FRP · ABS · HDPE', 'ANSI Z89.1 & CE EN 397', 'OEM Logo & Bulk MOQ'],
  href: '/categories/head-protection',
  ctaLabel: 'Browse Wholesale Safety Helmets',
}

const HAND_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Hand Protection Catalog',
  title: 'Source Cut-Resistant, Nitrile, Leather & Welding Gloves in Bulk',
  description:
    'Compare HPPE cut-resistant gloves, smooth/foam/sandy nitrile grip gloves, and cowhide leather welding gauntlets with EN 388 & ANSI options, OEM logo printing, and mixed size cartons.',
  highlights: ['EN 388 & ANSI Cut Options', 'Nitrile · Leather · HPPE', 'OEM Print & Bulk MOQ'],
  href: '/categories/hand-protection',
  ctaLabel: 'Browse Wholesale Work Gloves',
}

const FOOT_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Safety Footwear Catalog',
  title: 'Source EN ISO 20345 S1P/S3 Safety Shoes, Boots & Rain Boots',
  description:
    'Browse steel-toe and composite-toe safety shoes, water-resistant S3 leather work boots, and PVC mining rain boots with mixed EU/US size-run cartons and OEM branding.',
  highlights: ['S1P · S3 · Waterproof PVC', 'Mixed EU/US Size Runs', 'OEM Logo & Shoe Boxes'],
  href: '/categories/foot-protection',
  ctaLabel: 'Browse Wholesale Safety Footwear',
}

const HI_VIS_WORKWEAR_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Hi-Vis & Workwear Catalog',
  title: 'Source Bulk Reflective Safety Vests, Jackets & Hi-Vis Sets',
  description:
    'Compare ANSI/ISEA 107 Class 2/3 and EN ISO 20471 hi-vis vests, 300D waterproof parkas, and reflective uniform sets with custom logo printing and mixed S–4XL cartons.',
  highlights: ['ANSI 107 & EN 20471 Options', 'Custom Chest & Back Logo', 'Mixed S–4XL Bulk MOQ'],
  href: '/categories/body-protection/hi-vis-workwear',
  ctaLabel: 'Browse Wholesale Hi-Vis Workwear',
}

const RESPIRATORY_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Respiratory Protection Catalog',
  title: 'Source Reusable Half-Face Respirators, Dust Masks & Filters',
  description:
    'Browse silicone and TPE half-face respirators paired with particulate cotton filters and gas/vapor cartridges for construction silica dust, mining, painting, and chemical maintenance.',
  highlights: ['Reusable & Particulate Formats', 'Spare Filter Cartons', 'Model Filtration Docs & MOQ'],
  href: '/categories/respiratory-protection',
  ctaLabel: 'Browse Wholesale Respirators',
}

const EYE_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Eye & Face Protection Catalog',
  title: 'Source Anti-Fog Safety Glasses, Splash Goggles & Face Shields',
  description:
    'Compare ANSI Z87.1 and CE EN 166 open-frame safety glasses, dustproof indirect-vent goggles, and helmet-compatible face shields with OEM temple printing and bulk carton pricing.',
  highlights: ['ANSI Z87.1 & CE EN 166', 'Anti-Fog & Splash Seals', 'OEM Temple Logo & MOQ'],
  href: '/categories/eye-protection',
  ctaLabel: 'Browse Wholesale Eye & Face PPE',
}

const FALL_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Fall Protection Catalog',
  title: 'Source EN 361 & ANSI Z359 Full-Body Safety Harnesses & Lanyards',
  description:
    'Browse 1-point and multi-point full-body safety harnesses, twin-leg shock-absorbing lanyards, and pre-packed elevated-work kits with batch traceability and OEM storage bags.',
  highlights: ['EN 361 & ANSI Z359 Options', 'Harness + Lanyard Kits', 'Batch Labels & Bulk MOQ'],
  href: '/categories/fall-protection',
  ctaLabel: 'Browse Wholesale Fall Protection',
}

const HEARING_PROTECTION_CATEGORY_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'Wholesale Hearing Protection Catalog',
  title: 'Source Bulk Foam Earplugs, Corded Plugs & Helmet Earmuffs',
  description:
    'Compare disposable foam earplugs, reusable flanged earplugs, and folding or helmet-mounted noise-reduction earmuffs with model-specific attenuation data and export carton pricing.',
  highlights: ['Earplugs & Earmuffs', 'Helmet-Mount Compatible', 'Bulk Export Cartons'],
  href: '/categories/head-protection/hearing-protection',
  ctaLabel: 'Browse Wholesale Hearing PPE',
}

const WHOLESALE_PPE_CATALOG_CARD: BlogFeaturedCategoryCard = {
  eyebrow: 'One-Stop Wholesale PPE Catalog',
  title: 'Consolidate Multi-Category PPE Orders in One Bulk Shipment',
  description:
    'Source hard hats, work gloves, safety boots, hi-vis workwear, respirators, eyewear, and fall harnesses directly from one B2B PPE supplier with OEM logo options and tiered MOQs.',
  highlights: ['Head-to-Toe Industrial PPE', 'Consolidated Container Supply', 'OEM Logo & Tiered MOQ'],
  href: '/products',
  ctaLabel: 'Browse Full Wholesale PPE Catalog',
}

export const commercialLinks: Record<string, BlogCommercialLinks> = {
  'ppe-sample-approval-pre-shipment-checklist': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE sourcing',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Wholesale safety helmets & hard hats' },
      { href: '/categories/hand-protection', label: 'Wholesale industrial work gloves' },
      { href: '/categories/foot-protection', label: 'Wholesale safety shoes & work boots' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/s3-anti-static-waterproof-steel-toe-puncture-resistant',
        label: 'S3 waterproof steel-toe safety shoes',
      },
      {
        href: '/products/hppe-cut-resistant-nitrile-palm-coated-anti-slip-work',
        label: 'HPPE cut-resistant nitrile work gloves',
      },
    ],
    cta: { href: '/quote', label: 'Discuss PPE samples, model documents and packing' },
    resources: [
      {
        href: 'https://shop.laifappe.com/blog/ppe-sample-approval-pre-shipment-checklist/ppe-sample-approval-pre-shipment-checklist.txt',
        label: 'Download the blank approval and shipment checklist',
      },
      { href: '/blog/bulk-construction-ppe-procurement', label: 'Bulk PPE procurement guide' },
    ],
  },
  'mining-maintenance-welding-cutting-grinding-ppe': {
    featuredCategory: HAND_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/hand-protection', label: 'Wholesale work & welding gloves' },
      { href: '/categories/eye-protection', label: 'Wholesale safety glasses & face shields' },
      { href: '/categories/body-protection', label: 'Wholesale FR & protective workwear' },
    ],
    products: [
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: 'A5 cut-resistant TPR impact mechanic gloves',
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog dustproof safety glasses',
      },
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face dust respirator',
      },
    ],
    cta: { href: '/quote', label: 'Request maintenance PPE options and model documents' },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: 'Mining task checklist' },
      { href: '/downloads/mining-ppe-rfq-worksheet.txt', label: 'Mining PPE RFQ worksheet' },
    ],
  },
  'mining-high-visibility-workwear-guide': {
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear & jackets' },
      { href: '/categories/body-protection', label: 'Wholesale protective workwear & coveralls' },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
      {
        href: '/products/250gsm-cotton-hi-vis-reflective-jacket-and-pants-workwear',
        label: '250gsm cotton hi-vis reflective jacket and pants',
      },
      {
        href: '/products/flame-retardant-reflective-worker-coveralls-for-mining',
        label: 'Flame-retardant reflective mining coveralls',
      },
    ],
    cta: { href: '/quote', label: 'Request mining workwear options and documents' },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: 'Mining task checklist' },
      { href: '/blog/open-pit-vs-underground-mining-ppe', label: 'Surface and underground PPE guide' },
    ],
  },
  'quarry-eye-face-protection-guide': {
    featuredCategory: EYE_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/eye-protection', label: 'Wholesale eye & face protection PPE' },
      { href: '/categories/eye-protection/safety-glasses', label: 'Bulk safety glasses' },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk dust & splash goggles' },
      { href: '/categories/head-protection/face-shields', label: 'Industrial face shields' },
    ],
    products: [
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: 'Anti-fog dustproof PC safety goggles',
      },
      {
        href: '/products/clear-pc-full-face-shield-anti-impact-anti-splash',
        label: 'Clear PC full face shield',
      },
    ],
    cta: { href: '/quote', label: 'Request quarry eye and face protection options' },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: 'Mining task checklist' },
      { href: '/blog/mining-hearing-protection-guide', label: 'Mining hearing protection guide' },
    ],
  },
  'mining-work-gloves-maintenance-material-handling': {
    featuredCategory: HAND_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/hand-protection', label: 'Wholesale industrial work gloves' },
      { href: '/categories/hand-protection/cut-resistant-gloves', label: 'Wholesale cut-resistant gloves' },
      { href: '/categories/hand-protection/nitrile-coated-gloves', label: 'Bulk nitrile coated gloves' },
      { href: '/categories/hand-protection/leather-work-gloves', label: 'Bulk leather work gloves' },
    ],
    products: [
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: 'A5 cut-resistant TPR impact mechanic gloves',
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: 'Blue nitrile coated safety work gloves',
      },
      {
        href: '/products/heavy-duty-cowhide-leather-back-cotton-blend-work-gloves',
        label: 'Heavy-duty cowhide leather work gloves',
      },
    ],
    cta: { href: '/quote', label: 'Request mining glove options and documents' },
    resources: [
      { href: '/blog/mining-ppe-checklist-by-task', label: 'Mining task checklist' },
      { href: '/blog/mining-quarry-safety-boots-guide', label: 'Mining safety boots guide' },
    ],
  },
  'construction-gloves-selection-guide': {
    featuredCategory: HAND_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Complete construction PPE solution',
    },
    categories: [
      { href: '/categories/hand-protection', label: 'Wholesale industrial work gloves' },
      {
        href: '/categories/hand-protection/cut-resistant-gloves',
        label: 'Wholesale cut-resistant gloves',
      },
      {
        href: '/categories/hand-protection/nitrile-coated-gloves',
        label: 'Bulk nitrile coated gloves',
      },
      {
        href: '/categories/hand-protection/leather-work-gloves',
        label: 'Bulk leather work gloves',
      },
    ],
    products: [
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: 'A5 cut resistant mechanic gloves',
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: 'Nitrile coated safety work gloves',
      },
      {
        href: '/products/hppe-cut-resistant-nitrile-palm-coated-anti-slip-work',
        label: 'HPPE cut resistant nitrile gloves',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a bulk glove quote',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Size sheet',
      },
    ],
  },
  'construction-safety-footwear-guide': {
    featuredCategory: FOOT_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction PPE sourcing solution',
    },
    categories: [
      { href: '/categories/foot-protection', label: 'Wholesale safety shoes & boots' },
      { href: '/categories/foot-protection/safety-shoes', label: 'Bulk low-cut safety shoes' },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale industrial safety boots' },
      {
        href: '/categories/foot-protection/safety-rain-boots',
        label: 'Waterproof safety rain boots',
      },
    ],
    products: [
      {
        href: '/products/breathable-low-cut-safety-shoes-with-steel-toe',
        label: 'Breathable steel toe safety shoes',
      },
      {
        href: '/products/s3-anti-static-waterproof-steel-toe-puncture-resistant',
        label: 'S3 waterproof puncture resistant shoes',
      },
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: 'PVC steel toe safety rain boots',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a safety footwear quote',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Size sheet',
      },
    ],
  },
  'type-1-vs-type-2-hard-hats': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/head-protection/face-shields', label: 'Face shields' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'CE EN397 ANSI vented safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request Type I/II hard hat options',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat decoder',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'class-e-vs-class-g-vs-class-c-hard-hats': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/head-protection/face-shields', label: 'Face shields' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'CE EN397 ANSI vented safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request hard hat class options',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat decoder',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'vented-vs-non-vented-hard-hats-construction': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/head-protection/face-shields', label: 'Face shields' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'CE EN397 ANSI vented safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request vented/non-vented hard hat options',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat decoder',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'full-brim-vs-cap-style-hard-hats-construction': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/head-protection/face-shields', label: 'Face shields' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'CE EN397 ANSI vented safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request full brim/cap style hard hat options',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat decoder',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'hard-hat-color-codes-construction-sites': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/head-protection/face-shields', label: 'Face shields' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'CE EN397 ANSI vented safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request color-coded hard hat options',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat decoder',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'construction-hard-hat-types': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/head-protection/face-shields', label: 'Face shields' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'CE EN397 ANSI vented safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a hard hat quote',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'fiberglass-vs-abs-vs-hdpe-safety-helmets': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction head protection solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      {
        href: '/categories/head-protection/safety-helmets',
        label: 'Safety helmets',
      },
    ],
    products: [
      {
        href: '/products/industrial-white-fiberglass-frp-safety-helmet',
        label: 'Fiberglass FRP safety helmet',
      },
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN 397 ABS safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a helmet material quote',
    },
    resources: [
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat class decoder',
      },
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Standards sheet',
      },
    ],
  },
  'bulk-construction-ppe-procurement': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Bulk construction PPE solution',
    },
    categories: [
      { href: '/categories/hand-protection', label: 'Wholesale work gloves' },
      { href: '/categories/foot-protection', label: 'Wholesale safety footwear' },
      { href: '/categories/head-protection', label: 'Wholesale safety helmets' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
      { href: '/categories/fall-protection', label: 'Wholesale fall protection' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: 'Nitrile coated safety work gloves',
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: 'CE EN361 fall arrest harness',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a bulk PPE quote',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
    ],
  },
  'construction-ppe-checklist': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Complete construction PPE solution',
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      { href: '/categories/eye-protection', label: 'Wholesale eye & face PPE' },
      { href: '/categories/hand-protection', label: 'Wholesale work gloves' },
      { href: '/categories/foot-protection', label: 'Wholesale safety footwear' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
      { href: '/categories/respiratory-protection', label: 'Wholesale respirators' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
      {
        href: '/products/breathable-low-cut-safety-shoes-with-steel-toe',
        label: 'Breathable steel toe safety shoes',
      },
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face dust respirator',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Build a construction PPE kit',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Size sheet',
      },
    ],
  },
  'osha-ppe-requirements-construction': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'OSHA-ready construction PPE solution',
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      { href: '/categories/eye-protection', label: 'Wholesale eye & face PPE' },
      { href: '/categories/foot-protection', label: 'Wholesale safety footwear' },
      { href: '/categories/respiratory-protection', label: 'Wholesale respirators' },
      { href: '/categories/fall-protection', label: 'Wholesale fall protection' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: 'CE EN361 fall arrest harness',
      },
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face dust respirator',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request compliant PPE options',
    },
  },
  'construction-hearing-protection': {
    featuredCategory: HEARING_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction PPE solution with hearing protection',
    },
    categories: [
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale earplugs & earmuffs',
      },
      { href: '/categories/head-protection', label: 'Wholesale safety helmets' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
    ],
    products: [
      {
        href: '/products/3m-1100-earplugs-noise-reduction-hearing-protection',
        label: '3M 1100 noise reduction earplugs',
      },
      {
        href: '/products/bds-flanged-ear-plugs-orange-25-db-nrr-ansi-certified-slow',
        label: 'BDS flanged ear plugs',
      },
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: 'Adjustable noise reduction earmuffs',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a hearing PPE quote',
    },
  },
  'construction-respiratory-protection': {
    featuredCategory: RESPIRATORY_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: 'Respiratory PPE for demolition and concrete cutting',
    },
    categories: [
      { href: '/categories/respiratory-protection', label: 'Wholesale industrial respirators' },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: 'Bulk reusable half-face respirators',
      },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk anti-fog safety goggles' },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face dust respirator',
      },
      {
        href: '/products/half-face-chemical-respirator-with-safety-goggles',
        label: 'Half-face chemical respirator with goggles',
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: 'Anti-fog dustproof safety goggles',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a respirator quote',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Size sheet',
      },
    ],
  },
  'construction-eye-face-protection': {
    featuredCategory: EYE_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: 'Eye and face PPE for high-dust work',
    },
    categories: [
      { href: '/categories/eye-protection', label: 'Wholesale eye & face PPE' },
      { href: '/categories/eye-protection/safety-glasses', label: 'Bulk safety glasses' },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk dust & splash goggles' },
      { href: '/categories/head-protection/face-shields', label: 'Industrial face shields' },
    ],
    products: [
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
      {
        href: '/products/anti-fog-anti-scratch-transparent-safety-goggles',
        label: 'Anti-fog transparent safety goggles',
      },
      {
        href: '/products/clear-pc-full-face-shield-anti-impact-anti-splash',
        label: 'Clear PC full face shield',
      },
      {
        href: '/products/direct-adhesive-available-welding-helmet-flip-up-design',
        label: 'Flip-up welding helmet',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request eye and face PPE options',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Size sheet',
      },
    ],
  },
  'demolition-concrete-cutting-ppe-checklist': {
    featuredCategory: RESPIRATORY_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-demolition-and-concrete-cutting-work',
      label: 'Demolition and concrete cutting PPE solution',
    },
    categories: [
      { href: '/categories/respiratory-protection', label: 'Wholesale industrial respirators' },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk anti-fog safety goggles' },
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale hearing protection',
      },
      { href: '/categories/hand-protection/cut-resistant-gloves', label: 'Wholesale cut-resistant gloves' },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale industrial safety boots' },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face dust respirator',
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: 'Anti-fog dustproof safety goggles',
      },
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: 'Adjustable noise reduction earmuffs',
      },
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: 'A5 cut resistant mechanic gloves',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request a demolition PPE quote',
    },
  },
  'heat-stress-ppe-construction-workers': {
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-road-and-bridge-construction-projects',
      label: 'Road and outdoor construction PPE solution',
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
      { href: '/categories/body-protection/safety-vests', label: 'Bulk mesh safety vests' },
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale vented safety helmets' },
      { href: '/categories/hand-protection/knit-gloves', label: 'Bulk lightweight knit gloves' },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
      {
        href: '/products/250gsm-cotton-hi-vis-reflective-jacket-and-pants-workwear',
        label: 'Hi-vis reflective workwear set',
      },
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'Vented CE EN397 safety helmet',
      },
      {
        href: '/products/70g-thickened-cotton-knit-work-gloves-general-purpose',
        label: 'Cotton knit work gloves',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request hot-weather PPE options',
    },
  },
  'heavy-equipment-operator-ppe-checklist': {
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-heavy-equipment-operators-on-construction-sites',
      label: 'Heavy equipment operator PPE solution',
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale hearing protection',
      },
      { href: '/categories/foot-protection/safety-shoes', label: 'Wholesale safety shoes' },
      { href: '/categories/eye-protection/safety-glasses', label: 'Bulk safety glasses' },
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: 'Adjustable noise reduction earmuffs',
      },
      {
        href: '/products/breathable-low-cut-safety-shoes-with-steel-toe',
        label: 'Breathable steel toe safety shoes',
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request operator PPE kits',
    },
  },
  'high-visibility-clothing-construction': {
    featuredCategory: HI_VIS_WORKWEAR_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-night-construction-and-low-visibility-work',
      label: 'Night and low-visibility PPE solution',
    },
    categories: [
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear & jackets' },
      { href: '/categories/body-protection/safety-vests', label: 'Bulk custom logo safety vests' },
      { href: '/categories/body-protection/rainwear', label: 'Industrial reflective rainwear' },
      { href: '/categories/body-protection/work-coveralls', label: 'Bulk work coveralls' },
    ],
    products: [
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
      {
        href: '/products/250gsm-cotton-hi-vis-reflective-jacket-and-pants-workwear',
        label: 'Hi-vis reflective jacket and pants',
      },
      {
        href: '/products/yellow-pvc-polyester-waterproof-chemical-resistant',
        label: 'Yellow waterproof protective rainwear',
      },
      {
        href: '/products/flame-retardant-reflective-worker-coveralls-for-mining',
        label: 'Flame retardant reflective coveralls',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request hi-vis workwear pricing',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
    ],
  },
  'construction-safety-helmet-vs-hard-hat': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-scaffolding-and-elevated-platforms',
      label: 'Helmet PPE for elevated work',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Head protection' },
      { href: '/categories/head-protection/safety-helmets', label: 'Safety helmets' },
      { href: '/categories/fall-protection/safety-harness', label: 'Safety harnesses' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
      {
        href: '/products/ce-en397-abs-safety-helmet-with-switchable-vents-slotted',
        label: 'Vented ABS safety helmet',
      },
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: 'CE EN361 fall arrest harness',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Compare helmet options',
    },
  },
  'contractor-ppe-kit-checklist': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Construction contractor PPE kit solution',
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      { href: '/categories/eye-protection/safety-glasses', label: 'Bulk safety glasses' },
      { href: '/categories/hand-protection', label: 'Wholesale work gloves' },
      { href: '/categories/foot-protection/safety-shoes', label: 'Wholesale safety shoes' },
      { href: '/categories/body-protection/safety-vests', label: 'Bulk custom logo safety vests' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: 'Nitrile coated safety work gloves',
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Build contractor PPE kits',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
    ],
  },
  'contractor-ppe-supplier-bulk-checklist': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/construction-site-ppe-solution',
      label: 'Bulk contractor PPE sourcing solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Wholesale safety helmets' },
      { href: '/categories/eye-protection', label: 'Wholesale eye & face PPE' },
      { href: '/categories/hand-protection', label: 'Wholesale work gloves' },
      { href: '/categories/foot-protection', label: 'Wholesale safety footwear' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
      { href: '/categories/fall-protection', label: 'Wholesale fall protection' },
    ],
    products: [
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/en166f-anti-fog-anti-scratch-dustproof-safety-glasses',
        label: 'EN166F anti-fog safety glasses',
      },
      {
        href: '/products/blue-nitrile-coated-safety-work-gloves-n518',
        label: 'Nitrile coated safety work gloves',
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Compare bulk PPE suppliers',
    },
    resources: [
      {
        href: '/downloads/construction-ppe-rfq-template',
        label: 'RFQ template',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'Size and standards sheet',
      },
    ],
  },
  'trenching-excavation-ppe-checklist': {
    featuredCategory: FOOT_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-road-and-bridge-construction-projects',
      label: 'Civil construction PPE solution',
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale waterproof safety boots' },
      { href: '/categories/hand-protection/latex-coated-gloves', label: 'Bulk latex grip gloves' },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk dust goggles' },
    ],
    products: [
      {
        href: '/products/green-abs-vented-safety-helmet-ce-en397-ansi-ratchet-fit',
        label: 'Vented CE EN397 safety helmet',
      },
      {
        href: '/products/mens-reflective-safety-work-vest-v-neck-zipper-front',
        label: 'Reflective safety work vest',
      },
      {
        href: '/products/mens-mid-calf-waterproof-anti-slip-cushioned-work-boots',
        label: 'Waterproof anti-slip work boots',
      },
      {
        href: '/products/ce-en388-13g-polyester-cotton-latex-crinkle-anti-slip-work',
        label: 'Latex crinkle anti-slip work gloves',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request trenching PPE options',
    },
  },
  'scaffolding-ppe-checklist': {
    featuredCategory: FALL_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-for-scaffolding-and-elevated-platforms',
      label: 'Scaffolding and elevated work PPE solution',
    },
    categories: [
      { href: '/categories/fall-protection', label: 'Wholesale fall protection' },
      { href: '/categories/fall-protection/safety-harness', label: 'Wholesale safety harnesses' },
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale safety boots' },
      { href: '/categories/hand-protection/leather-work-gloves', label: 'Bulk leather work gloves' },
    ],
    products: [
      {
        href: '/products/ce-en-361-certified-yellow-black-polyester-webbing-fall',
        label: 'CE EN361 fall arrest harness',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
      {
        href: '/products/mens-mid-calf-waterproof-anti-slip-cushioned-work-boots',
        label: 'Waterproof anti-slip work boots',
      },
      {
        href: '/products/heavy-duty-cowhide-leather-back-cotton-blend-work-gloves',
        label: 'Heavy-duty cowhide work gloves',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request scaffolding PPE kits',
    },
  },
  'mining-hearing-protection-guide': {
    featuredCategory: HEARING_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale earplugs & earmuffs',
      },
      { href: '/categories/head-protection', label: 'Wholesale safety helmets' },
    ],
    products: [
      {
        href: '/products/red-adjustable-foldable-noise-reduction-earmuffs',
        label: 'Adjustable noise-reduction earmuffs',
      },
      {
        href: '/products/bds-flanged-ear-plugs-orange-25-db-nrr-ansi-certified-slow',
        label: 'Reusable corded flanged earplugs',
      },
      {
        href: '/products/3m-1100-earplugs-noise-reduction-hearing-protection',
        label: 'Disposable foam earplugs',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request mining hearing protection options',
    },
    resources: [
      {
        href: '/tools/ppe-calculator',
        label: 'PPE quantity calculator',
      },
    ],
  },
  'mining-ppe-checklist-by-task': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: 'Bulk half-face respirators',
      },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk dustproof goggles' },
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale hearing protection',
      },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale mining safety boots' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face respirator',
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: 'Anti-fog dustproof safety goggles',
      },
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: 'A5 impact mechanic gloves',
      },
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: 'Steel toe mining safety rain boots',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request task-based mining PPE options',
    },
  },
  'mining-silica-dust-controls-respirator-selection': {
    featuredCategory: RESPIRATORY_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      {
        href: '/categories/respiratory-protection',
        label: 'Wholesale industrial respirators',
      },
      {
        href: '/categories/respiratory-protection/half-face-respirators',
        label: 'Bulk reusable half-face respirators',
      },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk dustproof goggles' },
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale hearing protection',
      },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face respirator',
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: 'Anti-fog dustproof safety goggles',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request respirator documentation and options',
    },
  },
  'mining-quarry-safety-boots-guide': {
    featuredCategory: FOOT_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/foot-protection', label: 'Wholesale safety footwear' },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale mining safety boots' },
      {
        href: '/categories/foot-protection/safety-rain-boots',
        label: 'Bulk waterproof safety rain boots',
      },
    ],
    products: [
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: 'PVC steel toe safety rain boots',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request mining safety boot options',
    },
    resources: [
      {
        href: '/tools/size-guide',
        label: 'Safety boot size guide',
      },
      {
        href: '/downloads/ppe-size-standards-planning-sheet.xlsx',
        label: 'PPE size and standards planning sheet',
      },
    ],
  },
  'mining-safety-helmet-buyer-guide': {
    featuredCategory: HEAD_PROTECTION_CATEGORY_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/head-protection', label: 'Wholesale safety helmets & hard hats' },
      {
        href: '/categories/head-protection/safety-helmets',
        label: 'Bulk industrial safety helmets',
      },
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale helmet earmuffs & earplugs',
      },
    ],
    products: [
      {
        href: '/products/industrial-white-fiberglass-frp-safety-helmet',
        label: 'Fiberglass FRP high-heat safety helmet',
      },
      {
        href: '/products/en397-abs-safety-helmet-with-6-point-suspension',
        label: 'EN397 ABS safety helmet',
      },
      {
        href: '/products/hdpe-safety-helmet-with-chin-strap-slider-adjustable-6',
        label: 'HDPE safety helmet with chin strap',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request mining helmet and accessory options',
    },
    resources: [
      {
        href: '/tools/hard-hat-class-decoder',
        label: 'Hard hat class decoder',
      },
      {
        href: '/tools/ppe-calculator',
        label: 'PPE quantity calculator',
      },
    ],
  },
  'open-pit-vs-underground-mining-ppe': {
    featuredCategory: WHOLESALE_PPE_CATALOG_CARD,
    solution: {
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      label: 'Mining and quarrying PPE solution',
    },
    categories: [
      { href: '/categories/head-protection/safety-helmets', label: 'Wholesale safety helmets' },
      {
        href: '/categories/respiratory-protection',
        label: 'Wholesale industrial respirators',
      },
      { href: '/categories/eye-protection/safety-goggles', label: 'Bulk dustproof goggles' },
      {
        href: '/categories/head-protection/hearing-protection',
        label: 'Wholesale hearing protection',
      },
      { href: '/categories/foot-protection/safety-boots', label: 'Wholesale mining safety boots' },
      { href: '/categories/body-protection/hi-vis-workwear', label: 'Wholesale hi-vis workwear' },
    ],
    products: [
      {
        href: '/products/reusable-half-face-respirator-dual-filters-dust',
        label: 'Reusable half-face respirator',
      },
      {
        href: '/products/anti-fog-dustproof-pc-safety-goggles-for-construction',
        label: 'Anti-fog dustproof safety goggles',
      },
      {
        href: '/products/a5-cut-resistant-tpr-impact-mechanic-gloves-sandy-nitrile',
        label: 'A5 impact mechanic gloves',
      },
      {
        href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial',
        label: 'Steel toe mining safety rain boots',
      },
    ],
    cta: {
      href: '/quote',
      label: 'Request area-based mining PPE options',
    },
  },
}
