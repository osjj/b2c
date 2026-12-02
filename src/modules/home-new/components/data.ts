import type { CopyTranslator } from '@/i18n/messages'
export const ASSET_BASE = "/newpage/xuanchuan"

const factoryTourAssetUrls = {
  canku03: "https://shop.laifappe.com/homepage/canku03-0c1e6a89a0.webp",
  chhuangfan2: "https://shop.laifappe.com/homepage/chhuangfan2-3cbf471e74.webp",
  chuangfang: "https://shop.laifappe.com/homepage/chuangfang-8d0a76be41.webp",
  chuangfang3: "https://shop.laifappe.com/homepage/chuangfang3-5f1535734d.webp",
  officeTeam02: "https://shop.laifappe.com/homepage/office-team02-7d7151ec94.webp",
} as const

export type CategoryCard = {
  slug: string
  name: string
  preferredSubcategories?: readonly string[]
}

export const getProtectionCards = (t: CopyTranslator<'Home'>): CategoryCard[] => ([
  {
    slug: "hand-protection",
    name: t('handProtection'),
    preferredSubcategories: ["cut-resistant-gloves", "welding-gloves", "nitrile-coated-gloves"],
  },
  {
    slug: "foot-protection",
    name: t('footProtection'),
  },
  {
    slug: "head-protection",
    name: t('headProtection'),
    preferredSubcategories: ["safety-helmets", "bump-caps", "hearing-protection"],
  },
  {
    slug: "body-protection",
    name: t('bodyProtection'),
    preferredSubcategories: ["hi-vis-workwear", "rainwear", "general-workwear"],
  },
  {
    slug: "eye-protection",
    name: t('eyeProtection'),
    preferredSubcategories: ["safety-glasses", "safety-goggles", "face-shields"],
  },
  {
    slug: "respiratory-protection",
    name: t('respiratory'),
  },
  {
    slug: "fall-protection",
    name: t('fallProtection'),
  },
])

export type ProductCard = {
  tag: string
  image: string
  alt: string
  standard: string
  name: string
  price: string
}

export const featuredProducts: ProductCard[] = [
  {
    tag: "N518",
    image: "https://shop.laifappe.com/products/1768788267415-92ot6n.webp",
    alt: "Nitrile-coated safety work gloves",
    standard: "EN388 4121X",
    name: "Blue nitrile-coated safety work gloves",
    price: "From $2.00",
  },
  {
    tag: "WG-08",
    image: "https://shop.laifappe.com/products/1769917430784-uk0l1k.webp",
    alt: "Cowhide split leather welding gloves",
    standard: "EN388 4X43D",
    name: "Heavy-duty cowhide split leather welding gloves",
    price: "From $1.80",
  },
  {
    tag: "FRP-01",
    image: "https://shop.laifappe.com/products/1768835454170-5gbnjn.webp",
    alt: "Industrial FRP safety helmet",
    standard: "CE EN397",
    name: "Industrial FRP safety helmet, white",
    price: "From $24.99",
  },
  {
    tag: "EP-01",
    image: "https://shop.laifappe.com/products/1775991463161-0-mb86vn.webp",
    alt: "Anti-fog safety glasses",
    standard: "EN166",
    name: "Anti-fog dustproof safety glasses",
    price: "Ask Quote",
  },
  {
    tag: "SF-22",
    image: "https://shop.laifappe.com/products/1769958520632-qoa0ws.webp",
    alt: "Steel-toe breathable safety shoes",
    standard: "CE EN ISO 20345",
    name: "Steel-toe low-cut breathable safety shoes",
    price: "From $15.00",
  },
]

export type CatalogProofProduct = {
  image: string
  certification: string
  name: string
}

export const getCatalogProofProducts = (t: CopyTranslator<'Home'>): CatalogProofProduct[] => ([
  {
    image: "https://shop.laifappe.com/products/1768788267415-92ot6n.webp",
    certification: "EN 388",
    name: t('nitrileCoatedWorkGloves'),
  },
  {
    image: "https://shop.laifappe.com/products/1775980746266-0-5jol54.webp",
    certification: "CE EN397",
    name: t('ventedAbsSafetyHelmet'),
  },
  {
    image: "/homepage/hero-safety-shoes.webp",
    certification: "EN ISO 20345",
    name: t('steelToeSafetyShoes'),
  },
  {
    image: "https://shop.laifappe.com/products/1775991463161-0-mb86vn.webp",
    certification: "EN 166",
    name: t('antiFogSafetyGlasses'),
  },
  {
    image: "https://shop.laifappe.com/products/1769917430784-uk0l1k.webp",
    certification: "EN 407",
    name: t('leatherWeldingGloves'),
  },
  {
    image: "https://shop.laifappe.com/products/1768835454170-5gbnjn.webp",
    certification: "ANSI / ISEA",
    name: t('industrialFrpHelmet'),
  },
])

export const industries = [
  {
    href: "/solutions/construction-site-ppe-solution",
    name: "Construction",
    image: "/company/f1.webp",
    tags: ["HARD HATS", "SAFETY BOOTS", "HI-VIS"],
  },
  {
    href: "/solutions/ppe-for-oil-and-gas-field-operations",
    name: "Oil & Gas",
    image: "/company/f2.webp",
  },
  {
    href: "/solutions/ppe-required-in-manufacturing-plants",
    name: "Manufacturing",
    image: "/company/f3.webp",
  },
  {
    href: "/solutions/ppe-for-warehouse-and-logistics-workers",
    name: "Logistics",
    image: "https://shop.laifappe.com/products/1768642403918-6mu9pc.webp",
  },
  {
    href: "/solutions/ppe-for-electrical-maintenance-and-installation",
    name: "Electrical",
    image: "/company/hero-manufacturing.webp",
  },
]

export const getFacilityImages = (t: CopyTranslator<'Home'>) => ([
  {
    image: "https://shop.laifappe.com/homepage/hero01-e2ec99111d.webp",
    alt: t('laifappeProductionLine'),
    tag: t('productionLineTag'),
    caption: t('sevenActiveLinesFoshan2025'),
    tall: true,
  },
  {
    image: "https://shop.laifappe.com/homepage/hero02-2a99dcb0f1.webp",
    alt: t('qualityControlStation'),
    tag: t('qualityLabTag'),
    caption: t('batchTestingBeforeShipment'),
  },
  {
    image: "https://shop.laifappe.com/homepage/hero03-f50b7e747b.webp",
    alt: t('manufacturingEquipment'),
    tag: t('equipmentTag'),
    caption: t('precisionManufacturing'),
  },
  {
    image: "https://shop.laifappe.com/homepage/canku02-5cbd18a7cb.webp",
    alt: t('warehouseInventory'),
    tag: t('warehouseTag'),
    caption: t('readyToShipInventory'),
  },
])

export const getFactoryTourImages = (t: CopyTranslator<'Home'>) => ([
  {
    src: factoryTourAssetUrls.chuangfang,
    alt: t('laifappeFactoryBuildingExterior'),
    title: t('factoryBuilding'),
  },
  {
    src: factoryTourAssetUrls.chhuangfan2,
    alt: t('laifappeFactoryEntranceWithCompanySignage'),
    title: t('factoryEntrance'),
  },
  {
    src: factoryTourAssetUrls.chuangfang3,
    alt: t('laifappeFactoryExteriorAndLoadingArea'),
    title: t('factoryExterior'),
  },
  {
    src: factoryTourAssetUrls.officeTeam02,
    alt: t('laifappeOfficeTeamWorkspace'),
    title: t('officeTeam'),
  },
  {
    src: factoryTourAssetUrls.canku03,
    alt: t('laifappeWarehouseStorageArea'),
    title: t('warehouse'),
  },
])

export const getTestimonials = (t: CopyTranslator<'Home'>) => ([
  {
    quote:
      t('weVeBeenSourcingPpeFromLaifappeFor5Years'),
    name: t('michaelChen'),
    role: t('procurementDirector'),
    logo: t('buildcorp'),
  },
  {
    quote:
      t('weVeWorkedWithLaifappeForManyYearsTheyUnderstand'),
    name: t('sarahWilliams'),
    role: t('ceo'),
    logo: t('safetyfirst'),
  },
  {
    quote:
      t('theFlameResistantWorkwearMeetsAllOurStrictSafetyRequirements'),
    name: t('ahmedHassan'),
    role: t('hseManager'),
    logo: t('petroglobal'),
  },
])
