import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { ArrowRight, Download } from 'lucide-react'
import { MiningOrderExample } from '@/components/store/mining-order-example'
import type { CommercialContent, ReferenceTable, Steps, TextBlock } from '@/content/commercial-pages'
import { Link } from '@/i18n/navigation'
import { aboutImageUrls, getCertifications } from '@/modules/about-new/components/data'
import about from '@/modules/about-new/components/about-new.module.css'
import styles from './commercial-pages.module.css'

interface GuideProps {
  content: CommercialContent
}

function Summary({ block }: { block: TextBlock }) {
  return (
    <section className={styles.summary}>
      <h2 className={styles.heading}>{block.title}</h2>
      <p>{block.text}</p>
    </section>
  )
}

function Comparison({ data, estimate }: { data: ReferenceTable; estimate?: string }) {
  return (
    <section className={styles.comparison}>
      <h2 className={styles.heading}>{data.title}</h2>
      {estimate && <p className={styles.estimate}>{estimate}</p>}
      <table aria-label={data.title}>
        <thead>
          <tr>{data.columns.map(col => <th scope="col" key={col}>{col}</th>)}</tr>
        </thead>
        <tbody>
          {data.rows.map(([label, reference, detail, category]) => (
            <tr key={label}>
              <th scope="row">
                {category ? (
                  <Link href={`/categories/${category}-protection`} unpublishedLabel={label}>
                    {label}<ArrowRight size={16} aria-hidden />
                  </Link>
                ) : label}
              </th>
              <td><span aria-hidden>{data.columns[1]}</span>{reference}</td>
              <td><span aria-hidden>{data.columns[2]}</span>{detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.note && <p className={styles.note}>{data.note}</p>}
    </section>
  )
}

function Process({ steps }: { steps: Steps }) {
  return (
    <section className={styles.process}>
      <h2 className={styles.heading}>{steps.title}</h2>
      <ol>
        {steps.items.map(({ title, text }, index) => (
          <li key={title}>
            <span aria-hidden>0{index + 1}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

interface DownloadProps {
  file: string
  label: string
  source: string
}

function DownloadLink({ file, label, source }: DownloadProps) {
  return (
    <a href={`/downloads/${file}`} download data-download-source={source} data-download-asset={file}>
      <Download size={18} aria-hidden />{label}
    </a>
  )
}

export function WholesaleGuide({ content }: GuideProps) {
  const page = content['wholesale-ppe']
  return (
    <>
      <Summary block={page.summary} />
      <Comparison data={page.categories} estimate={content.estimateNote} />
      <MiningOrderExample placement="wholesale" />
      <Comparison data={page.loading} />
      <section className={styles.resources} id="resources">
        <div>
          <h2 className={styles.heading}>{page.orderForm.title}</h2>
          <p>{page.orderForm.text}</p>
        </div>
        <div className={styles.links}>
          <DownloadLink file="ppe-bulk-order-form.xlsx" label="Excel · XLSX (EN)" source="page-wholesale-ppe" />
          <DownloadLink file="ppe-bulk-order-form.csv" label="CSV (EN)" source="page-wholesale-ppe" />
          <Link href="/tools/ppe-calculator">{page.calculator}<ArrowRight size={18} aria-hidden /></Link>
          <Link href="/tools/footwear-size-allocation">{page.sizeAllocation}<ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>
      <Comparison data={page.terms} />
    </>
  )
}

export function OemGuide({ content }: GuideProps) {
  const page = content['oem-custom-ppe']
  return (
    <>
      <Summary block={page.capability} />
      <Comparison data={page.marking} />
      <Comparison data={page.samples} estimate={content.estimateNote} />
      <MiningOrderExample placement="oem" />
      <Summary block={page.packaging} />
      <section className={styles.resources} id="resources">
        <div>
          <h2 className={styles.heading}>{page.preview.title}</h2>
          <p>{page.preview.text}</p>
        </div>
        <Link href="/tools/ppe-logo-preview" className={about.button}>
          {page.shortcut}<ArrowRight size={18} aria-hidden />
        </Link>
      </section>
      <Process steps={page.process} />
    </>
  )
}

export function QualityGuide({ content }: GuideProps) {
  const t = useTranslations('About')
  const page = content['quality-certifications']
  return (
    <>
      <Summary block={page.scope} />
      <dl className={styles.audit}>
        {getCertifications(t).map(({ mark, label }) => (
          <div key={mark}><dt>{mark}</dt><dd>{label}</dd></div>
        ))}
      </dl>
      <Comparison data={page.standards} />
      <Process steps={page.process} />
      <div className={styles.inspection}>
        <p>{page.inspection}</p>
        <figure className={about.qualityCertificate}>
          <div className={about.qualityCertificateFrame}>
            <Image
              src={aboutImageUrls.zhengshu}
              alt={t('laifappeBusinessLicenseAndPpeCertificateDocuments')}
              fill
              sizes="(max-width: 860px) 100vw, 42vw"
            />
          </div>
          <figcaption>{t('certificateAndReportExamplesShownForBuyerReview')}</figcaption>
        </figure>
      </div>
      <section className={styles.resources} id="resources">
        <div>
          <h2 className={styles.heading}>{page.verification.title}</h2>
          <p>{page.verification.text}</p>
        </div>
        <div className={styles.links}>
          <DownloadLink file="9009v-module-b-certificate-annex.png" label={`${page.annex} · PNG`} source="page-quality-certifications" />
          <Link href="/downloads/construction-ppe-rfq-template">{page.construction}<ArrowRight size={18} aria-hidden /></Link>
          <DownloadLink file="ppe-sample-approval-pre-shipment-checklist.txt" label={`${page.checklist} · TXT (EN)`} source="page-quality-certifications" />
          <Link href="/tools/compliance-checker">{page.compliance}<ArrowRight size={18} aria-hidden /></Link>
          <Link href="/tools/glove-marking-decoder">{page.gloveDecoder}<ArrowRight size={18} aria-hidden /></Link>
          <Link href="/tools/hard-hat-class-decoder">{page.helmetDecoder}<ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>
    </>
  )
}
