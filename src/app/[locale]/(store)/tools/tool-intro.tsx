import Image from 'next/image'
import { ChevronRight } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getToolCopy } from '@/lib/tool-copy'
import theme from './tools-theme.module.css'

const intros = {
  'ppe-logo-preview': ['toolLogoTitle', 'toolLogoIntro'],
  'ppe-calculator': ['ppeQuantityCalculator', 'toolQuantityIntro'],
  'footwear-size-allocation': ['toolAllocationHeading', 'toolAllocationIntro'],
  'compliance-checker': ['safetyFootwearLabelDecoder', 'pasteAMarkingWithItsStandardAndYear'],
  'glove-marking-decoder': ['gloveMarkingDecoder2', 'toolGloveIntro'],
  'size-guide': ['ppeAmpSafetyBootSizeChart', 'toolSizeIntro'],
  'hard-hat-class-decoder': ['hardHatClassDecoder2', 'toolHelmetIntro'],
} as const

export function ToolIntro({ slug, locale }: { slug: keyof typeof intros; locale: Locale }) {
  const { labels } = getToolCopy(locale)
  const [title, introduction] = intros[slug]
  return (
    <header data-tool-hero className={theme.intro}>
      <nav aria-label={labels.breadcrumb}>
        <Link href="/">{labels.home}</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href="/tools">{labels.tools}</Link>
      </nav>
      <h1>{labels[title]}</h1>
      <p>{labels[introduction]}</p>
      <div className={theme.introArt}>
        <Image src={`/tools/directory/${slug}.webp`} alt="" fill unoptimized loading="eager" />
      </div>
    </header>
  )
}
