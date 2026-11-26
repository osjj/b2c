import type {
  CatalogDTO,
  CatalogItemInput,
  CatalogLanguage,
  CatalogPageLayout,
  CatalogSectionInput,
} from './types'

export type ResolvedImageMap = Map<string, string>

export interface RenderCatalogHtmlOptions {
  watermark?: boolean
  resolvedImages?: ResolvedImageMap
}

export interface RenderedCatalogDocument {
  html: string
  pageCount: number
}

function escapeHtml(value: string | null | undefined): string {
  if (!value) return ''
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function resolveImg(
  url: string | null | undefined,
  privateKey: string | undefined,
  map?: ResolvedImageMap,
): string {
  const lookup = privateKey || url || ''
  if (!lookup) return ''
  if (map?.has(lookup)) return map.get(lookup) || ''
  return url || ''
}

function displayItemName(item: CatalogItemInput, language: CatalogLanguage): { primary: string; secondary: string } {
  const en = item.nameEn?.trim() || ''
  const zh = item.nameZh?.trim() || ''
  if (language === 'CHINESE') {
    return { primary: zh || en || '未命名产品', secondary: '' }
  }
  if (language === 'BILINGUAL') {
    return { primary: en || zh || 'Untitled Product', secondary: en && zh ? zh : '' }
  }
  return { primary: en || zh || 'Untitled Product', secondary: '' }
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

function itemsPerPage(layout: CatalogPageLayout): number {
  if (layout === 'DETAIL_1') return 1
  if (layout === 'GRID_2') return 2
  return 4
}

function renderCardGrid4(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  resolvedImages?: ResolvedImageMap,
): string {
  const { primary, secondary } = displayItemName(item, catalog.language)
  const firstImage = item.images[0]
  const imgSrc = firstImage ? resolveImg(firstImage.url, firstImage.privateQuotationKey, resolvedImages) : ''
  const layoutCfg = catalog.layoutConfig
  const specs = item.specifications.slice(0, 5)
  const certs = layoutCfg.showCertifications ? item.certifications.slice(0, 4) : []
  const showPrice = (layoutCfg.showPrice || item.showPrice) && Boolean(item.priceText)

  return `
    <article class="card-grid4">
      <div class="card-grid4-media">
        ${
          imgSrc
            ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(primary)}" />`
            : `<div class="img-placeholder">NO IMAGE</div>`
        }
        ${
          layoutCfg.showSku && (item.model || item.sku)
            ? `<span class="sku-pill">${escapeHtml(item.model || item.sku)}</span>`
            : ''
        }
      </div>
      <div class="card-grid4-body">
        <div class="card-title-group">
          <h3 class="card-title">${escapeHtml(primary)}</h3>
          ${secondary ? `<p class="card-subtitle">${escapeHtml(secondary)}</p>` : ''}
        </div>
        ${
          certs.length
            ? `<div class="cert-row">${certs
                .map((c) => `<span class="cert-badge">${escapeHtml(c)}</span>`)
                .join('')}</div>`
            : ''
        }
        ${
          specs.length
            ? `<dl class="spec-list-compact">${specs
                .map(
                  (s) =>
                    `<div class="spec-row"><dt>${escapeHtml(s.label)}</dt><dd>${escapeHtml(s.value)}</dd></div>`,
                )
                .join('')}</dl>`
            : item.summary
              ? `<p class="card-summary">${escapeHtml(item.summary)}</p>`
              : ''
        }
        <div class="card-footer-bar">
          ${
            layoutCfg.showMoq && item.moqText
              ? `<span class="meta-chip"><strong>MOQ:</strong> ${escapeHtml(item.moqText)}</span>`
              : `<span></span>`
          }
          ${showPrice ? `<span class="price-chip">${escapeHtml(item.priceText)}</span>` : ''}
        </div>
      </div>
    </article>
  `
}

function renderCardGrid2(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  resolvedImages?: ResolvedImageMap,
): string {
  const { primary, secondary } = displayItemName(item, catalog.language)
  const mainImg = item.images[0]
  const mainSrc = mainImg ? resolveImg(mainImg.url, mainImg.privateQuotationKey, resolvedImages) : ''
  const thumbs = item.images.slice(1, 3)
  const layoutCfg = catalog.layoutConfig
  const specs = item.specifications.slice(0, 8)
  const certs = layoutCfg.showCertifications ? item.certifications.slice(0, 6) : []
  const showPrice = (layoutCfg.showPrice || item.showPrice) && Boolean(item.priceText)

  return `
    <article class="card-grid2">
      <div class="card-grid2-media-col">
        <div class="card-grid2-main-img">
          ${
            mainSrc
              ? `<img src="${escapeHtml(mainSrc)}" alt="${escapeHtml(primary)}" />`
              : `<div class="img-placeholder">NO IMAGE</div>`
          }
        </div>
        ${
          thumbs.length
            ? `<div class="card-grid2-thumbs">${thumbs
                .map((img) => {
                  const src = resolveImg(img.url, img.privateQuotationKey, resolvedImages)
                  return src ? `<div class="thumb-box"><img src="${escapeHtml(src)}" alt="" /></div>` : ''
                })
                .join('')}</div>`
            : ''
        }
      </div>
      <div class="card-grid2-info-col">
        <div class="card-grid2-header">
          ${
            layoutCfg.showSku && (item.model || item.sku)
              ? `<span class="model-tag">${escapeHtml([item.model, item.sku].filter(Boolean).join(' · '))}</span>`
              : ''
          }
          <h3 class="card-grid2-title">${escapeHtml(primary)}</h3>
          ${secondary ? `<p class="card-grid2-subtitle">${escapeHtml(secondary)}</p>` : ''}
        </div>
        ${item.summary ? `<p class="card-grid2-summary">${escapeHtml(item.summary)}</p>` : ''}
        ${
          certs.length
            ? `<div class="cert-row">${certs
                .map((c) => `<span class="cert-badge">${escapeHtml(c)}</span>`)
                .join('')}</div>`
            : ''
        }
        ${
          specs.length
            ? `<table class="spec-table"><tbody>${specs
                .map(
                  (s) =>
                    `<tr><th>${escapeHtml(s.label)}</th><td>${escapeHtml(s.value)}</td></tr>`,
                )
                .join('')}</tbody></table>`
            : ''
        }
        <div class="card-footer-bar">
          ${
            layoutCfg.showMoq && item.moqText
              ? `<span class="meta-chip"><strong>MOQ:</strong> ${escapeHtml(item.moqText)}</span>`
              : `<span></span>`
          }
          ${showPrice ? `<span class="price-chip">${escapeHtml(item.priceText)}</span>` : ''}
        </div>
      </div>
    </article>
  `
}

function renderCardDetail1(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  resolvedImages?: ResolvedImageMap,
): string {
  const { primary, secondary } = displayItemName(item, catalog.language)
  const mainImg = item.images[0]
  const mainSrc = mainImg ? resolveImg(mainImg.url, mainImg.privateQuotationKey, resolvedImages) : ''
  const thumbs = item.images.slice(1, 4)
  const layoutCfg = catalog.layoutConfig
  const specs = item.specifications.slice(0, 14)
  const certs = layoutCfg.showCertifications ? item.certifications.slice(0, 8) : []
  const showPrice = (layoutCfg.showPrice || item.showPrice) && Boolean(item.priceText)

  return `
    <article class="card-detail1">
      <div class="detail1-top">
        <div class="detail1-gallery">
          <div class="detail1-main-img">
            ${
              mainSrc
                ? `<img src="${escapeHtml(mainSrc)}" alt="${escapeHtml(primary)}" />`
                : `<div class="img-placeholder">NO IMAGE</div>`
            }
          </div>
          ${
            thumbs.length
              ? `<div class="detail1-thumbs">${thumbs
                  .map((img) => {
                    const src = resolveImg(img.url, img.privateQuotationKey, resolvedImages)
                    return src ? `<div class="thumb-box"><img src="${escapeHtml(src)}" alt="" /></div>` : ''
                  })
                  .join('')}</div>`
              : ''
          }
        </div>
        <div class="detail1-head">
          ${
            layoutCfg.showSku && (item.model || item.sku)
              ? `<span class="model-tag">${escapeHtml([item.model, item.sku].filter(Boolean).join(' · '))}</span>`
              : ''
          }
          <h2 class="detail1-title">${escapeHtml(primary)}</h2>
          ${secondary ? `<p class="detail1-subtitle">${escapeHtml(secondary)}</p>` : ''}
          ${item.summary ? `<p class="detail1-summary">${escapeHtml(item.summary)}</p>` : ''}
          ${
            certs.length
              ? `<div class="cert-row">${certs
                  .map((c) => `<span class="cert-badge">${escapeHtml(c)}</span>`)
                  .join('')}</div>`
              : ''
          }
          <div class="detail1-commercial">
            ${
              layoutCfg.showMoq && item.moqText
                ? `<div class="commercial-pill"><span>MOQ</span><strong>${escapeHtml(item.moqText)}</strong></div>`
                : ''
            }
            ${
              showPrice
                ? `<div class="commercial-pill accent"><span>REF. PRICE</span><strong>${escapeHtml(item.priceText)}</strong></div>`
                : ''
            }
          </div>
        </div>
      </div>
      ${
        specs.length
          ? `<div class="detail1-specs">
              <div class="detail1-specs-title">TECHNICAL SPECIFICATIONS</div>
              <table class="spec-table large"><tbody>${specs
                .map(
                  (s) =>
                    `<tr><th>${escapeHtml(s.label)}</th><td>${escapeHtml(s.value)}</td></tr>`,
                )
                .join('')}</tbody></table>
            </div>`
          : ''
      }
    </article>
  `
}

export function renderCatalogHtml(
  catalog: CatalogDTO,
  options: RenderCatalogHtmlOptions = {},
): RenderedCatalogDocument {
  const primary = catalog.layoutConfig.primaryColor || '#183547'
  const accent = catalog.layoutConfig.accentColor || '#138B86'
  const resolved = options.resolvedImages
  const pages: string[] = []

  // 1. Cover Page
  if (catalog.layoutConfig.showCover) {
    const cover = catalog.coverConfig
    const coverImg = resolveImg(cover.coverImage, undefined, resolved)
    const logoImg = resolveImg(cover.logoUrl, undefined, resolved)

    pages.push(`
      <section class="catalog-page cover-page">
        <div class="cover-accent-strip"></div>
        <div class="cover-top">
          <div class="cover-brand">
            ${logoImg ? `<img class="cover-logo" src="${escapeHtml(logoImg)}" alt="Logo" />` : `<div class="cover-brand-mark">LAIFAPPE</div>`}
            <span class="cover-edition">${escapeHtml(cover.editionLabel)}</span>
          </div>
          <div class="cover-eyebrow">${escapeHtml(cover.eyebrow)}</div>
          <h1 class="cover-title">${escapeHtml(cover.title || catalog.title)}</h1>
          ${cover.subtitle ? `<p class="cover-subtitle">${escapeHtml(cover.subtitle)}</p>` : ''}
        </div>
        <div class="cover-visual">
          ${
            coverImg
              ? `<img src="${escapeHtml(coverImg)}" alt="Catalog Cover" />`
              : `<div class="cover-visual-fallback">
                   <div class="cover-grid-pattern"></div>
                   <div class="cover-fallback-label">INDUSTRIAL PERSONAL PROTECTIVE EQUIPMENT</div>
                 </div>`
          }
        </div>
        <div class="cover-bottom">
          <div class="cover-certs">
            ${cover.certifications.map((c) => `<span class="cover-cert-pill">${escapeHtml(c)}</span>`).join('')}
          </div>
          <div class="cover-footer-domain">${escapeHtml(catalog.backCoverConfig.website || 'www.laifappe.com')}</div>
        </div>
      </section>
    `)
  }

  // 2. Company Profile / Intro Page
  if (catalog.layoutConfig.showIntro) {
    const intro = catalog.introConfig
    const gallery = intro.galleryImages
      .map((u) => resolveImg(u, undefined, resolved))
      .filter(Boolean)

    pages.push(`
      <section class="catalog-page content-page intro-page">
        <header class="page-header">
          <span class="header-left">${escapeHtml(catalog.layoutConfig.headerText)}</span>
          <span class="header-right">COMPANY PROFILE</span>
        </header>
        <div class="intro-body-wrap">
          <div class="section-kicker">MANUFACTURING &amp; QUALITY ASSURANCE</div>
          <h2 class="intro-heading">${escapeHtml(intro.heading)}</h2>
          <p class="intro-text">${escapeHtml(intro.body).replace(/\n/g, '<br/>')}</p>
          ${
            intro.highlights.length
              ? `<div class="highlights-grid">${intro.highlights
                  .map(
                    (h) => `
                  <div class="highlight-card">
                    <div class="highlight-metric">${escapeHtml(h.metric)}</div>
                    <div class="highlight-label">${escapeHtml(h.label)}</div>
                  </div>`,
                  )
                  .join('')}</div>`
              : ''
          }
          ${
            gallery.length
              ? `<div class="intro-gallery cols-${gallery.length}">${gallery
                  .map((src) => `<div class="intro-photo"><img src="${escapeHtml(src)}" alt="Factory" /></div>`)
                  .join('')}</div>`
              : ''
          }
        </div>
        <footer class="page-footer" data-page-slot="true"></footer>
      </section>
    `)
  }

  // 3. Sections & Product Pages
  catalog.sections.forEach((section: CatalogSectionInput, sectionIndex: number) => {
    const sectionNo = String(sectionIndex + 1).padStart(2, '0')
    const effectiveLayout: CatalogPageLayout = section.layoutOverride || catalog.defaultLayout

    if (section.showDividerPage) {
      const bannerSrc = resolveImg(section.bannerImage, undefined, resolved)
      pages.push(`
        <section class="catalog-page divider-page">
          <div class="divider-top-bar"></div>
          <div class="divider-content">
            <div class="divider-number">${sectionNo}</div>
            <h2 class="divider-title">${escapeHtml(section.title)}</h2>
            ${section.subtitle ? `<p class="divider-subtitle">${escapeHtml(section.subtitle)}</p>` : ''}
            ${section.description ? `<p class="divider-desc">${escapeHtml(section.description)}</p>` : ''}
            <div class="divider-count">${section.items.length} PRODUCTS IN THIS SECTION</div>
          </div>
          ${bannerSrc ? `<div class="divider-banner"><img src="${escapeHtml(bannerSrc)}" alt="${escapeHtml(section.title)}" /></div>` : ''}
          <footer class="page-footer dark" data-page-slot="true"></footer>
        </section>
      `)
    }

    const perPage = itemsPerPage(effectiveLayout)
    const chunks = chunkArray(section.items, perPage)

    chunks.forEach((chunk, pageIdx) => {
      const cardsHtml = chunk
        .map((item) => {
          if (effectiveLayout === 'DETAIL_1') return renderCardDetail1(item, catalog, resolved)
          if (effectiveLayout === 'GRID_2') return renderCardGrid2(item, catalog, resolved)
          return renderCardGrid4(item, catalog, resolved)
        })
        .join('')

      pages.push(`
        <section class="catalog-page content-page product-page">
          <header class="page-header">
            <span class="header-left">${escapeHtml(catalog.layoutConfig.headerText)}</span>
            <span class="header-right"><strong>${sectionNo}</strong> ${escapeHtml(section.title)}</span>
          </header>
          ${
            pageIdx === 0 && !section.showDividerPage
              ? `<div class="section-inline-banner">
                   <span class="section-inline-no">${sectionNo}</span>
                   <div>
                     <h2 class="section-inline-title">${escapeHtml(section.title)}</h2>
                     ${section.subtitle ? `<p class="section-inline-sub">${escapeHtml(section.subtitle)}</p>` : ''}
                   </div>
                 </div>`
              : ''
          }
          <div class="items-stage layout-${effectiveLayout.toLowerCase()}">
            ${cardsHtml}
          </div>
          <footer class="page-footer" data-page-slot="true"></footer>
        </section>
      `)
    })
  })

  // 4. Back Cover Page
  if (catalog.layoutConfig.showBackCover) {
    const back = catalog.backCoverConfig
    pages.push(`
      <section class="catalog-page back-cover-page">
        <div class="back-top-accent"></div>
        <div class="back-main">
          <div class="back-kicker">CONTACT &amp; INQUIRIES</div>
          <h2 class="back-company">${escapeHtml(back.companyName)}</h2>
          ${back.tagline ? `<p class="back-tagline">${escapeHtml(back.tagline)}</p>` : ''}
          <div class="back-contact-grid">
            ${back.email ? `<div class="contact-item"><span>EMAIL</span><strong>${escapeHtml(back.email)}</strong></div>` : ''}
            ${back.phone ? `<div class="contact-item"><span>PHONE</span><strong>${escapeHtml(back.phone)}</strong></div>` : ''}
            ${back.whatsapp ? `<div class="contact-item"><span>WHATSAPP</span><strong>${escapeHtml(back.whatsapp)}</strong></div>` : ''}
            ${back.website ? `<div class="contact-item"><span>WEBSITE</span><strong>${escapeHtml(back.website)}</strong></div>` : ''}
            ${back.address ? `<div class="contact-item full"><span>ADDRESS</span><strong>${escapeHtml(back.address)}</strong></div>` : ''}
          </div>
        </div>
        <div class="back-bottom">
          ${back.note ? `<p class="back-note">${escapeHtml(back.note)}</p>` : ''}
        </div>
      </section>
    `)
  }

  const totalPages = pages.length
  let pageNumber = 0
  const numberedPages = pages.map((pageHtml) => {
    pageNumber += 1
    const footerContent = `<span>${escapeHtml(catalog.layoutConfig.footerText)}</span><span class="page-num">Page ${pageNumber} / ${totalPages}</span>`
    return pageHtml.replace(
      '<footer class="page-footer" data-page-slot="true"></footer>',
      `<footer class="page-footer">${footerContent}</footer>`,
    ).replace(
      '<footer class="page-footer dark" data-page-slot="true"></footer>',
      `<footer class="page-footer dark">${footerContent}</footer>`,
    )
  })

  const watermarkCss = options.watermark
    ? `.catalog-page::after { content: 'DRAFT PREVIEW'; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 64px; font-weight: 800; letter-spacing: 8px; color: rgba(24, 53, 71, 0.06); transform: rotate(-30deg); pointer-events: none; z-index: 50; }`
    : ''

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(catalog.title)}</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --primary: ${primary};
    --accent: ${accent};
    --ink: #162531;
    --muted: #526575;
    --border: #D9E2E8;
    --paper: #F4F7F9;
  }
  html, body {
    background: #E2E8EE;
    color: var(--ink);
    font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .catalog-page {
    width: 210mm;
    height: 297mm;
    position: relative;
    overflow: hidden;
    background: #FFFFFF;
    margin: 0 auto 16px;
    page-break-after: always;
    break-after: page;
    display: flex;
    flex-direction: column;
  }
  .catalog-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  @media print {
    html, body { background: #FFFFFF; }
    .catalog-page { margin: 0; box-shadow: none; }
  }
  ${watermarkCss}

  /* Cover */
  .cover-page {
    background: var(--primary);
    color: #FFFFFF;
  }
  .cover-accent-strip {
    height: 8mm;
    background: linear-gradient(90deg, var(--accent) 0%, #1DB5AE 100%);
  }
  .cover-top {
    padding: 14mm 16mm 10mm;
  }
  .cover-brand {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14mm;
  }
  .cover-logo {
    max-height: 14mm;
    max-width: 55mm;
    object-fit: contain;
  }
  .cover-brand-mark {
    font-size: 20pt;
    font-weight: 800;
    letter-spacing: 3px;
  }
  .cover-edition {
    font-size: 8.5pt;
    letter-spacing: 1.5px;
    padding: 4px 10px;
    border: 1px solid rgba(255,255,255,0.35);
    border-radius: 3px;
    color: #DDF5F3;
  }
  .cover-eyebrow {
    font-size: 10pt;
    font-weight: 700;
    letter-spacing: 2.5px;
    color: #6CE5DE;
    margin-bottom: 4mm;
  }
  .cover-title {
    font-size: 32pt;
    line-height: 1.12;
    font-weight: 800;
    margin-bottom: 5mm;
  }
  .cover-subtitle {
    font-size: 11.5pt;
    line-height: 1.5;
    color: rgba(255,255,255,0.82);
    max-width: 165mm;
  }
  .cover-visual {
    flex: 1;
    margin: 4mm 16mm 8mm;
    border-radius: 4mm;
    overflow: hidden;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.14);
    position: relative;
  }
  .cover-visual img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .cover-visual-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle at 30% 30%, rgba(19, 139, 134, 0.45), rgba(14, 34, 48, 0.95));
  }
  .cover-fallback-label {
    font-size: 11pt;
    letter-spacing: 3px;
    color: rgba(255,255,255,0.6);
    font-weight: 700;
  }
  .cover-bottom {
    padding: 6mm 16mm 12mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8mm;
  }
  .cover-certs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .cover-cert-pill {
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.8px;
    padding: 4px 9px;
    background: rgba(255,255,255,0.12);
    border-left: 3px solid var(--accent);
    color: #FFFFFF;
  }
  .cover-footer-domain {
    font-size: 9.5pt;
    font-weight: 600;
    color: rgba(255,255,255,0.85);
    white-space: nowrap;
  }

  /* Header / Footer */
  .content-page {
    padding: 0 12mm;
  }
  .page-header {
    height: 15mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid var(--primary);
    font-size: 8pt;
    color: var(--muted);
    letter-spacing: 0.6px;
    flex-shrink: 0;
  }
  .page-header .header-right {
    color: var(--primary);
    font-weight: 600;
  }
  .page-header .header-right strong {
    color: var(--accent);
    margin-right: 4px;
  }
  .page-footer {
    height: 12mm;
    margin-top: auto;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 7.5pt;
    color: var(--muted);
    flex-shrink: 0;
  }
  .page-footer .page-num {
    font-weight: 700;
    color: var(--primary);
  }
  .page-footer.dark {
    border-top-color: rgba(255,255,255,0.2);
    color: rgba(255,255,255,0.75);
    padding: 0 14mm;
  }
  .page-footer.dark .page-num {
    color: #FFFFFF;
  }

  /* Intro Page */
  .intro-body-wrap {
    padding: 10mm 0 6mm;
    display: flex;
    flex-direction: column;
    gap: 7mm;
    flex: 1;
  }
  .section-kicker {
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 2px;
    color: var(--accent);
  }
  .intro-heading {
    font-size: 22pt;
    color: var(--primary);
    line-height: 1.2;
  }
  .intro-text {
    font-size: 10pt;
    line-height: 1.7;
    color: #2B3D4B;
  }
  .highlights-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 5mm;
  }
  .highlight-card {
    background: var(--paper);
    border-left: 4px solid var(--accent);
    padding: 5mm 6mm;
    border-radius: 2mm;
  }
  .highlight-metric {
    font-size: 18pt;
    font-weight: 800;
    color: var(--primary);
    margin-bottom: 2mm;
  }
  .highlight-label {
    font-size: 9pt;
    color: var(--muted);
  }
  .intro-gallery {
    display: grid;
    gap: 4mm;
    margin-top: 2mm;
  }
  .intro-gallery.cols-1 { grid-template-columns: 1fr; }
  .intro-gallery.cols-2 { grid-template-columns: repeat(2, 1fr); }
  .intro-gallery.cols-3 { grid-template-columns: repeat(3, 1fr); }
  .intro-photo {
    height: 62mm;
    border-radius: 2.5mm;
    overflow: hidden;
    border: 1px solid var(--border);
  }
  .intro-photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Section Divider */
  .divider-page {
    background: var(--primary);
    color: #FFFFFF;
  }
  .divider-top-bar {
    height: 6mm;
    background: var(--accent);
  }
  .divider-content {
    padding: 24mm 16mm 10mm;
  }
  .divider-number {
    font-size: 56pt;
    font-weight: 900;
    line-height: 1;
    color: rgba(108, 229, 222, 0.35);
    margin-bottom: 4mm;
  }
  .divider-title {
    font-size: 30pt;
    font-weight: 800;
    margin-bottom: 4mm;
  }
  .divider-subtitle {
    font-size: 13pt;
    color: #9EE8E3;
    margin-bottom: 5mm;
  }
  .divider-desc {
    font-size: 10pt;
    line-height: 1.6;
    color: rgba(255,255,255,0.82);
    max-width: 155mm;
  }
  .divider-count {
    margin-top: 8mm;
    display: inline-block;
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 1.5px;
    padding: 5px 12px;
    background: rgba(255,255,255,0.12);
    border-radius: 3px;
  }
  .divider-banner {
    margin: 4mm 16mm 10mm;
    flex: 1;
    border-radius: 3mm;
    overflow: hidden;
  }
  .divider-banner img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Section Inline Banner */
  .section-inline-banner {
    display: flex;
    align-items: center;
    gap: 4mm;
    margin-top: 4mm;
    padding: 3mm 4mm;
    background: var(--paper);
    border-left: 4px solid var(--accent);
    border-radius: 1.5mm;
    flex-shrink: 0;
  }
  .section-inline-no {
    font-size: 16pt;
    font-weight: 900;
    color: var(--accent);
    line-height: 1;
  }
  .section-inline-title {
    font-size: 13pt;
    font-weight: 800;
    color: var(--primary);
  }
  .section-inline-sub {
    font-size: 8.5pt;
    color: var(--muted);
    margin-top: 1px;
  }

  /* Product Stages */
  .items-stage {
    flex: 1;
    padding: 4mm 0;
    display: grid;
    gap: 4.5mm;
    min-height: 0;
  }
  .items-stage.layout-grid_4 {
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: repeat(2, 1fr);
  }
  .items-stage.layout-grid_2 {
    grid-template-columns: 1fr;
    grid-template-rows: repeat(2, 1fr);
  }
  .items-stage.layout-detail_1 {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr;
  }

  /* GRID_4 Card */
  .card-grid4 {
    border: 1px solid var(--border);
    border-radius: 2.5mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: #FFFFFF;
  }
  .card-grid4-media {
    height: 48mm;
    background: #FFFFFF;
    border-bottom: 1px solid var(--border);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 3mm;
  }
  .card-grid4-media img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .sku-pill {
    position: absolute;
    top: 2.5mm;
    left: 2.5mm;
    background: var(--primary);
    color: #FFFFFF;
    font-size: 7pt;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 2px;
    letter-spacing: 0.4px;
  }
  .card-grid4-body {
    flex: 1;
    padding: 3mm 3.5mm;
    display: flex;
    flex-direction: column;
    gap: 2mm;
    background: #FCFDFE;
  }
  .card-title {
    font-size: 9.5pt;
    font-weight: 800;
    color: var(--primary);
    line-height: 1.25;
  }
  .card-subtitle {
    font-size: 8pt;
    color: var(--muted);
    margin-top: 1px;
  }
  .cert-row {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  .cert-badge {
    font-size: 6.5pt;
    font-weight: 700;
    padding: 1.5px 5px;
    border-radius: 2px;
    background: #E6F5F4;
    color: var(--accent);
    border: 1px solid #BEE5E2;
  }
  .spec-list-compact {
    display: flex;
    flex-direction: column;
    gap: 1.2mm;
    margin-top: 1mm;
  }
  .spec-list-compact .spec-row {
    display: flex;
    justify-content: space-between;
    gap: 3mm;
    font-size: 7.4pt;
    border-bottom: 1px dashed #E5ECF0;
    padding-bottom: 1mm;
  }
  .spec-list-compact dt {
    color: var(--muted);
    font-weight: 600;
    white-space: nowrap;
  }
  .spec-list-compact dd {
    color: var(--ink);
    text-align: right;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-summary {
    font-size: 7.5pt;
    line-height: 1.45;
    color: var(--muted);
  }
  .card-footer-bar {
    margin-top: auto;
    padding-top: 1.5mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 7.5pt;
  }
  .meta-chip {
    color: var(--muted);
  }
  .price-chip {
    font-weight: 800;
    color: var(--accent);
    font-size: 8.5pt;
  }

  /* GRID_2 Card */
  .card-grid2 {
    border: 1px solid var(--border);
    border-radius: 2.5mm;
    overflow: hidden;
    display: grid;
    grid-template-columns: 68mm 1fr;
    background: #FFFFFF;
  }
  .card-grid2-media-col {
    background: #FFFFFF;
    border-right: 1px solid var(--border);
    padding: 4mm;
    display: flex;
    flex-direction: column;
    gap: 3mm;
  }
  .card-grid2-main-img {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }
  .card-grid2-main-img img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .card-grid2-thumbs {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 2.5mm;
    height: 22mm;
  }
  .thumb-box {
    border: 1px solid var(--border);
    border-radius: 1.5mm;
    padding: 1.5mm;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #FFFFFF;
  }
  .thumb-box img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .card-grid2-info-col {
    padding: 4.5mm 5mm;
    display: flex;
    flex-direction: column;
    gap: 2.5mm;
    background: #FCFDFE;
  }
  .model-tag {
    display: inline-block;
    font-size: 7.2pt;
    font-weight: 700;
    color: #FFFFFF;
    background: var(--primary);
    padding: 2px 7px;
    border-radius: 2px;
    margin-bottom: 1.5mm;
  }
  .card-grid2-title {
    font-size: 12pt;
    font-weight: 800;
    color: var(--primary);
    line-height: 1.25;
  }
  .card-grid2-subtitle {
    font-size: 9pt;
    color: var(--muted);
  }
  .card-grid2-summary {
    font-size: 8pt;
    line-height: 1.45;
    color: #364B5C;
  }
  .spec-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 7.6pt;
  }
  .spec-table th, .spec-table td {
    padding: 1.6mm 2.5mm;
    border: 1px solid #E3EBF0;
    text-align: left;
  }
  .spec-table th {
    width: 34%;
    background: var(--paper);
    color: var(--primary);
    font-weight: 700;
  }
  .spec-table.large {
    font-size: 8.8pt;
  }
  .spec-table.large th, .spec-table.large td {
    padding: 2.5mm 3.5mm;
  }

  /* DETAIL_1 Card */
  .card-detail1 {
    border: 1px solid var(--border);
    border-radius: 2.5mm;
    padding: 6mm;
    display: flex;
    flex-direction: column;
    gap: 6mm;
    background: #FFFFFF;
  }
  .detail1-top {
    display: grid;
    grid-template-columns: 82mm 1fr;
    gap: 6mm;
  }
  .detail1-gallery {
    display: flex;
    flex-direction: column;
    gap: 3mm;
  }
  .detail1-main-img {
    height: 76mm;
    border: 1px solid var(--border);
    border-radius: 2mm;
    padding: 3mm;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .detail1-main-img img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .detail1-thumbs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2.5mm;
    height: 22mm;
  }
  .detail1-head {
    display: flex;
    flex-direction: column;
    gap: 3mm;
  }
  .detail1-title {
    font-size: 17pt;
    font-weight: 800;
    color: var(--primary);
    line-height: 1.2;
  }
  .detail1-subtitle {
    font-size: 11pt;
    color: var(--muted);
  }
  .detail1-summary {
    font-size: 9pt;
    line-height: 1.6;
    color: #364B5C;
  }
  .detail1-commercial {
    display: flex;
    gap: 3mm;
    margin-top: auto;
  }
  .commercial-pill {
    background: var(--paper);
    border: 1px solid var(--border);
    padding: 2.5mm 4mm;
    border-radius: 2mm;
    display: flex;
    flex-direction: column;
  }
  .commercial-pill.accent {
    background: #E6F5F4;
    border-color: #BEE5E2;
  }
  .commercial-pill span {
    font-size: 6.8pt;
    font-weight: 700;
    color: var(--muted);
  }
  .commercial-pill strong {
    font-size: 10pt;
    color: var(--primary);
  }
  .detail1-specs-title {
    font-size: 8.5pt;
    font-weight: 800;
    letter-spacing: 1.2px;
    color: var(--accent);
    margin-bottom: 2.5mm;
  }

  .img-placeholder {
    font-size: 8pt;
    color: #9AAAB7;
    font-weight: 700;
    letter-spacing: 1px;
  }

  /* Back Cover */
  .back-cover-page {
    background: var(--primary);
    color: #FFFFFF;
  }
  .back-top-accent {
    height: 6mm;
    background: var(--accent);
  }
  .back-main {
    padding: 36mm 18mm 12mm;
    flex: 1;
  }
  .back-kicker {
    font-size: 9.5pt;
    font-weight: 700;
    letter-spacing: 2.5px;
    color: #6CE5DE;
    margin-bottom: 5mm;
  }
  .back-company {
    font-size: 24pt;
    font-weight: 800;
    line-height: 1.25;
    margin-bottom: 4mm;
  }
  .back-tagline {
    font-size: 11pt;
    color: rgba(255,255,255,0.8);
    margin-bottom: 14mm;
    max-width: 155mm;
  }
  .back-contact-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6mm;
    padding: 8mm;
    background: rgba(255,255,255,0.07);
    border-radius: 3mm;
    border: 1px solid rgba(255,255,255,0.14);
  }
  .contact-item {
    display: flex;
    flex-direction: column;
    gap: 2mm;
  }
  .contact-item.full {
    grid-column: 1 / -1;
  }
  .contact-item span {
    font-size: 7.5pt;
    letter-spacing: 1.5px;
    color: #6CE5DE;
    font-weight: 700;
  }
  .contact-item strong {
    font-size: 10.5pt;
    font-weight: 600;
    color: #FFFFFF;
  }
  .back-bottom {
    padding: 8mm 18mm 14mm;
    border-top: 1px solid rgba(255,255,255,0.14);
  }
  .back-note {
    font-size: 8pt;
    line-height: 1.6;
    color: rgba(255,255,255,0.65);
  }
</style>
</head>
<body>
${numberedPages.join('\n')}
</body>
</html>`

  return { html, pageCount: totalPages }
}
