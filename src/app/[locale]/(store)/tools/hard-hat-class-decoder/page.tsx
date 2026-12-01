import { getToolCopy, localizeToolMetadata } from '@/lib/tool-copy'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { createPageMetadata, getStorefrontBaseUrl } from '@/i18n/metadata'
import { setRequestLocale } from 'next-intl/server'
import theme from '../tools-theme.module.css'
import { Link } from '@/i18n/navigation'
import {
  ArrowRight,
  BookOpenCheck,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  HardHat,
  Home,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { ToolRelatedGuidesSection } from '@/components/store/tool-related-guides-section'
import { TOOL_RELATED_GUIDES } from '@/lib/tool-related-guides'
import { HardHatDecoder } from './decoder-client'

const PAGE_PATH = '/tools/hard-hat-class-decoder'
const TITLE = 'Hard Hat Class Decoder - Type I vs Type II, Class G, E and C'
const DESCRIPTION =
  'Free hard hat class decoder for construction buyers. Compare ANSI/ISEA Z89.1 Type I vs Type II and Class G, Class E, and Class C before adding head protection to an RFQ.'
const QUOTE_HREF = '/quote'
const RFQ_HREF = '/downloads/construction-ppe-rfq-template'
const LINK_SOURCE = 'tool-hard-hat-class-decoder'

const TYPE_ROWS = [
  {
    code: 'Type I',
    meaning: 'Top impact protection',
    use: 'General construction sites where falling objects above the worker are the main head hazard.',
  },
  {
    code: 'Type II',
    meaning: 'Top and lateral impact protection',
    use: 'Scaffolding, steel work, climbing-style helmets, tight equipment zones, and tasks where side impact is realistic.',
  },
]

const CLASS_ROWS = [
  {
    code: 'Class G',
    meaning: 'General electrical protection',
    use: 'Common construction baseline where limited electrical exposure may exist. ANSI testing is commonly referenced at 2,200 volts.',
  },
  {
    code: 'Class E',
    meaning: 'Higher electrical protection',
    use: 'Electrical work or sites where stronger dielectric protection is required. ANSI testing is commonly referenced at 20,000 volts.',
  },
  {
    code: 'Class C',
    meaning: 'Conductive, no electrical protection',
    use: 'Ventilated comfort where electrical exposure is controlled out. Do not use around electrical hazards.',
  },
]

const TASK_ROWS = [
  ['General building site', 'Type I Class G', 'Most useful baseline when overhead impact is the main concern.'],
  ['Electrical installation', 'Type I or Type II Class E', 'Avoid vented shells unless the label still confirms the required class.'],
  ['Scaffolding or elevated work', 'Type II Class G or E', 'Side impact and chin strap retention often matter more.'],
  ['Roadwork or equipment zones', 'Type I or Type II Class G', 'Add hi-vis, eyewear, hearing, and visibility checks to the same RFQ.'],
  ['Hot outdoor work with no electrical exposure', 'Class C only if allowed', 'Class C improves ventilation but removes electrical protection.'],
]

const FAQ = [
  {
    q: 'What is a Class E hard hat?',
    a: 'A Class E hard hat is the higher electrical-insulation class used in many electrical construction specifications. Buyers should confirm the ANSI/ISEA Z89.1 marking on the shell or label and match the choice to the site hazard assessment.',
  },
  {
    q: 'What is a Class G hard hat?',
    a: 'A Class G hard hat is a general-use electrical class. It is often used as a construction baseline where impact protection is needed and limited electrical exposure may exist.',
  },
  {
    q: 'What class of hard hat does not provide electrical protection?',
    a: 'Class C hard hats do not provide electrical protection. They are conductive and usually chosen for ventilation or comfort only where electrical exposure has been controlled out.',
  },
  {
    q: 'What is the difference between Type I and Type II hard hats?',
    a: 'Type I hard hats are intended for top impact protection. Type II hard hats add lateral impact protection, which can be useful for scaffolding, climbing-style helmets, steel work, and tight construction zones.',
  },
  {
    q: 'Can I buy one hard hat class for every construction worker?',
    a: 'Sometimes, but it is safer to map head protection by task. Electrical crews, scaffold crews, equipment zones, visitors, and general labor may need different type, class, venting, chin strap, and accessory decisions.',
  },
]

export const generateMetadata = createPageMetadata('/tools/hard-hat-class-decoder', locale => localizeToolMetadata(locale, {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'hard hat class decoder',
    'hard hat classes',
    'Class E hard hat',
    'Class G hard hat',
    'Class C hard hat',
    'Type I vs Type II hard hat',
    'ANSI Z89.1 hard hat classes',
    'what is a class e hard hat',
    'what class hard hat for electrical work',
  ],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    images: [{ url: '/og-image-main.webp', width: 1200, height: 630, alt: TITLE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/og-image-main.webp'],
  },
}))

export default async function HardHatClassDecoderPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const { labels, text } = getToolCopy(locale)

  const siteUrl = getStorefrontBaseUrl(locale)
  const pageUrl = `${siteUrl}${PAGE_PATH}`

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Hard Hat Class Decoder',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: pageUrl,
    description: DESCRIPTION,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: `${siteUrl}/tools` },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'Hard Hat Class Decoder',
        item: pageUrl,
      },
    ],
  }

  return (
    <div className={[theme.page, "min-h-screen pb-24"].join(" ")}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localizeToolMetadata(locale, faqJsonLd)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localizeToolMetadata(locale, appJsonLd)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localizeToolMetadata(locale, breadcrumbJsonLd)) }}
      />

      <nav aria-label={labels.breadcrumb} className="container mx-auto max-w-6xl px-4 py-2.5 text-xs lg:px-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
          <li>
            <Link href="/" className="hover:text-foreground" aria-label={labels.home}>
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="size-3" /></li>
          <li>
            <Link href="/tools" className="hover:text-foreground">{labels.tools}</Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="size-3" /></li>
          <li aria-current="page" className="font-medium text-foreground">{labels.hardHatClassDecoder2}</li>
        </ol>
      </nav>

      <header data-tool-hero className={[theme.hero, "container mx-auto max-w-6xl px-4 lg:px-6"].join(" ")}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-primary">{labels.headProtectionTool}</p>
        <h1 className="mt-4 font-extrabold text-4xl leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">{labels.hardHatClassDecoder2}</h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{labels.decodeTypeIVsTypeIiAndClass}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a
            href="#hard-hat-decoder"
            className="inline-flex min-h-11 items-center justify-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 max-[360px]:w-full sm:px-5"
          >{labels.useTheDecoder}<ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link
            href="/blog/type-1-vs-type-2-hard-hats"
            className="inline-flex min-h-11 items-center justify-center border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted max-[360px]:w-full sm:px-5"
          >{labels.readTypeIIiGuide}</Link>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 lg:px-6">
        <HardHatDecoder />

        <section data-tool-reading className="mt-12 grid gap-px border bg-border md:grid-cols-3">
          <article className="bg-background p-5">
            <HardHat className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">{labels.typeAnswersImpactDirection}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{labels.useTypeIForTopImpactUseType}</p>
          </article>
          <article className="bg-background p-5">
            <Zap className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">{labels.classAnswersElectricalExposure}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{labels.classEAndGAreElectricalClassesClass}</p>
          </article>
          <article className="bg-background p-5">
            <ClipboardCheck className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">{labels.rfqShouldNameBoth}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{labels.aSupplierQuoteShouldSpecifyTypeClassShell}</p>
          </article>
        </section>

        <section data-tool-reading className="mt-20">
          <div className="mb-6 flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 className="font-extrabold text-3xl leading-tight text-foreground sm:text-4xl">{labels.hardHatTypesAndClasses}</h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-none border bg-background">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted/60">
                    <th className="border-b px-4 py-3 text-left font-semibold">{labels.type}</th>
                    <th className="border-b px-4 py-3 text-left font-semibold">{labels.meaning}</th>
                    <th className="border-b px-4 py-3 text-left font-semibold">{labels.use}</th>
                  </tr>
                </thead>
                <tbody>
                  {TYPE_ROWS.map((row) => (
                    <tr key={row.code} className="border-b last:border-b-0 odd:bg-background even:bg-muted/20">
                      <td className="px-4 py-3 font-mono font-semibold text-primary">{text(row.code)}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{text(row.meaning)}</td>
                      <td className="px-4 py-3 leading-6 text-muted-foreground">{text(row.use)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-hidden rounded-none border bg-background">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted/60">
                    <th className="border-b px-4 py-3 text-left font-semibold">{labels.class}</th>
                    <th className="border-b px-4 py-3 text-left font-semibold">{labels.meaning}</th>
                    <th className="border-b px-4 py-3 text-left font-semibold">{labels.use}</th>
                  </tr>
                </thead>
                <tbody>
                  {CLASS_ROWS.map((row) => (
                    <tr key={row.code} className="border-b last:border-b-0 odd:bg-background even:bg-muted/20">
                      <td className="px-4 py-3 font-mono font-semibold text-primary">{text(row.code)}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{text(row.meaning)}</td>
                      <td className="px-4 py-3 leading-6 text-muted-foreground">{text(row.use)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section data-tool-reading className="mt-20">
          <div className="mb-6 flex items-center gap-3">
            <FileCheck2 className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 className="font-extrabold text-3xl leading-tight text-foreground sm:text-4xl">{labels.constructionTaskMatrix}</h2>
          </div>
          <div className="overflow-x-auto rounded-none border bg-background">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="bg-muted/60">
                  <th className="border-b px-4 py-3 text-left font-semibold">{labels.task}</th>
                  <th className="border-b px-4 py-3 text-left font-semibold">{labels.startingPoint}</th>
                  <th className="border-b px-4 py-3 text-left font-semibold">{labels.buyerNote}</th>
                </tr>
              </thead>
              <tbody>
                {TASK_ROWS.map(([task, startingPoint, note]) => (
                  <tr key={task} className="border-b last:border-b-0 odd:bg-background even:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">{text(task)}</td>
                    <td className="px-4 py-3 font-mono font-semibold text-primary">{text(startingPoint)}</td>
                    <td className="px-4 py-3 leading-6 text-muted-foreground">{text(note)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section data-tool-reading className="mt-20">
          <ToolRelatedGuidesSection
            title={labels.guidesToFinishTheHeadProtectionDecision}
            description={labels.useThesePagesWhenTheDecoderResultNeeds}
            guides={TOOL_RELATED_GUIDES['hard-hat-class-decoder']}
          />
        </section>

        <section data-tool-reading className="mt-20 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
              <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              FAQ
            </p>
            <h2 className="mt-3 font-extrabold text-3xl leading-tight text-foreground">{labels.hardHatClassQuestions}</h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{labels.understandImpactTypesElectricalClassesAndLabelDetails}</p>
          </div>
          <div className="grid gap-3">
            {FAQ.map((item) => (
              <article key={item.q} className="rounded-none border bg-background p-5">
                <h3 className="text-base font-semibold text-foreground">{text(item.q)}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text(item.a)}</p>
              </article>
            ))}
          </div>
        </section>

        <section data-tool-reading className="mt-20 rounded-none border bg-primary/5 p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <h2 className="font-extrabold text-3xl leading-tight text-foreground">{labels.addTheSelectedHardHatTypeAndClass}</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{labels.includeTypeIOrTypeIiClassG}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                href={RFQ_HREF}
                data-source={LINK_SOURCE}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-none bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >{labels.openRfqTemplate}<ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={QUOTE_HREF}
                data-source={LINK_SOURCE}
                className="inline-flex min-h-11 items-center justify-center rounded-none border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >{labels.requestAQuote}</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
