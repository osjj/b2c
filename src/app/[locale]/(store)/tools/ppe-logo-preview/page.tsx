import Image from 'next/image'
import { getDefaultCurrency } from '@/lib/currency/config'
import { JsonLd } from '@/components/seo/json-ld'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import type { Locale } from '@/i18n/routing'
import { setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { ArrowRight, CheckCircle2, ChevronRight, Layers, Ruler, ShieldCheck, Sparkles } from 'lucide-react'
import theme from '../tools-theme.module.css'
import { ToolIntro } from '../tool-intro'
import { ToolRelatedGuidesSection } from '@/components/store/tool-related-guides-section'
import { TOOL_RELATED_GUIDES } from '@/lib/tool-related-guides'
import { getPpeLogoItem, PPE_LOGO_ITEMS } from '@/lib/ppe-logo-preview/presets'
import { PpeLogoPreviewClient } from './preview-client'

const PAGE_PATH = '/tools/ppe-logo-preview'

const helmet = getPpeLogoItem('safety-helmet')
const vest = getPpeLogoItem('hi-vis-vest')
const jacket = getPpeLogoItem('hi-vis-jacket')
const gloves = getPpeLogoItem('work-gloves')
const printedTextiles = [vest, jacket, gloves]

const PAGE_COPY = {
  en: {
    metaTitle: 'Free PPE Logo Mockup & Preview Tool - Hard Hats, Safety Vests, Jackets & Gloves',
    metaDescription:
      'Free online PPE logo mockup and hard hat logo preview tool for B2B buyers. Preview custom PPE with your company logo on safety helmets, hi-vis safety vests, reflective jackets, and work gloves locally before requesting an OEM quote from a branded PPE supplier.',
    keywords: [
      'hard hat logo preview',
      'safety vest logo mockup',
      'custom safety helmet with logo',
      'custom hard hats with logo',
      'custom PPE with company logo',
      'workwear logo placement',
      'branded PPE supplier',
      'OEM work gloves custom logo',
    ],
    breadcrumbHome: 'Home',
    breadcrumbTools: 'Tools',
    breadcrumbCurrent: 'PPE Logo Preview',
    methodsHeading: 'OEM Branding Methods by PPE Type',
    methodsIntro:
      'Choose the right marking method for the shell, fabric, or knit substrate so your custom PPE with company logo stays legible through jobsite wear and industrial washing.',
    tableHeaders: ['Method', 'Best PPE Items', 'Estimated OEM MOQ', 'Durability & Practical Notes'],
    methodRows: [
      ['Pad Printing', 'ABS / HDPE safety helmets', [helmet], 'High-adhesion industrial ink made for curved helmet crowns without weakening shell polymers.'],
      ['Industrial Decal', 'Safety helmets, multi-color or reflective marks', [helmet], 'Weatherproof adhesive film for gradients, safety badges, or high-visibility side emblems.'],
      ['Heat Transfer', 'Hi-vis vests, work jackets, coated work gloves', printedTextiles, 'Sharp small text and multi-color logos; keeps waterproof seams intact without needle holes.'],
      ['Screen Print', 'Hi-vis vests, work jackets, knit work gloves', printedTextiles, 'Cost-effective for 1–3 solid spot colors on large contractor orders and repeat replenishments.'],
      ['Embroidery', 'Hi-vis jackets, heavy twill workwear', [jacket], 'Premium textured finish built for repeated laundering; confirm FR thread or taped-seam backing when required.'],
    ],
    placementEyebrow: 'Placement Guide',
    placementHeading: 'PPE & Workwear Logo Placement Guidelines',
    placementIntro:
      'Standard logo positions and typical imprint areas buyers confirm before producing custom safety helmets, hi-vis vests, reflective jackets, and work gloves.',
    placementCards: [
      {
        item: 'Custom Safety Helmet with Logo',
        zones: 'Front crown (50 × 35 mm) · Side shell (55 × 30 mm)',
        note: 'Center the primary logo on the smooth front crown above the brim. Keep inks and decals away from ventilation slots, suspension slots, and molded ANSI Z89.1 / EN 397 certification markings.',
      },
      {
        item: 'Hi-Vis Safety Vest Logo Mockup',
        zones: 'Left / right chest (80–100 mm wide) · Upper back (240–280 mm wide)',
        note: 'Place company emblems in the clear fabric zones above or between silver retroreflective bands so EN ISO 20471 / ANSI 107 visibility area remains compliant.',
      },
      {
        item: 'Reflective Workwear Logo Placement',
        zones: 'Left chest above pocket (80–100 mm) · Upper back (240–280 mm)',
        note: 'Use embroidery on heavy twill or heat transfer on waterproof taped-seam shells. For FR workwear, specify flame-resistant thread or certified heat-transfer emblems.',
      },
      {
        item: 'Coated Work Gloves OEM Mark',
        zones: 'Back of hand (45 × 35 mm) · Elastic wrist cuff (35 × 15 mm)',
        note: 'Keep artwork compact on stretch knit liners to prevent cracking and preserve clean readability for required EN 388 performance pictograms and size markings.',
      },
    ],
    workflowHeading: 'How OEM Logo Sampling Works',
    workflowSteps: [
      { step: '01', title: 'Preview placement & colors', body: 'Use the studio above to align color, placement zone, and branding method with your site or distributor team.' },
      { step: '02', title: 'Share vector artwork & specs', body: 'Send AI, EPS, PDF, or high-resolution PNG artwork with Pantone colors, quantities, and required EN/ANSI standards.' },
      { step: '03', title: 'Approve physical pre-production sample', body: 'We verify ink adhesion, stitch density, reflective tape clearance, and label layout on a real sample before bulk.' },
      { step: '04', title: 'Bulk production & batch QC', body: 'Consistent color lots, private-label packaging options, and pre-shipment inspection photos before export.' },
    ],
    categoriesHeading: 'Explore Matching PPE Categories',
    categoriesSub: 'Inspect real catalog models and technical specifications alongside your branding concept.',
    browseCategory: 'Browse category',
    faqHeading: 'OEM Logo Customization FAQ',
    faqs: [
      {
        q: 'Does this PPE logo previewer upload my company logo to a server?',
        a: 'No. Any PNG, JPG, WebP, or SVG file you select is previewed locally in your browser using an in-memory object URL and is never uploaded to our servers.',
      },
      {
        q: 'What is the minimum order quantity (MOQ) for custom logo PPE?',
        a: `For planning, allow ${helmet.typicalMoq.en} for safety helmets, ${vest.typicalMoq.en} for hi-vis vests, ${jacket.typicalMoq.en} for reflective jackets and ${gloves.typicalMoq.en} for work gloves. Confirm the minimum for your model, marking method and packaging in the quote.`,
      },
      {
        q: 'Will adding a logo affect EN ISO 20471, ANSI 107, or ANSI Z89.1 compliance?',
        a: 'Placement and materials matter. On hi-vis garments, logos must stay clear of retroreflective tape and preserve minimum fluorescent background area. On safety helmets, only non-solvent inks or manufacturer-approved decals should be used so shell integrity and required markings remain intact.',
      },
      {
        q: 'What artwork file format do you need for real sampling and production?',
        a: 'Vector files (AI, EPS, or editable PDF) with Pantone color codes produce the sharpest print screens, pads, and embroidery digitizing. High-resolution 300 DPI PNGs can be used for initial quoting.',
      },
      {
        q: 'Can I preview multiple PPE items for a full contractor kit?',
        a: 'Yes. Switch between Safety Helmet, Hi-Vis Safety Vest, Hi-Vis Work Jacket, and Coated Work Gloves in the studio, download each concept PNG for internal review, and combine them into one OEM RFQ.',
      },
    ],
    guidesEyebrow: 'Related Buying Guides',
    guidesTitle: 'Standards, color coding, and sample approval before bulk branding',
    guidesIntro: 'Pair your branding concept with the technical checks buyers verify before locking in an OEM sample.',
    guidesCta: 'Read guide',
  },
  fr: {
    metaTitle: 'Outil Maquette & Aperçu Logo EPI Gratuit - Casques, Gilets HV, Vestes & Gants',
    metaDescription:
      'Outil gratuit de maquette et d’aperçu logo EPI pour acheteurs B2B. Testez votre logo d’entreprise sur casques de chantier, gilets haute visibilité, vestes réfléchissantes et gants en local avant de demander un devis OEM.',
    keywords: [
      'maquette logo EPI gratuite',
      'casque de chantier avec logo',
      'maquette gilet haute visibilité logo',
      'EPI personnalisé logo entreprise',
      'emplacement logo vêtement de travail',
      'fournisseur EPI personnalisé OEM',
      'gants de travail OEM logo',
    ],
    breadcrumbHome: 'Accueil',
    breadcrumbTools: 'Outils',
    breadcrumbCurrent: 'Aperçu Logo EPI',
    methodsHeading: 'Techniques de marquage OEM selon l’EPI',
    methodsIntro:
      'Choisissez le procédé adapté à la coque, au tissu ou au support tricoté afin que votre marquage résiste au chantier et aux lavages industriels.',
    tableHeaders: ['Technique', 'EPI recommandés', 'MOQ indicatif', 'Durabilité & conseils pratiques'],
    methodRows: [
      ['Tampographie', 'Casques de chantier ABS / PEHD', [helmet], 'Encre industrielle haute adhérence pour coques courbées, sans fragiliser les polymères.'],
      ['Autocollant industriel', 'Casques, logos multicolores ou réfléchissants', [helmet], 'Film adhésif résistant aux intempéries pour dégradés, badges de sécurité ou marquages latéraux.'],
      ['Transfert thermique', 'Gilets HV, vestes de travail, gants enduits', printedTextiles, 'Textes fins et logos multicolores nets ; préserve l’étanchéité des coutures sans perforation.'],
      ['Sérigraphie', 'Gilets HV, vestes de travail, gants tricotés', printedTextiles, 'Solution économique pour 1 à 3 couleurs unies sur commandes en volume et réassorts.'],
      ['Broderie', 'Vestes HV, vêtements de travail épais', [jacket], 'Rendu texturé durable au lavage industriel ; valider fil ignifugé ou renfort étanche si nécessaire.'],
    ],
    placementEyebrow: 'Guide d’emplacement',
    placementHeading: 'Emplacements et dimensions de logo recommandés sur EPI',
    placementIntro:
      'Zones de marquage standard et dimensions courantes à valider avant l’échantillonnage OEM de casques, gilets haute visibilité, vestes et gants.',
    placementCards: [
      {
        item: 'Casque de chantier avec logo',
        zones: 'Face avant (50 × 35 mm) · Côté coque (55 × 30 mm)',
        note: 'Centrez le logo sur la face avant lisse au-dessus de la visière, à distance des aérations, encoches d’accessoires et marquages normatifs EN 397 / ANSI Z89.1.',
      },
      {
        item: 'Gilet haute visibilité personnalisé',
        zones: 'Poitrine gauche / droite (80–100 mm) · Haut du dos (240–280 mm)',
        note: 'Positionnez le visuel dans les zones libres hors bandes rétroréfléchissantes afin de conserver la surface fluorescente conforme EN ISO 20471 / ANSI 107.',
      },
      {
        item: 'Veste de travail réfléchissante',
        zones: 'Poitrine gauche au-dessus de la poche (80–100 mm) · Dos (240–280 mm)',
        note: 'Privilégiez la broderie sur sergé épais ou le transfert sur veste étanche à coutures soudées ; prévoyez un fil ignifugé sur les vêtements FR.',
      },
      {
        item: 'Gants de travail enduits OEM',
        zones: 'Dos de la main (45 × 35 mm) · Poignet élastique (35 × 15 mm)',
        note: 'Conservez un format compact sur le tricot extensible pour éviter les craquelures tout en laissant visibles les pictogrammes EN 388 et la taille.',
      },
    ],
    workflowHeading: 'Comment se déroule l’échantillonnage OEM',
    workflowSteps: [
      { step: '01', title: 'Validez placement et couleurs', body: 'Utilisez le studio ci-dessus pour aligner la teinte, la zone de marquage et la technique avec votre équipe.' },
      { step: '02', title: 'Partagez le fichier vectoriel', body: 'Transmettez votre logo AI, EPS, PDF ou PNG haute résolution avec codes Pantone, quantités et normes EN/ANSI.' },
      { step: '03', title: 'Approuvez l’échantillon physique', body: 'Nous contrôlons l’adhérence, la densité de broderie, le dégagement des bandes réfléchissantes et le marquage normatif.' },
      { step: '04', title: 'Production série & contrôle qualité', body: 'Teintes homogènes, options d’emballage marque blanche et photos de contrôle avant expédition.' },
    ],
    categoriesHeading: 'Explorer les catégories EPI associées',
    categoriesSub: 'Consultez les modèles du catalogue et leurs fiches techniques en complément de votre aperçu.',
    browseCategory: 'Voir la catégorie',
    faqHeading: 'Questions fréquentes sur le marquage OEM',
    faqs: [
      {
        q: 'Cet outil envoie-t-il le logo de mon entreprise sur un serveur ?',
        a: 'Non. Tout fichier PNG, JPG, WebP ou SVG sélectionné est prévisualisé uniquement en local dans votre navigateur et n’est jamais transmis ni stocké sur nos serveurs.',
      },
      {
        q: 'Quelle est la quantité minimale (MOQ) pour des EPI avec logo personnalisé ?',
        a: `À titre indicatif, comptez ${helmet.typicalMoq.fr} pour les casques, ${vest.typicalMoq.fr} pour les gilets haute visibilité, ${jacket.typicalMoq.fr} pour les vestes réfléchissantes et ${gloves.typicalMoq.fr} pour les gants de travail. Faites confirmer le minimum sur le devis selon le modèle, le procédé de marquage et le conditionnement.`,
      },
      {
        q: 'Le marquage peut-il affecter la conformité EN ISO 20471, ANSI 107 ou EN 397 ?',
        a: 'Oui si le placement ou l’encre ne sont pas maîtrisés. Sur les vêtements haute visibilité, le logo doit rester hors des bandes rétroréfléchissantes et préserver la surface fluorescente minimale. Sur casque, utilisez uniquement une encre sans solvant ou un adhésif validé.',
      },
      {
        q: 'Quel format de fichier fournir pour l’échantillonnage et la production ?',
        a: 'Les fichiers vectoriels (AI, EPS ou PDF éditable) avec références Pantone offrent la meilleure précision pour la tampographie, la sérigraphie et la broderie. Un PNG 300 DPI suffit pour le devis initial.',
      },
      {
        q: 'Puis-je préparer des aperçus pour plusieurs EPI d’un même lot chantier ?',
        a: 'Oui. Basculez entre casque, gilet HV, veste HV et gants dans le studio, téléchargez chaque aperçu PNG pour validation interne puis regroupez le tout dans une seule demande de devis OEM.',
      },
    ],
    guidesEyebrow: 'Guides d’achat associés',
    guidesTitle: 'Normes, codes couleur et validation d’échantillon avant série',
    guidesIntro: 'Associez votre maquette de logo aux vérifications techniques indispensables avant de lancer un échantillon OEM.',
    guidesCta: 'Lire le guide',
  },
  es: {
    metaTitle: 'Herramienta Gratuita de Vista Previa de Logotipo en EPP - Cascos, Chalecos, Chaquetas y Guantes',
    metaDescription:
      'Herramienta gratuita en línea de maqueta y vista previa de logotipo en EPP para compradores B2B. Previsualiza tu logotipo en cascos de seguridad, chalecos de alta visibilidad, chaquetas reflectantes y guantes antes de solicitar cotización OEM.',
    keywords: [
      'vista previa logotipo casco seguridad',
      'maqueta chaleco alta visibilidad con logo',
      'cascos de seguridad personalizados con logo',
      'EPP personalizado con logotipo',
      'EPI personalizado empresa',
      'ubicación logotipo ropa de trabajo',
      'proveedor EPP OEM personalizado',
      'guantes de trabajo OEM con logo',
    ],
    breadcrumbHome: 'Inicio',
    breadcrumbTools: 'Herramientas',
    breadcrumbCurrent: 'Vista Previa de Logotipo EPP',
    methodsHeading: 'Técnicas de marcaje OEM por tipo de EPP',
    methodsIntro:
      'Elige el método adecuado para la carcasa, el tejido o el soporte de punto para que el logotipo permanezca legible frente al uso en obra y el lavado industrial.',
    tableHeaders: ['Técnica', 'Artículos EPP recomendados', 'MOQ OEM orientativo', 'Durabilidad y notas prácticas'],
    methodRows: [
      ['Tampografía', 'Cascos de seguridad ABS / HDPE', [helmet], 'Tinta industrial de alta adherencia diseñada para carcasas curvas sin debilitar el polímero.'],
      ['Calcomanía industrial', 'Cascos, diseños multicolores o reflectantes', [helmet], 'Película adhesiva impermeable ideal para degradados, insignias de seguridad o emblemas laterales.'],
      ['Transferencia térmica', 'Chalecos AV, chaquetas de trabajo, guantes recubiertos', printedTextiles, 'Textos pequeños y logotipos multicolores nítidos; mantiene intactas las costuras impermeables sin perforaciones.'],
      ['Serigrafía', 'Chalecos AV, chaquetas de trabajo, guantes tejidos', printedTextiles, 'Solución económica de 1 a 3 colores planos para grandes pedidos de contratistas y reposiciones periódicas.'],
      ['Bordado', 'Chaquetas AV, ropa de trabajo de sarga gruesa', [jacket], 'Acabado texturizado duradero al lavado industrial; confirmar hilo ignífugo o respaldo sellado cuando corresponda.'],
    ],
    placementEyebrow: 'Guía de ubicación',
    placementHeading: 'Guía de ubicación de logotipos en EPP y ropa de trabajo',
    placementIntro:
      'Posiciones estándar y áreas de impresión habituales que los compradores confirman antes de muestrear cascos, chalecos de alta visibilidad, chaquetas y guantes.',
    placementCards: [
      {
        item: 'Casco de seguridad personalizado con logotipo',
        zones: 'Frente (50 × 35 mm) · Lateral (55 × 30 mm)',
        note: 'Centra el logotipo principal en la parte frontal lisa sobre la visera, lejos de ranuras de ventilación, anclajes de suspensión y marcados certificados ANSI Z89.1 / EN 397.',
      },
      {
        item: 'Chaleco de alta visibilidad con logotipo',
        zones: 'Pecho izquierdo / derecho (80–100 mm) · Espalda superior (240–280 mm)',
        note: 'Ubica los emblemas en zonas libres sobre o entre las cintas retrorreflectantes para mantener la superficie fluorescente exigida por EN ISO 20471 / ANSI 107.',
      },
      {
        item: 'Chaqueta de trabajo reflectante',
        zones: 'Pecho izquierdo sobre bolsillo (80–100 mm) · Espalda superior (240–280 mm)',
        note: 'Usa bordado en sarga gruesa o transferencia térmica en chaquetas impermeables con costuras selladas; especifica hilo ignífugo en prendas FR.',
      },
      {
        item: 'Guantes de trabajo recubiertos OEM',
        zones: 'Dorso de la mano (45 × 35 mm) · Puño elástico (35 × 15 mm)',
        note: 'Mantén el diseño compacto en tejidos elásticos para evitar grietas y conservar la legibilidad de los pictogramas EN 388 y la talla.',
      },
    ],
    workflowHeading: 'Cómo funciona el muestreo OEM de logotipos',
    workflowSteps: [
      { step: '01', title: 'Valida ubicación y colores', body: 'Usa el estudio arriba para alinear color, zona de marcaje y técnica con tu equipo de obra o distribución.' },
      { step: '02', title: 'Comparte el arte vectorial', body: 'Envía archivos AI, EPS, PDF o PNG en alta resolución con códigos Pantone, cantidades y normas EN/ANSI requeridas.' },
      { step: '03', title: 'Aprueba la muestra física', body: 'Verificamos adherencia de tinta, densidad de bordado, margen de cintas reflectantes y etiquetado antes de producción.' },
      { step: '04', title: 'Producción en serie y control de calidad', body: 'Lotes con color consistente, opciones de empaque de marca privada y fotos de inspección preembarque.' },
    ],
    categoriesHeading: 'Explora categorías de EPP relacionadas',
    categoriesSub: 'Revisa modelos reales del catálogo y sus especificaciones técnicas junto con tu concepto de marcaje.',
    browseCategory: 'Ver categoría',
    faqHeading: 'Preguntas frecuentes sobre personalización OEM',
    faqs: [
      {
        q: '¿Esta herramienta sube el logotipo de mi empresa a un servidor?',
        a: 'No. Cualquier archivo PNG, JPG, WebP o SVG seleccionado se previsualiza únicamente en local dentro de tu navegador y nunca se envía ni almacena en nuestros servidores.',
      },
      {
        q: '¿Cuál es la cantidad mínima de pedido (MOQ) para EPP con logotipo personalizado?',
        a: `Como referencia, calcula ${helmet.typicalMoq.es} para cascos de seguridad, ${vest.typicalMoq.es} para chalecos de alta visibilidad, ${jacket.typicalMoq.es} para chaquetas reflectantes y ${gloves.typicalMoq.es} para guantes de trabajo. Confirma en la cotización el mínimo según el modelo, la técnica de marcaje y el empaque.`,
      },
      {
        q: '¿Agregar un logotipo afecta el cumplimiento de EN ISO 20471, ANSI 107 o ANSI Z89.1?',
        a: 'La ubicación y los materiales son clave. En prendas de alta visibilidad el logotipo debe quedar fuera de las cintas retrorreflectantes y preservar el área fluorescente mínima. En cascos deben usarse tintas sin solventes o calcomanías aprobadas por el fabricante.',
      },
      {
        q: '¿Qué formato de archivo necesitan para muestreo y producción?',
        a: 'Los archivos vectoriales (AI, EPS o PDF editable) con códigos Pantone ofrecen la mayor precisión para tampografía, serigrafía y bordado. Un PNG a 300 DPI sirve para cotización inicial.',
      },
      {
        q: '¿Puedo previsualizar varios artículos de EPP para un kit completo de contratista?',
        a: 'Sí. Cambia entre casco, chaleco AV, chaqueta AV y guantes en el estudio, descarga cada vista previa en PNG para revisión interna y combínalos en una sola solicitud de cotización OEM.',
      },
    ],
    guidesEyebrow: 'Guías de compra relacionadas',
    guidesTitle: 'Normas, códigos de color y aprobación de muestras antes del marcaje en serie',
    guidesIntro: 'Combina tu maqueta de logotipo con las verificaciones técnicas que confirman los compradores antes de aprobar una muestra OEM.',
    guidesCta: 'Leer guía',
  },
} as const

export const generateMetadata = createPageMetadata(PAGE_PATH, (locale) => {
  const c = PAGE_COPY[locale]
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    keywords: [...c.keywords],
    openGraph: {
      title: c.metaTitle,
      description: c.metaDescription,
      type: 'website',
      images: [{ url: '/og-image-main.webp', width: 1200, height: 630, alt: c.metaTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: c.metaTitle,
      description: c.metaDescription,
      images: ['/og-image-main.webp'],
    },
  }
})

export default async function PpeLogoPreviewPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const typedLocale: Locale = locale
  const copy = PAGE_COPY[typedLocale]

  const siteUrl = getStorefrontBaseUrl(typedLocale)
  const pageUrl = `${siteUrl}${PAGE_PATH}`

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: typedLocale,
    mainEntity: copy.faqs.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    inLanguage: typedLocale,
    name: copy.metaTitle,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: pageUrl,
    description: copy.metaDescription,
    image: PPE_LOGO_ITEMS.map(item => `${siteUrl}${item.previewImageUrl}`),
    offers: { '@type': 'Offer', price: '0', priceCurrency: getDefaultCurrency(typedLocale) },
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    inLanguage: typedLocale,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: copy.breadcrumbHome, item: siteUrl },
      { '@type': 'ListItem', position: 2, name: copy.breadcrumbTools, item: `${siteUrl}/tools` },
      { '@type': 'ListItem', position: 3, name: copy.breadcrumbCurrent, item: pageUrl },
    ],
  }

  return (
    <div className={[theme.page, 'min-h-screen pb-24'].join(' ')}>
      <JsonLd data={faqJsonLd} />
      <JsonLd data={appJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <ToolIntro slug="ppe-logo-preview" locale={typedLocale} />

      <div className={`${theme.workArea} space-y-8`}>
        <section aria-label={copy.breadcrumbCurrent} data-tool-panel>
          <PpeLogoPreviewClient locale={typedLocale} />
        </section>

        <section aria-labelledby="branding-methods-heading" data-tool-reading className={[theme.panel, 'p-4 sm:p-7'].join(' ')}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>OEM / ODM</span>
          </div>
          <h2 id="branding-methods-heading" className="mt-2 text-2xl font-extrabold tracking-tight">
            {copy.methodsHeading}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{copy.methodsIntro}</p>

          <div className="mt-6 overflow-x-auto rounded-lg border border-border" role="region" aria-labelledby="branding-methods-heading" tabIndex={0}>
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  {copy.tableHeaders.map(header => (
                    <th key={header} className="px-4 py-3 font-bold">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {copy.methodRows.map(row => (
                  <tr key={row[0]} className="border-b border-border/70">
                    <td className="px-4 py-3 font-bold text-foreground">{row[0]}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row[1]}</td>
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {row[2].map(item => (
                        <span className="block whitespace-nowrap" key={item.id}>
                          {row[2].length > 1 && `${item.shortName[typedLocale]} · `}{item.typicalMoq[typedLocale]}
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="logo-placement-guide-heading" data-tool-reading className={[theme.panel, 'p-4 sm:p-7'].join(' ')}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Ruler className="h-4 w-4" aria-hidden="true" />
            <span>{copy.placementEyebrow}</span>
          </div>
          <h2 id="logo-placement-guide-heading" className="mt-2 text-2xl font-extrabold tracking-tight">
            {copy.placementHeading}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{copy.placementIntro}</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {copy.placementCards.map(card => (
              <article key={card.item} className="rounded-xl border border-border bg-background/80 p-5">
                <h3 className="text-base font-extrabold text-foreground">{card.item}</h3>
                <p className="mt-1.5 text-xs font-bold uppercase tracking-wide text-primary">{card.zones}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{card.note}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="oem-workflow-heading" data-tool-reading className={[theme.panel, 'p-4 sm:p-7'].join(' ')}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>OEM Workflow</span>
          </div>
          <h2 id="oem-workflow-heading" className="mt-2 text-2xl font-extrabold tracking-tight">
            {copy.workflowHeading}
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {copy.workflowSteps.map(item => (
              <li key={item.step} className="rounded-xl border border-border bg-background/70 p-4">
                <span className="text-xs font-extrabold tracking-widest text-primary">{item.step}</span>
                <h3 className="mt-1.5 text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="matching-categories-heading" data-tool-reading className={[theme.panel, 'p-4 sm:p-7'].join(' ')}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{typedLocale === 'fr' ? 'Catalogue' : typedLocale === 'es' ? 'Catálogo' : 'Catalog'}</span>
          </div>
          <h2 id="matching-categories-heading" className="mt-2 text-2xl font-extrabold tracking-tight">
            {copy.categoriesHeading}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{copy.categoriesSub}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PPE_LOGO_ITEMS.map(item => (
              <Link
                key={item.id}
                href={item.categoryHref}
                className="group flex flex-col justify-between rounded-xl border border-border bg-background p-4 transition-colors hover:border-foreground"
              >
                <div>
                  <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-lg border border-border/60 bg-[#f4f4f1]">
                    <Image
                      src={item.previewImageUrl}
                      alt={item.previewImageAlt[typedLocale]}
                      fill
                      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 240px"
                      className="object-contain p-2 transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {copy.tableHeaders[2]} · {item.typicalMoq[typedLocale]}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-foreground">{item.name[typedLocale]}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.subtitle[typedLocale]}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-primary group-hover:underline">
                  {copy.browseCategory}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="logo-preview-faq-heading" data-tool-reading className={[theme.panel, 'p-4 sm:p-7'].join(' ')}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>FAQ</span>
          </div>
          <h2 id="logo-preview-faq-heading" className="mt-2 text-2xl font-extrabold tracking-tight">
            {copy.faqHeading}
          </h2>
          <div className="mt-5 divide-y divide-border border-y border-border">
            {copy.faqs.map(item => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground">
                  <span>{item.q}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" aria-hidden="true" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <ToolRelatedGuidesSection
          guides={TOOL_RELATED_GUIDES['ppe-logo-preview']}
          title={copy.guidesTitle}
          description={copy.guidesIntro}
        />
      </div>
    </div>
  )
}
