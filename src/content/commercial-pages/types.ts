export const commercialSlugs = ['wholesale-ppe', 'oem-custom-ppe', 'quality-certifications'] as const
export type CommercialSlug = typeof commercialSlugs[number]

interface PageCopy {
  metaTitle: string
  metaDescription: string
  label: string
  heading: string
  intro: string
  action: string
  shortcut: string
  inquiry: string
  faqs: { question: string; answer: string }[]
}

export interface TextBlock {
  title: string
  text: string
}

type Category = 'hand' | 'foot' | 'head' | 'body' | 'eye' | 'fall'
type Cells = [label: string, reference: string, detail: string]

export interface ReferenceTable {
  title: string
  columns: Cells
  rows: (Cells | [...Cells, Category])[]
  note?: string
}

export interface Steps {
  title: string
  items: TextBlock[]
}

export interface CommercialContent {
  faqTitle: string
  relatedTitle: string
  estimateNote: string
  'wholesale-ppe': PageCopy & {
    summary: TextBlock
    categories: ReferenceTable
    loading: ReferenceTable
    orderForm: TextBlock
    calculator: string
    sizeAllocation: string
    terms: ReferenceTable
  }
  'oem-custom-ppe': PageCopy & {
    capability: TextBlock
    marking: ReferenceTable
    samples: ReferenceTable
    packaging: TextBlock
    preview: TextBlock
    process: Steps
  }
  'quality-certifications': PageCopy & {
    scope: TextBlock
    standards: ReferenceTable
    process: Steps
    inspection: string
    verification: TextBlock
    annex: string
    construction: string
    checklist: string
    compliance: string
    gloveDecoder: string
    helmetDecoder: string
  }
}
