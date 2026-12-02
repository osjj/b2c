export type CategoryLike = {
  name: string
  slug: string
  description?: string | null
}

export type CategoryFaq = {
  question: string
  answer: string
}

type CategoryTopSummary = {
  eyebrow: string
  body: string
  badges: string[]
  ctaLabel: string
  ctaHref: string
}

type CategoryComparisonTable = {
  title: string
  intro: string
  headers: string[]
  rows: string[][]
  guideLabel?: string
  guideHref?: string
  ctaLabel?: string
  ctaHref?: string
}

export type CategorySeoContent = {
  metaTitle: string
  metaDescription: string
  headingTitle?: string
  heroDescription?: string
  topSummary?: CategoryTopSummary
  eyebrow: string
  leadTitle: string
  intro: string[]
  guideTitle: string
  guideSteps: string[]
  applicationsTitle: string
  applications: string[]
  differentiatorsTitle: string
  differentiators: string[]
  comparisonTable?: CategoryComparisonTable
  faqTitle: string
  faqs: CategoryFaq[]
}
