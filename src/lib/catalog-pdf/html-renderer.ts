import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { deriveCatalogPalette } from './themes'
import type {
  CatalogDTO,
  CatalogItemInput,
  CatalogLanguage,
  CatalogPageLayout,
  CatalogSectionInput,
  CatalogThemePreset,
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

interface CatalogLabels {
  companyProfile: string
  manufacturingKicker: string
  contentsTitle: string
  contentsKicker: string
  contentsHeader: string
  directoryTitle: string
  productsUnit: (count: number) => string
  categoriesUnit: (count: number) => string
  sectionProducts: (count: number) => string
  featuredInSection: string
  techSpecs: string
  moqLabel: string
  refPriceLabel: string
  viewDetailsLabel: string
  viewDetailsShortLabel: string
  contactKicker: string
  emailLabel: string
  phoneLabel: string
  whatsappLabel: string
  websiteLabel: string
  addressLabel: string
  noImage: string
  detailFootnote: string
  pillars: Array<{ title: string; desc: string }>
}

function getLabels(language: CatalogLanguage): CatalogLabels {
  if (language === 'CHINESE') {
    return {
      companyProfile: '企业实力简介',
      manufacturingKicker: '制造体系与品质保障 · MANUFACTURING & QA',
      contentsTitle: '产品目录总览',
      contentsKicker: 'CATALOG DIRECTORY',
      contentsHeader: '目录索引',
      directoryTitle: '产品章节索引',
      productsUnit: () => '款产品',
      categoriesUnit: () => '大类目',
      sectionProducts: (n) => `本章节共收录 ${n} 款核心产品`,
      featuredInSection: '本章节核心产品一览',
      techSpecs: '技术规格与关键参数',
      moqLabel: '起订量',
      refPriceLabel: '参考价',
      viewDetailsLabel: '查看详情',
      viewDetailsShortLabel: '详情',
      contactKicker: '商务合作与询盘联系',
      emailLabel: '业务邮箱',
      phoneLabel: '联系电话',
      whatsappLabel: 'WHATSAPP',
      websiteLabel: '官方网站',
      addressLabel: '公司 / 工厂地址',
      noImage: '暂无图片',
      detailFootnote: '支持 OEM / ODM 定制标识、包装与大货混装出口 · 详询销售获取最新 FOB / CIF 报价',
      pillars: [
        { title: '源头工厂直供', desc: '稳定产能与阶梯批发价' },
        { title: 'OEM / ODM 定制', desc: '支持 Logo、配色与包装定制' },
        { title: '出货全检品控', desc: '批次留样与装柜前严格检验' },
        { title: '国际标准认证', desc: '符合 CE / EN / ANSI 出口规范' },
      ],
    }
  }

  return {
    companyProfile: 'COMPANY PROFILE',
    manufacturingKicker: 'MANUFACTURING & QUALITY SYSTEM',
    contentsTitle: 'Table of Contents',
    contentsKicker: 'CATALOG DIRECTORY',
    contentsHeader: 'CONTENTS',
    directoryTitle: 'CATALOG DIRECTORY',
    productsUnit: (n) => (n === 1 ? 'PRODUCT' : 'PRODUCTS'),
    categoriesUnit: (n) => (n === 1 ? 'CATEGORY' : 'CATEGORIES'),
    sectionProducts: (n) => `${n} ${n === 1 ? 'PRODUCT' : 'PRODUCTS'} IN THIS SECTION`,
    featuredInSection: 'FEATURED MODELS IN THIS CHAPTER',
    techSpecs: 'TECHNICAL SPECIFICATIONS',
    moqLabel: 'MOQ',
    refPriceLabel: 'REF. PRICE',
    viewDetailsLabel: 'VIEW DETAILS',
    viewDetailsShortLabel: 'DETAILS',
    contactKicker: 'GLOBAL SALES & OEM INQUIRIES',
    emailLabel: 'EMAIL',
    phoneLabel: 'PHONE',
    whatsappLabel: 'WHATSAPP',
    websiteLabel: 'WEBSITE',
    addressLabel: 'HEADQUARTERS & FACTORY',
    noImage: 'NO IMAGE',
    detailFootnote: 'OEM / ODM branding, custom packaging & container consolidation available on request.',
    pillars: [
      { title: 'Direct Factory Supply', desc: 'Consistent production & wholesale tiers' },
      { title: 'OEM / ODM Support', desc: 'Custom logo, labeling & retail cartons' },
      { title: 'Pre-Shipment QC', desc: 'Batch inspection before every dispatch' },
      { title: 'Global Compliance', desc: 'CE, EN ISO & ANSI certified standards' },
    ],
  }
}

let cachedFontCss: string | null = null

const CATALOG_LOCAL_FONTS = [
  { family: 'Catalog Anton', filename: 'anton-latin.woff2', weight: '400' },
  { family: 'Catalog Barlow Condensed', filename: 'barlow-condensed-600-latin.woff2', weight: '600' },
  { family: 'Catalog Barlow Condensed', filename: 'barlow-condensed-700-latin.woff2', weight: '700' },
  { family: 'Catalog Archivo', filename: 'archivo-latin.woff2', weight: '100 900' },
] as const

function getEmbeddedFontCss(): string {
  if (cachedFontCss !== null) return cachedFontCss
  const fontDir = resolve(process.cwd(), 'public', 'fonts', 'catalog')
  const rules: string[] = []

  for (const font of CATALOG_LOCAL_FONTS) {
    try {
      const b64 = readFileSync(resolve(fontDir, font.filename)).toString('base64')
      rules.push(`@font-face {
  font-family: '${font.family}';
  src: url('data:font/woff2;base64,${b64}') format('woff2');
  font-weight: ${font.weight};
  font-style: normal;
  font-display: swap;
}`)
    } catch {
      // Fall back to system sans-serif if local font file is unavailable
    }
  }

  cachedFontCss = rules.join('\n')
  return cachedFontCss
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

function resolveProductDetailUrl(
  rawUrl: string | null | undefined,
  fallbackSiteUrl?: string | null,
): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null
    }
    if (trimmed.startsWith('/')) {
      const rawBase = (fallbackSiteUrl || '').trim() || 'https://www.laifappe.com'
      const normalizedBase = /^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`
      const parsed = new URL(trimmed, normalizedBase)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null
    }
    if (/^www\./i.test(trimmed)) {
      const parsed = new URL(`https://${trimmed}`)
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}

function displayItemName(
  item: CatalogItemInput,
  language: CatalogLanguage,
): { primary: string; secondary: string } {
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
  if (layout === 'GRID_6') return 6
  if (layout === 'GRID_9') return 9
  if (layout === 'GRID_12') return 12
  return 4
}

// Inline crisp geometric SVG icons (zero external dependencies)
const ICONS = {
  shieldCheck: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1.5L13.5 3.8V7.7C13.5 11.1 11.1 13.7 8 14.7C4.9 13.7 2.5 11.1 2.5 7.7V3.8L8 1.5Z"/><path d="M5.6 8.1L7.3 9.8L10.6 6.3"/></svg>`,
  mail: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="15" height="11" rx="1.8"/><path d="M3.2 5.4L10 10.6L16.8 5.4"/></svg>`,
  phone: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 3.5H7.2L8.6 7.1L6.7 8.4C7.7 10.5 9.5 12.3 11.6 13.3L12.9 11.4L16.5 12.8V15.8C16.5 16.5 15.9 17 15.2 17C8.4 16.6 3.4 11.6 3 4.8C3 4.1 3.5 3.5 4.2 3.5Z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.8A7.2 7.2 0 0 1 16.2 13.6L17 17.2L13.3 16.4A7.2 7.2 0 1 1 10 2.8Z"/><path d="M7.6 7.5C7.9 9.7 9.9 11.7 12.1 12.1"/></svg>`,
  globe: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="7.2"/><path d="M2.8 10H17.2"/><path d="M10 2.8C12 4.8 13.1 7.3 13.1 10C13.1 12.7 12 15.2 10 17.2C8 15.2 6.9 12.7 6.9 10C6.9 7.3 8 4.8 10 2.8Z"/></svg>`,
  pin: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17.2C10 17.2 15.5 12.5 15.5 8.3A5.5 5.5 0 1 0 4.5 8.3C4.5 12.5 10 17.2 10 17.2Z"/><circle cx="10" cy="8.3" r="2"/></svg>`,
  checkSquare: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="2"/><path d="M5.2 8.2L7.1 10.1L10.9 6.1"/></svg>`,
  arrowUpRight: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 11.5L11.5 4.5"/><path d="M5.5 4.5H11.5V10.5"/></svg>`,
} as const

interface DirectoryEntry {
  sectionNo: string
  title: string
  subtitle: string
  itemCount: number
  startPage: number
}

function renderCardGrid4(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
  resolvedImages?: ResolvedImageMap,
): string {
  const { primary, secondary } = displayItemName(item, catalog.language)
  const firstImage = item.images[0]
  const imgSrc = firstImage ? resolveImg(firstImage.url, firstImage.privateQuotationKey, resolvedImages) : ''
  const layoutCfg = catalog.layoutConfig
  const specs = item.specifications.slice(0, 5)
  const certs = layoutCfg.showCertifications ? item.certifications.slice(0, 4) : []
  const showPrice = (layoutCfg.showPrice || item.showPrice) && Boolean(item.priceText)
  const detailHref = resolveProductDetailUrl(item.productUrl, catalog.backCoverConfig.website)
  const modelCode = layoutCfg.showSku ? item.model || item.sku || '' : ''
  const secondaryCode = layoutCfg.showSku && item.model && item.sku && item.model !== item.sku ? item.sku : ''

  const hasTopbar = Boolean(modelCode || secondaryCode)
  const hasMoq = layoutCfg.showMoq && Boolean(item.moqText)
  const hasFooter = hasMoq || showPrice || Boolean(detailHref)
  const soloDetail = !hasMoq && !showPrice && Boolean(detailHref)

  return `
    <article class="card-grid4">
      ${
        hasTopbar
          ? `<div class="card-grid4-topbar">
               <span class="card-code-badge">${escapeHtml(modelCode)}</span>
               ${secondaryCode ? `<span class="card-sku-sub">${escapeHtml(secondaryCode)}</span>` : '<span class="card-topbar-dot"></span>'}
             </div>`
          : `<div class="card-accent-strip"></div>`
      }
      <div class="card-grid4-media">
        <span class="stage-corner tl"></span>
        <span class="stage-corner br"></span>
        ${
          imgSrc
            ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(primary)}" />`
            : `<div class="img-placeholder">${escapeHtml(labels.noImage)}</div>`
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
        ${
          hasFooter
            ? `<div class="card-footer-bar${soloDetail ? ' solo-action' : ''}">
                 ${
                   hasMoq
                     ? `<span class="meta-chip"><span class="meta-label">${escapeHtml(labels.moqLabel)}</span><strong>${escapeHtml(item.moqText)}</strong></span>`
                     : soloDetail
                       ? ''
                       : `<span></span>`
                 }
                 <div class="card-footer-actions">
                   ${showPrice ? `<span class="price-chip">${escapeHtml(item.priceText)}</span>` : ''}
                   ${
                     detailHref
                       ? `<a class="detail-link-btn" href="${escapeHtml(detailHref)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(labels.viewDetailsLabel)}</span><span class="detail-link-ico">${ICONS.arrowUpRight}</span></a>`
                       : ''
                   }
                 </div>
               </div>`
            : ''
        }
      </div>
    </article>
  `
}

function renderCardCompactGrid(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
  variant: 'grid6' | 'grid9' | 'grid12',
  resolvedImages?: ResolvedImageMap,
): string {
  const isThreeCol = variant === 'grid9' || variant === 'grid12'
  const { primary, secondary } = displayItemName(item, catalog.language)
  const firstImage = item.images[0]
  const imgSrc = firstImage ? resolveImg(firstImage.url, firstImage.privateQuotationKey, resolvedImages) : ''
  const layoutCfg = catalog.layoutConfig
  const specs = item.specifications.slice(0, isThreeCol ? 2 : 3)
  const certs = layoutCfg.showCertifications ? item.certifications.slice(0, isThreeCol ? 2 : 3) : []
  const showPrice = (layoutCfg.showPrice || item.showPrice) && Boolean(item.priceText)
  const detailHref = resolveProductDetailUrl(item.productUrl, catalog.backCoverConfig.website)
  const modelCode = layoutCfg.showSku ? item.model || item.sku || '' : ''
  const secondaryCode =
    !isThreeCol && layoutCfg.showSku && item.model && item.sku && item.model !== item.sku ? item.sku : ''
  const detailLabel = isThreeCol ? labels.viewDetailsShortLabel : labels.viewDetailsLabel
  const hasTopbar = Boolean(modelCode || secondaryCode)
  const hasMoq = layoutCfg.showMoq && Boolean(item.moqText)
  const hasFooter = hasMoq || showPrice || Boolean(detailHref)
  const soloDetail = !hasMoq && !showPrice && Boolean(detailHref)

  return `
    <article class="card-${variant}">
      ${
        hasTopbar
          ? `<div class="card-${variant}-topbar">
               <span class="card-code-badge">${escapeHtml(modelCode)}</span>
               ${secondaryCode ? `<span class="card-sku-sub">${escapeHtml(secondaryCode)}</span>` : '<span class="card-topbar-dot"></span>'}
             </div>`
          : `<div class="card-accent-strip"></div>`
      }
      <div class="card-${variant}-media">
        <span class="stage-corner tl"></span>
        <span class="stage-corner br"></span>
        ${
          imgSrc
            ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(primary)}" />`
            : `<div class="img-placeholder">${escapeHtml(labels.noImage)}</div>`
        }
      </div>
      <div class="card-${variant}-body">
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
        ${
          hasFooter
            ? `<div class="card-footer-bar${soloDetail ? ' solo-action' : ''}">
                 ${
                   hasMoq
                     ? `<span class="meta-chip"><span class="meta-label">${escapeHtml(labels.moqLabel)}</span><strong>${escapeHtml(item.moqText)}</strong></span>`
                     : soloDetail
                       ? ''
                       : `<span></span>`
                 }
                 <div class="card-footer-actions">
                   ${showPrice ? `<span class="price-chip">${escapeHtml(item.priceText)}</span>` : ''}
                   ${
                     detailHref
                       ? `<a class="detail-link-btn${isThreeCol ? ' compact' : ''}" href="${escapeHtml(detailHref)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(detailLabel)}</span><span class="detail-link-ico">${ICONS.arrowUpRight}</span></a>`
                       : ''
                   }
                 </div>
               </div>`
            : ''
        }
      </div>
    </article>
  `
}

function renderCardGrid6(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
  resolvedImages?: ResolvedImageMap,
): string {
  return renderCardCompactGrid(item, catalog, labels, 'grid6', resolvedImages)
}

function renderCardGrid9(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
  resolvedImages?: ResolvedImageMap,
): string {
  return renderCardCompactGrid(item, catalog, labels, 'grid9', resolvedImages)
}

function renderCardGrid12(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
  resolvedImages?: ResolvedImageMap,
): string {
  return renderCardCompactGrid(item, catalog, labels, 'grid12', resolvedImages)
}

function renderCardGrid2(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
  resolvedImages?: ResolvedImageMap,
): string {
  const { primary, secondary } = displayItemName(item, catalog.language)
  const mainImg = item.images[0]
  const mainSrc = mainImg ? resolveImg(mainImg.url, mainImg.privateQuotationKey, resolvedImages) : ''
  const thumbs = item.images.slice(1, 3)
  const layoutCfg = catalog.layoutConfig
  const specs = item.specifications.slice(0, 7)
  const certs = layoutCfg.showCertifications ? item.certifications.slice(0, 6) : []
  const showPrice = (layoutCfg.showPrice || item.showPrice) && Boolean(item.priceText)
  const detailHref = resolveProductDetailUrl(item.productUrl, catalog.backCoverConfig.website)

  return `
    <article class="card-grid2">
      <div class="card-grid2-media-col">
        <div class="card-grid2-main-img">
          <span class="stage-corner tl"></span>
          <span class="stage-corner br"></span>
          ${
            mainSrc
              ? `<img src="${escapeHtml(mainSrc)}" alt="${escapeHtml(primary)}" />`
              : `<div class="img-placeholder">${escapeHtml(labels.noImage)}</div>`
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
              ? `<div class="model-tag-row"><span class="model-tag">${escapeHtml([item.model, item.sku].filter(Boolean).join(' · '))}</span></div>`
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
              ? `<span class="meta-chip"><span class="meta-label">${escapeHtml(labels.moqLabel)}</span><strong>${escapeHtml(item.moqText)}</strong></span>`
              : `<span></span>`
          }
          <div class="card-footer-actions">
            ${showPrice ? `<span class="price-chip large">${escapeHtml(item.priceText)}</span>` : ''}
            ${
              detailHref
                ? `<a class="detail-link-btn medium" href="${escapeHtml(detailHref)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(labels.viewDetailsLabel)}</span><span class="detail-link-ico">${ICONS.arrowUpRight}</span></a>`
                : ''
            }
          </div>
        </div>
      </div>
    </article>
  `
}

function renderCardDetail1(
  item: CatalogItemInput,
  catalog: CatalogDTO,
  labels: CatalogLabels,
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
  const detailHref = resolveProductDetailUrl(item.productUrl, catalog.backCoverConfig.website)
  const compactSpecTable = specs.length > 9

  return `
    <article class="card-detail1">
      <div class="detail1-top">
        <div class="detail1-gallery">
          <div class="detail1-main-img">
            <span class="stage-corner tl"></span>
            <span class="stage-corner br"></span>
            ${
              mainSrc
                ? `<img src="${escapeHtml(mainSrc)}" alt="${escapeHtml(primary)}" />`
                : `<div class="img-placeholder">${escapeHtml(labels.noImage)}</div>`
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
              ? `<div class="model-tag-row"><span class="model-tag">${escapeHtml([item.model, item.sku].filter(Boolean).join(' · '))}</span></div>`
              : ''
          }
          <h2 class="detail1-title">${escapeHtml(primary)}</h2>
          ${secondary ? `<p class="detail1-subtitle">${escapeHtml(secondary)}</p>` : ''}
          <div class="detail1-rule"></div>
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
                ? `<div class="commercial-pill"><span>${escapeHtml(labels.moqLabel)}</span><strong>${escapeHtml(item.moqText)}</strong></div>`
                : ''
            }
            ${
              showPrice
                ? `<div class="commercial-pill accent"><span>${escapeHtml(labels.refPriceLabel)}</span><strong>${escapeHtml(item.priceText)}</strong></div>`
                : ''
            }
            ${
              detailHref
                ? `<a class="detail-link-cta" href="${escapeHtml(detailHref)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(labels.viewDetailsLabel)}</span><span class="detail-link-ico">${ICONS.arrowUpRight}</span></a>`
                : ''
            }
          </div>
        </div>
      </div>
      ${
        specs.length
          ? `<div class="detail1-specs">
              <div class="detail1-specs-header">
                <span class="detail1-specs-title">${escapeHtml(labels.techSpecs)}</span>
                <span class="detail1-specs-count">${String(specs.length).padStart(2, '0')} SPECS</span>
              </div>
              <table class="spec-table ${compactSpecTable ? 'dense' : 'large'}"><tbody>${specs
                .map(
                  (s) =>
                    `<tr><th>${escapeHtml(s.label)}</th><td>${escapeHtml(s.value)}</td></tr>`,
                )
                .join('')}</tbody></table>
            </div>`
          : ''
      }
      <div class="detail1-footnote">
        <span class="footnote-dot"></span>
        <span>${escapeHtml(labels.detailFootnote)}</span>
      </div>
    </article>
  `
}

export function getRenderableSections(sections: CatalogSectionInput[]): CatalogSectionInput[] {
  return sections.flatMap((section) => {
    const items = section.items.filter((item) => !item.isHidden).map((item) => {
      // Neither the document nor PDF image preparation should receive supplier links.
      const publicItem = { ...item }
      delete publicItem.sourceUrl
      return publicItem
    })
    // An intentionally empty chapter can still have a standalone divider.
    if (section.items.length && !items.length) return []
    return [{ ...section, items }]
  })
}

export function renderCatalogHtml(
  catalog: CatalogDTO,
  options: RenderCatalogHtmlOptions = {},
): RenderedCatalogDocument {
  const themePreset: CatalogThemePreset = catalog.layoutConfig.themePreset || 'industrial_navy'
  const palette = deriveCatalogPalette(
    themePreset,
    catalog.layoutConfig.primaryColor,
    catalog.layoutConfig.accentColor,
  )
  const labels = getLabels(catalog.language)
  const resolved = options.resolvedImages
  const isLightCover = themePreset === 'minimal_swiss'

  // Pre-compute section starting page numbers so Cover, Intro, and TOC stay 100% accurate
  const sections = getRenderableSections(catalog.sections)
  const showToc = catalog.layoutConfig.showToc && sections.length > 0
  const totalProducts = sections.reduce((sum, s) => sum + s.items.length, 0)
  let runningPage = 1
  if (catalog.layoutConfig.showCover) runningPage += 1
  if (catalog.layoutConfig.showIntro) runningPage += 1
  if (showToc) runningPage += 1

  const directoryEntries: DirectoryEntry[] = sections.map((section, idx) => {
    const startPage = runningPage
    const effectiveLayout: CatalogPageLayout = section.layoutOverride || catalog.defaultLayout
    const productPages = Math.ceil(section.items.length / itemsPerPage(effectiveLayout))
    if (section.showDividerPage) runningPage += 1
    runningPage += productPages
    return {
      sectionNo: String(idx + 1).padStart(2, '0'),
      title: section.title,
      subtitle: section.subtitle?.trim() || '',
      itemCount: section.items.length,
      startPage,
    }
  })

  const pages: string[] = []

  // 1. Cover Page
  if (catalog.layoutConfig.showCover) {
    const cover = catalog.coverConfig
    const coverImg = resolveImg(cover.coverImage, undefined, resolved)
    const logoImg = resolveImg(cover.logoUrl, undefined, resolved)
    const telemetryText =
      sections.length > 0
        ? `${String(sections.length).padStart(2, '0')} ${labels.categoriesUnit(sections.length)} · ${totalProducts} ${labels.productsUnit(totalProducts)}`
        : ''

    pages.push(`
      <section class="catalog-page cover-page">
        <div class="cover-spine"></div>
        <div class="cover-grid-bg"></div>
        <div class="cover-top">
          <div class="cover-brand">
            <div class="cover-brand-left">
              ${
                logoImg
                  ? `<img class="cover-logo" src="${escapeHtml(logoImg)}" alt="Logo" />`
                  : `<div class="cover-brand-mark"><span class="brand-mark-box"></span>LAIFAPPE</div>`
              }
            </div>
            ${cover.editionLabel ? `<span class="cover-edition">${escapeHtml(cover.editionLabel)}</span>` : ''}
          </div>
          <div class="cover-hero-copy">
            ${
              cover.eyebrow
                ? `<div class="cover-eyebrow"><span class="eyebrow-bar"></span>${escapeHtml(cover.eyebrow)}</div>`
                : ''
            }
            <h1 class="cover-title">${escapeHtml(cover.title || catalog.title)}</h1>
            ${cover.subtitle ? `<p class="cover-subtitle">${escapeHtml(cover.subtitle)}</p>` : ''}
          </div>
        </div>
        <div class="cover-visual-wrap">
          <div class="cover-visual">
            ${
              coverImg
                ? `<img src="${escapeHtml(coverImg)}" alt="Catalog Cover" /><div class="cover-visual-scrim"></div>`
                : `<div class="cover-visual-fallback">
                     <div class="cover-fallback-ring"></div>
                     <div class="cover-fallback-label">INDUSTRIAL PERSONAL PROTECTIVE EQUIPMENT</div>
                   </div>`
            }
            ${
              telemetryText
                ? `<div class="cover-telemetry">
                     <span class="telemetry-dot"></span>
                     <span>${escapeHtml(telemetryText)}</span>
                   </div>`
                : ''
            }
          </div>
        </div>
        <div class="cover-bottom">
          <div class="cover-certs">
            ${cover.certifications
              .map(
                (c) =>
                  `<span class="cover-cert-pill"><span class="cert-ico">${ICONS.shieldCheck}</span>${escapeHtml(c)}</span>`,
              )
              .join('')}
          </div>
          <div class="cover-footer-meta">
            <span class="cover-footer-domain">${escapeHtml(catalog.backCoverConfig.website || 'www.laifappe.com')}</span>
          </div>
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
    const showInlineDirectory = !showToc && directoryEntries.length > 0
    const highlightCols = intro.highlights.length === 3 ? 3 : intro.highlights.length >= 4 ? 4 : 2

    pages.push(`
      <section class="catalog-page content-page intro-page">
        <header class="page-header">
          <span class="header-left"><span class="header-mark"></span>${escapeHtml(catalog.layoutConfig.headerText)}</span>
          <span class="header-right">${escapeHtml(labels.companyProfile)}</span>
        </header>
        <div class="intro-body-wrap${gallery.length ? '' : ' no-gallery'}">
          <div class="intro-lead-block">
            <div class="section-kicker">${escapeHtml(labels.manufacturingKicker)}</div>
            <h2 class="intro-heading">${escapeHtml(intro.heading)}</h2>
            <div class="intro-accent-rule"></div>
            <p class="intro-text">${escapeHtml(intro.body).replace(/\n/g, '<br/>')}</p>
          </div>
          ${
            intro.highlights.length
              ? `<div class="highlights-grid cols-${highlightCols}">${intro.highlights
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
          ${
            showInlineDirectory
              ? `<div class="intro-directory">
                  <div class="intro-directory-head">
                    <span class="intro-directory-title">${escapeHtml(labels.directoryTitle)}</span>
                    <span class="intro-directory-meta">${directoryEntries.length} ${escapeHtml(labels.categoriesUnit(directoryEntries.length))} · ${totalProducts} ${escapeHtml(labels.productsUnit(totalProducts))}</span>
                  </div>
                  <div class="intro-directory-list">
                    ${directoryEntries
                      .slice(0, gallery.length ? 6 : 10)
                      .map(
                        (entry) => `
                      <div class="dir-row">
                        <span class="dir-no">${entry.sectionNo}</span>
                        <span class="dir-name">
                          <strong>${escapeHtml(entry.title)}</strong>
                          ${entry.subtitle ? `<small>${escapeHtml(entry.subtitle)}</small>` : ''}
                        </span>
                        <span class="dir-dots"></span>
                        <span class="dir-count">${entry.itemCount}</span>
                        <span class="dir-page">P.${String(entry.startPage).padStart(2, '0')}</span>
                      </div>`,
                      )
                      .join('')}
                  </div>
                </div>`
              : ''
          }
          ${
            !gallery.length
              ? `<div class="intro-pillars">
                  ${labels.pillars
                    .map(
                      (p) => `
                    <div class="intro-pillar">
                      <span class="pillar-ico">${ICONS.checkSquare}</span>
                      <div>
                        <strong>${escapeHtml(p.title)}</strong>
                        <span>${escapeHtml(p.desc)}</span>
                      </div>
                    </div>`,
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>
        <footer class="page-footer" data-page-slot="true"></footer>
      </section>
    `)
  }

  // 2.5 Optional Dedicated Table of Contents Page
  if (showToc) {
    const spaciousToc = directoryEntries.length <= 6
    pages.push(`
      <section class="catalog-page content-page toc-page">
        <header class="page-header">
          <span class="header-left"><span class="header-mark"></span>${escapeHtml(catalog.layoutConfig.headerText)}</span>
          <span class="header-right">${escapeHtml(labels.contentsHeader)}</span>
        </header>
        <div class="toc-wrap${spaciousToc ? ' spacious' : ''}">
          <div class="toc-hero">
            <div class="section-kicker">${escapeHtml(labels.contentsKicker)}</div>
            <h2 class="toc-heading">${escapeHtml(labels.contentsTitle)}</h2>
            <div class="intro-accent-rule"></div>
          </div>
          <div class="toc-list">
            ${directoryEntries
              .map(
                (entry) => `
              <div class="toc-row">
                <div class="toc-no">${entry.sectionNo}</div>
                <div class="toc-info">
                  <div class="toc-title">${escapeHtml(entry.title)}</div>
                  ${entry.subtitle ? `<div class="toc-sub">${escapeHtml(entry.subtitle)}</div>` : ''}
                </div>
                <div class="toc-leader"></div>
                <div class="toc-meta">${entry.itemCount} ${escapeHtml(labels.productsUnit(entry.itemCount))}</div>
                <div class="toc-page-num">${String(entry.startPage).padStart(2, '0')}</div>
              </div>`,
              )
              .join('')}
          </div>
          ${
            spaciousToc
              ? `<div class="toc-pillars">
                  ${labels.pillars
                    .map(
                      (p) => `
                    <div class="intro-pillar">
                      <span class="pillar-ico">${ICONS.checkSquare}</span>
                      <div>
                        <strong>${escapeHtml(p.title)}</strong>
                        <span>${escapeHtml(p.desc)}</span>
                      </div>
                    </div>`,
                    )
                    .join('')}
                </div>`
              : ''
          }
          <div class="toc-summary-strip">
            <div><span>${escapeHtml(labels.categoriesUnit(directoryEntries.length))}</span><strong>${String(directoryEntries.length).padStart(2, '0')}</strong></div>
            <div><span>${escapeHtml(labels.productsUnit(totalProducts))}</span><strong>${String(totalProducts).padStart(2, '0')}</strong></div>
            <div><span>CATALOG</span><strong>${escapeHtml(catalog.coverConfig.eyebrow || catalog.title)}</strong></div>
          </div>
        </div>
        <footer class="page-footer" data-page-slot="true"></footer>
      </section>
    `)
  }

  // 3. Sections & Product Pages
  sections.forEach((section, sectionIndex) => {
    const sectionNo = String(sectionIndex + 1).padStart(2, '0')
    const effectiveLayout: CatalogPageLayout = section.layoutOverride || catalog.defaultLayout
    const tabSlot = sectionIndex % 10

    if (section.showDividerPage) {
      const bannerSrc = resolveImg(section.bannerImage, undefined, resolved)
      const previewModels = section.items.slice(0, 8)
      const remainingCount = Math.max(0, section.items.length - previewModels.length)
      const dividerFooterClass = isLightCover ? 'page-footer' : 'page-footer dark'

      pages.push(`
        <section class="catalog-page divider-page">
          <div class="divider-spine"></div>
          <div class="divider-grid-bg"></div>
          <div class="divider-watermark">${sectionNo}</div>
          <div class="divider-content">
            <div class="divider-kicker">
              <span class="divider-kicker-no">CHAPTER ${sectionNo}</span>
              <span class="divider-kicker-line"></span>
            </div>
            <h2 class="divider-title">${escapeHtml(section.title)}</h2>
            ${section.subtitle ? `<p class="divider-subtitle">${escapeHtml(section.subtitle)}</p>` : ''}
            ${section.description ? `<p class="divider-desc">${escapeHtml(section.description)}</p>` : ''}
            <div class="divider-count-row">
              <span class="divider-count">${escapeHtml(labels.sectionProducts(section.items.length))}</span>
            </div>
          </div>
          ${
            bannerSrc
              ? `<div class="divider-banner">
                   <img src="${escapeHtml(bannerSrc)}" alt="${escapeHtml(section.title)}" />
                   <div class="divider-banner-frame"></div>
                 </div>`
              : previewModels.length
                ? `<div class="divider-index-card">
                     <div class="divider-index-title">${escapeHtml(labels.featuredInSection)}</div>
                     <div class="divider-index-grid">
                       ${previewModels
                         .map((it, idx) => {
                           const name = displayItemName(it, catalog.language).primary
                           const code = it.model || it.sku || String(idx + 1).padStart(2, '0')
                           return `<div class="divider-index-item"><span class="di-code">${escapeHtml(code)}</span><span class="di-name">${escapeHtml(name)}</span></div>`
                         })
                         .join('')}
                     </div>
                     ${remainingCount > 0 ? `<div class="divider-index-more">+ ${remainingCount} MORE</div>` : ''}
                   </div>`
                : `<div class="divider-spacer"></div>`
          }
          <footer class="${dividerFooterClass}" data-page-slot="true"></footer>
        </section>
      `)
    }

    const perPage = itemsPerPage(effectiveLayout)
    const chunks = chunkArray(section.items, perPage)

    chunks.forEach((chunk, pageIdx) => {
      const hasInlineBanner = pageIdx === 0 && !section.showDividerPage
      const cardsHtml = chunk
        .map((item) => {
          if (effectiveLayout === 'DETAIL_1') return renderCardDetail1(item, catalog, labels, resolved)
          if (effectiveLayout === 'GRID_2') return renderCardGrid2(item, catalog, labels, resolved)
          if (effectiveLayout === 'GRID_6') return renderCardGrid6(item, catalog, labels, resolved)
          if (effectiveLayout === 'GRID_9') return renderCardGrid9(item, catalog, labels, resolved)
          if (effectiveLayout === 'GRID_12') return renderCardGrid12(item, catalog, labels, resolved)
          return renderCardGrid4(item, catalog, labels, resolved)
        })
        .join('')

      pages.push(`
        <section class="catalog-page content-page product-page${hasInlineBanner ? ' has-inline-banner' : ''}">
          <div class="edge-index-tab" style="top: ${30 + tabSlot * 21}mm;">
            <span>${sectionNo}</span>
          </div>
          <header class="page-header">
            <span class="header-left"><span class="header-mark"></span>${escapeHtml(catalog.layoutConfig.headerText)}</span>
            <span class="header-right"><span class="header-sec-pill">${sectionNo}</span>${escapeHtml(section.title)}</span>
          </header>
          ${
            hasInlineBanner
              ? `<div class="section-inline-banner">
                   <div class="section-inline-no">${sectionNo}</div>
                   <div class="section-inline-copy">
                     <h2 class="section-inline-title">${escapeHtml(section.title)}</h2>
                     ${section.subtitle ? `<p class="section-inline-sub">${escapeHtml(section.subtitle)}</p>` : ''}
                   </div>
                   <div class="section-inline-count">${section.items.length} ${escapeHtml(labels.productsUnit(section.items.length))}</div>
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
    const logoImg = resolveImg(catalog.coverConfig.logoUrl, undefined, resolved)
    pages.push(`
      <section class="catalog-page back-cover-page">
        <div class="back-spine"></div>
        <div class="back-grid-bg"></div>
        <div class="back-top-bar">
          ${
            logoImg
              ? `<img class="cover-logo" src="${escapeHtml(logoImg)}" alt="Logo" />`
              : `<div class="cover-brand-mark"><span class="brand-mark-box"></span>LAIFAPPE</div>`
          }
          <span class="back-edition-tag">${escapeHtml(catalog.coverConfig.eyebrow || catalog.title)}</span>
        </div>
        <div class="back-main">
          <div class="back-kicker"><span class="eyebrow-bar"></span>${escapeHtml(labels.contactKicker)}</div>
          <h2 class="back-company">${escapeHtml(back.companyName)}</h2>
          ${back.tagline ? `<p class="back-tagline">${escapeHtml(back.tagline)}</p>` : ''}

          <div class="back-pillars">
            ${labels.pillars
              .map(
                (p) => `
              <div class="back-pillar">
                <strong>${escapeHtml(p.title)}</strong>
                <span>${escapeHtml(p.desc)}</span>
              </div>`,
              )
              .join('')}
          </div>

          <div class="back-contact-grid">
            ${
              back.email
                ? `<div class="contact-item"><span class="contact-ico">${ICONS.mail}</span><div><span class="contact-label">${escapeHtml(labels.emailLabel)}</span><strong>${escapeHtml(back.email)}</strong></div></div>`
                : ''
            }
            ${
              back.phone
                ? `<div class="contact-item"><span class="contact-ico">${ICONS.phone}</span><div><span class="contact-label">${escapeHtml(labels.phoneLabel)}</span><strong>${escapeHtml(back.phone)}</strong></div></div>`
                : ''
            }
            ${
              back.whatsapp
                ? `<div class="contact-item"><span class="contact-ico">${ICONS.whatsapp}</span><div><span class="contact-label">${escapeHtml(labels.whatsappLabel)}</span><strong>${escapeHtml(back.whatsapp)}</strong></div></div>`
                : ''
            }
            ${
              back.website
                ? `<div class="contact-item"><span class="contact-ico">${ICONS.globe}</span><div><span class="contact-label">${escapeHtml(labels.websiteLabel)}</span><strong>${escapeHtml(back.website)}</strong></div></div>`
                : ''
            }
            ${
              back.address
                ? `<div class="contact-item full"><span class="contact-ico">${ICONS.pin}</span><div><span class="contact-label">${escapeHtml(labels.addressLabel)}</span><strong>${escapeHtml(back.address)}</strong></div></div>`
                : ''
            }
          </div>
        </div>
        <div class="back-bottom">
          ${back.note ? `<p class="back-note">${escapeHtml(back.note)}</p>` : ''}
        </div>
      </section>
    `)
  }

  const totalPages = pages.length
  if (totalPages === 0) {
    throw new Error('画册没有可显示的页面，请添加或恢复显示商品，或开启封面等页面。')
  }
  let pageNumber = 0
  const numberedPages = pages.map((pageHtml) => {
    pageNumber += 1
    const footerContent = `<span class="footer-left-text">${escapeHtml(catalog.layoutConfig.footerText)}</span><span class="page-num">Page ${pageNumber} / ${totalPages}</span>`
    return pageHtml
      .replace(
        '<footer class="page-footer" data-page-slot="true"></footer>',
        `<footer class="page-footer">${footerContent}</footer>`,
      )
      .replace(
        '<footer class="page-footer dark" data-page-slot="true"></footer>',
        `<footer class="page-footer dark">${footerContent}</footer>`,
      )
  })

  const watermarkCss = options.watermark
    ? `.catalog-page::after { content: 'DRAFT PREVIEW'; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: var(--font-display); font-size: 62px; letter-spacing: 10px; color: rgba(var(--primary-rgb), 0.06); transform: rotate(-30deg); pointer-events: none; z-index: 50; }`
    : ''

  const embeddedFontsCss = getEmbeddedFontCss()

  const html = `<!DOCTYPE html>
<html lang="${catalog.language === 'CHINESE' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(catalog.title)}</title>
<style>
${embeddedFontsCss}

  @page {
    size: A4 portrait;
    margin: 0;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --primary: ${palette.primary};
    --primary-deep: ${palette.primaryDeep};
    --primary-mid: ${palette.primaryMid};
    --primary-soft: ${palette.primarySoft};
    --primary-rgb: ${palette.primaryRgb};
    --accent: ${palette.accent};
    --accent-bright: ${palette.accentBright};
    --accent-deep: ${palette.accentDeep};
    --accent-tint: ${palette.accentTint};
    --accent-border: ${palette.accentBorder};
    --accent-rgb: ${palette.accentRgb};
    --page-bg: ${palette.pageBg};
    --card-bg: ${palette.cardBg};
    --stage-bg: ${palette.stageBg};
    --paper: ${palette.paper};
    --paper-alt: ${palette.paperAlt};
    --ink: ${palette.ink};
    --ink-secondary: ${palette.inkSecondary};
    --muted: ${palette.muted};
    --border: ${palette.border};
    --border-strong: ${palette.borderStrong};

    --font-display: 'Catalog Anton', 'Catalog Barlow Condensed', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    --font-condensed: 'Catalog Barlow Condensed', 'Catalog Archivo', 'PingFang SC', 'Microsoft YaHei', sans-serif;
    --font-body: 'Catalog Archivo', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;

    --radius-card: ${themePreset === 'editorial_orange' ? '1.2mm' : themePreset === 'minimal_swiss' ? '1mm' : '2.2mm'};
    --radius-pill: ${themePreset === 'editorial_orange' ? '1px' : '2px'};
  }

  html, body {
    background: #D5DDE5;
    color: var(--ink);
    font-family: var(--font-body);
    font-variant-numeric: tabular-nums;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .catalog-page {
    width: 210mm;
    height: 297mm;
    position: relative;
    overflow: hidden;
    background: var(--page-bg);
    margin: 14px auto;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.16);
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

  /* ============================
     COVER PAGE
     ============================ */
  .cover-page {
    background: linear-gradient(155deg, var(--primary) 0%, var(--primary-deep) 100%);
    color: #FFFFFF;
    padding-left: 5mm;
  }
  .cover-spine {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 5mm;
    background: linear-gradient(180deg, var(--accent) 0%, var(--accent-deep) 100%);
    z-index: 4;
  }
  .cover-grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
    background-size: 12mm 12mm;
    pointer-events: none;
    z-index: 1;
  }
  .cover-top {
    position: relative;
    z-index: 3;
    padding: 13mm 15mm 7mm 13mm;
  }
  .cover-brand {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 6mm;
    margin-bottom: 9mm;
    border-bottom: 1px solid rgba(255, 255, 255, 0.16);
  }
  .cover-logo {
    max-height: 12mm;
    max-width: 54mm;
    object-fit: contain;
  }
  .cover-brand-mark {
    display: inline-flex;
    align-items: center;
    gap: 2.8mm;
    font-family: var(--font-condensed);
    font-size: 19pt;
    font-weight: 700;
    letter-spacing: 3.5px;
    line-height: 1;
  }
  .brand-mark-box {
    width: 3.2mm;
    height: 7.5mm;
    background: var(--accent);
    display: inline-block;
  }
  .cover-edition {
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    font-weight: 600;
    letter-spacing: 1.8px;
    text-transform: uppercase;
    padding: 4px 10px;
    border: 1px solid rgba(255, 255, 255, 0.3);
    background: rgba(255, 255, 255, 0.07);
    color: rgba(255, 255, 255, 0.92);
    border-radius: var(--radius-pill);
  }
  .cover-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 2.5mm;
    font-family: var(--font-condensed);
    font-size: 10.5pt;
    font-weight: 700;
    letter-spacing: 2.8px;
    text-transform: uppercase;
    color: var(--accent-bright);
    margin-bottom: 3.5mm;
  }
  .eyebrow-bar {
    display: inline-block;
    width: 8mm;
    height: 2px;
    background: var(--accent);
  }
  .cover-title {
    font-family: var(--font-condensed);
    font-size: 36pt;
    line-height: 1.04;
    font-weight: 700;
    letter-spacing: 0.4px;
    margin-bottom: 4.5mm;
    max-width: 175mm;
  }
  .cover-subtitle {
    font-size: 10.5pt;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.8);
    max-width: 160mm;
  }
  .cover-visual-wrap {
    position: relative;
    z-index: 3;
    flex: 1;
    padding: 2mm 15mm 4mm 13mm;
    display: flex;
    min-height: 0;
  }
  .cover-visual {
    flex: 1;
    border-radius: var(--radius-card);
    overflow: hidden;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.2);
    position: relative;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.28);
  }
  .cover-visual img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .cover-visual-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(0, 0, 0, 0.04) 55%, rgba(var(--primary-rgb), 0.58) 100%);
    pointer-events: none;
  }
  .cover-telemetry {
    position: absolute;
    bottom: 4mm;
    left: 4mm;
    display: inline-flex;
    align-items: center;
    gap: 2mm;
    padding: 2mm 3.5mm;
    background: rgba(10, 18, 26, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.22);
    border-left: 3px solid var(--accent);
    color: #FFFFFF;
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }
  .telemetry-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--accent-bright);
  }
  .cover-visual-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    background: radial-gradient(circle at 32% 35%, rgba(var(--accent-rgb), 0.38), rgba(var(--primary-rgb), 0.96));
  }
  .cover-fallback-ring {
    position: absolute;
    width: 78mm;
    height: 78mm;
    border-radius: 50%;
    border: 1px dashed rgba(255, 255, 255, 0.2);
  }
  .cover-fallback-label {
    font-family: var(--font-condensed);
    font-size: 12pt;
    letter-spacing: 3.5px;
    color: rgba(255, 255, 255, 0.65);
    font-weight: 700;
  }
  .cover-bottom {
    position: relative;
    z-index: 3;
    padding: 4mm 15mm 11mm 13mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6mm;
  }
  .cover-certs {
    display: flex;
    flex-wrap: wrap;
    gap: 2mm;
  }
  .cover-cert-pill {
    display: inline-flex;
    align-items: center;
    gap: 1.4mm;
    font-family: var(--font-condensed);
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.9px;
    padding: 3.5px 8px;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-left: 2.5px solid var(--accent);
    color: #FFFFFF;
  }
  .cert-ico {
    width: 11px;
    height: 11px;
    display: inline-flex;
    color: var(--accent-bright);
  }
  .cert-ico svg { width: 100%; height: 100%; }
  .cover-footer-domain {
    font-family: var(--font-condensed);
    font-size: 10pt;
    font-weight: 600;
    letter-spacing: 1px;
    color: rgba(255, 255, 255, 0.88);
    white-space: nowrap;
  }

  /* ============================
     RUNNING HEADER, FOOTER & EDGE TAB
     ============================ */
  .content-page {
    padding: 0 13mm;
  }
  .edge-index-tab {
    position: absolute;
    right: 0;
    width: 7.5mm;
    height: 15mm;
    background: var(--primary);
    border-left: 2.5px solid var(--accent);
    color: #FFFFFF;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-condensed);
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.5px;
    border-radius: 1.5mm 0 0 1.5mm;
    z-index: 10;
  }
  .page-header {
    height: 14.5mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid var(--primary);
    box-shadow: 0 1px 0 0 rgba(var(--primary-rgb), 0.12);
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    color: var(--muted);
    letter-spacing: 1px;
    text-transform: uppercase;
    flex-shrink: 0;
  }
  .header-left {
    display: inline-flex;
    align-items: center;
    gap: 2mm;
    font-weight: 600;
  }
  .header-mark {
    width: 2.2mm;
    height: 2.2mm;
    background: var(--accent);
    display: inline-block;
  }
  .page-header .header-right {
    display: inline-flex;
    align-items: center;
    gap: 2mm;
    color: var(--primary);
    font-weight: 700;
  }
  .header-sec-pill {
    background: var(--accent);
    color: #FFFFFF;
    font-size: 7.5pt;
    padding: 1px 5px;
    border-radius: var(--radius-pill);
    letter-spacing: 0.5px;
  }
  .page-footer {
    height: 11.5mm;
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
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 0.6px;
    color: var(--primary);
  }
  .page-footer.dark {
    border-top-color: rgba(255, 255, 255, 0.16);
    color: rgba(255, 255, 255, 0.68);
    padding: 0 15mm 0 13mm;
    position: relative;
    z-index: 3;
  }
  .page-footer.dark .page-num {
    color: #FFFFFF;
  }

  /* ============================
     INTRO / COMPANY PROFILE PAGE
     ============================ */
  .intro-body-wrap {
    padding: 8mm 0 5mm;
    display: flex;
    flex-direction: column;
    gap: 6mm;
    flex: 1;
    min-height: 0;
  }
  .intro-body-wrap.no-gallery {
    padding: 11mm 0 8mm;
    gap: 8.5mm;
    justify-content: space-between;
  }
  .section-kicker {
    font-family: var(--font-condensed);
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 2mm;
  }
  .intro-heading {
    font-family: var(--font-condensed);
    font-size: 24pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.12;
  }
  .intro-accent-rule {
    width: 18mm;
    height: 2.5px;
    background: var(--accent);
    margin: 3.5mm 0 4mm;
  }
  .intro-text {
    font-size: 9.6pt;
    line-height: 1.72;
    color: var(--ink-secondary);
  }
  .highlights-grid {
    display: grid;
    gap: 3.5mm;
  }
  .highlights-grid.cols-2 { grid-template-columns: repeat(2, 1fr); }
  .highlights-grid.cols-3 { grid-template-columns: repeat(3, 1fr); }
  .highlights-grid.cols-4 { grid-template-columns: repeat(4, 1fr); }
  .highlight-card {
    position: relative;
    overflow: hidden;
    background: var(--paper-alt);
    border: 1px solid var(--border);
    padding: 4.8mm 4.5mm 4.2mm;
    border-radius: var(--radius-card);
  }
  .highlight-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2.5px;
    background: var(--accent);
  }
  .highlight-metric {
    font-family: var(--font-condensed);
    font-size: 19pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.05;
    margin-bottom: 1.5mm;
  }
  .highlight-label {
    font-size: 7.8pt;
    line-height: 1.38;
    color: var(--muted);
  }
  .intro-gallery {
    display: grid;
    gap: 3.5mm;
  }
  .intro-gallery.cols-1 { grid-template-columns: 1fr; }
  .intro-gallery.cols-2 { grid-template-columns: repeat(2, 1fr); }
  .intro-gallery.cols-3 { grid-template-columns: repeat(3, 1fr); }
  .intro-photo {
    height: 48mm;
    border-radius: var(--radius-card);
    overflow: hidden;
    border: 1px solid var(--border);
    background: var(--stage-bg);
  }
  .intro-photo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* Inline Directory inside Intro Page */
  .intro-directory {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    padding: 4.5mm 5.5mm;
  }
  .intro-directory-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 2.5mm;
    margin-bottom: 2.5mm;
    border-bottom: 1.5px solid var(--primary);
  }
  .intro-directory-title {
    font-family: var(--font-condensed);
    font-size: 10pt;
    font-weight: 700;
    letter-spacing: 1.6px;
    color: var(--primary);
  }
  .intro-directory-meta {
    font-family: var(--font-condensed);
    font-size: 8pt;
    font-weight: 600;
    letter-spacing: 1px;
    color: var(--accent);
  }
  .intro-directory-list {
    display: flex;
    flex-direction: column;
    gap: 2mm;
  }
  .dir-row {
    display: flex;
    align-items: baseline;
    gap: 2.5mm;
    font-size: 8.6pt;
  }
  .dir-no {
    font-family: var(--font-condensed);
    font-size: 9.5pt;
    font-weight: 700;
    color: var(--accent);
    width: 6mm;
    flex-shrink: 0;
  }
  .dir-name {
    display: inline-flex;
    align-items: baseline;
    gap: 2mm;
    min-width: 0;
  }
  .dir-name strong {
    color: var(--primary);
    font-weight: 700;
  }
  .dir-name small {
    color: var(--muted);
    font-size: 7.5pt;
  }
  .dir-dots {
    flex: 1;
    border-bottom: 1px dotted var(--border-strong);
    margin: 0 1mm;
    transform: translateY(-2px);
  }
  .dir-count {
    font-family: var(--font-condensed);
    font-size: 7.5pt;
    color: var(--muted);
    background: var(--paper);
    padding: 0.5px 5px;
    border-radius: 2px;
  }
  .dir-page {
    font-family: var(--font-condensed);
    font-size: 9pt;
    font-weight: 700;
    color: var(--primary);
    width: 9mm;
    text-align: right;
  }

  .intro-pillars {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 3.5mm;
    padding-top: 4mm;
    border-top: 1px solid var(--border);
  }
  .intro-pillar {
    display: flex;
    align-items: flex-start;
    gap: 2.5mm;
    padding: 3.5mm 4mm;
    background: var(--paper-alt);
    border-radius: var(--radius-card);
    border: 1px solid var(--border);
  }
  .pillar-ico {
    width: 14px;
    height: 14px;
    color: var(--accent);
    flex-shrink: 0;
    margin-top: 1px;
  }
  .pillar-ico svg { width: 100%; height: 100%; }
  .intro-pillar strong {
    display: block;
    font-size: 8.2pt;
    font-weight: 700;
    color: var(--primary);
  }
  .intro-pillar span {
    display: block;
    font-size: 7.4pt;
    color: var(--muted);
    margin-top: 0.8mm;
  }

  /* ============================
     DEDICATED TOC PAGE
     ============================ */
  .toc-wrap {
    padding: 9mm 0 6mm;
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 7mm;
  }
  .toc-wrap.spacious {
    padding: 11mm 0 8mm;
    gap: 8mm;
    justify-content: space-between;
  }
  .toc-heading {
    font-family: var(--font-condensed);
    font-size: 28pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.05;
  }
  .toc-list {
    display: flex;
    flex-direction: column;
    gap: 3mm;
  }
  .toc-wrap.spacious .toc-list {
    gap: 4.5mm;
  }
  .toc-row {
    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 3.5mm;
    padding: 3.2mm 4.5mm 3.2mm 5.5mm;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
  }
  .toc-row::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 3px;
    background: var(--accent);
  }
  .toc-wrap.spacious .toc-row {
    padding: 4.8mm 5mm 4.8mm 6mm;
  }
  .toc-pillars {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 3.5mm;
  }
  .toc-no {
    font-family: var(--font-display);
    font-size: 16pt;
    color: var(--accent);
    width: 9mm;
    line-height: 1;
  }
  .toc-info { min-width: 0; }
  .toc-title {
    font-size: 10.5pt;
    font-weight: 700;
    color: var(--primary);
  }
  .toc-sub {
    font-size: 7.8pt;
    color: var(--muted);
    margin-top: 0.5mm;
  }
  .toc-leader {
    flex: 1;
    border-bottom: 1px dotted var(--border-strong);
    margin: 0 2mm;
  }
  .toc-meta {
    font-family: var(--font-condensed);
    font-size: 8pt;
    font-weight: 600;
    color: var(--muted);
    white-space: nowrap;
  }
  .toc-page-num {
    font-family: var(--font-condensed);
    font-size: 13pt;
    font-weight: 700;
    color: var(--primary);
    width: 9mm;
    text-align: right;
  }
  .toc-summary-strip {
    margin-top: auto;
    display: grid;
    grid-template-columns: 1fr 1fr 2fr;
    gap: 3mm;
    padding: 4mm 5mm;
    background: var(--primary);
    color: #FFFFFF;
    border-radius: var(--radius-card);
  }
  .toc-summary-strip span {
    display: block;
    font-family: var(--font-condensed);
    font-size: 7.2pt;
    letter-spacing: 1.5px;
    color: var(--accent-bright);
  }
  .toc-summary-strip strong {
    display: block;
    font-family: var(--font-condensed);
    font-size: 13pt;
    font-weight: 700;
    margin-top: 0.8mm;
  }

  /* ============================
     SECTION DIVIDER PAGE
     ============================ */
  .divider-page {
    background: linear-gradient(155deg, var(--primary) 0%, var(--primary-deep) 100%);
    color: #FFFFFF;
    padding-left: 5mm;
  }
  .divider-spine {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 5mm;
    background: var(--accent);
    z-index: 4;
  }
  .divider-grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
    background-size: 14mm 14mm;
    pointer-events: none;
    z-index: 1;
  }
  .divider-watermark {
    position: absolute;
    top: 12mm;
    right: 10mm;
    font-family: var(--font-display);
    font-size: 132pt;
    line-height: 0.85;
    color: rgba(255, 255, 255, 0.06);
    letter-spacing: -2px;
    pointer-events: none;
    z-index: 1;
  }
  .divider-content {
    position: relative;
    z-index: 3;
    padding: 24mm 16mm 10mm 14mm;
  }
  .divider-kicker {
    display: flex;
    align-items: center;
    gap: 4mm;
    margin-bottom: 5mm;
  }
  .divider-kicker-no {
    font-family: var(--font-condensed);
    font-size: 11pt;
    font-weight: 700;
    letter-spacing: 3px;
    color: var(--accent-bright);
  }
  .divider-kicker-line {
    flex: 1;
    max-width: 48mm;
    height: 1.5px;
    background: rgba(var(--accent-rgb), 0.7);
  }
  .divider-title {
    font-family: var(--font-condensed);
    font-size: 36pt;
    font-weight: 700;
    line-height: 1.06;
    margin-bottom: 4mm;
    max-width: 155mm;
  }
  .divider-subtitle {
    font-size: 12.5pt;
    font-weight: 600;
    color: var(--accent-bright);
    margin-bottom: 4.5mm;
  }
  .divider-desc {
    font-size: 10pt;
    line-height: 1.65;
    color: rgba(255, 255, 255, 0.8);
    max-width: 148mm;
  }
  .divider-count-row {
    margin-top: 7mm;
  }
  .divider-count {
    display: inline-block;
    font-family: var(--font-condensed);
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 1.8px;
    padding: 5px 12px;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-left: 3px solid var(--accent);
    border-radius: var(--radius-pill);
  }
  .divider-banner {
    position: relative;
    z-index: 3;
    margin: 4mm 16mm 10mm 14mm;
    flex: 1;
    border-radius: var(--radius-card);
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.25);
  }
  .divider-banner img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .divider-banner-frame {
    position: absolute;
    inset: 3mm;
    border: 1px solid rgba(255, 255, 255, 0.25);
    pointer-events: none;
  }
  .divider-index-card {
    position: relative;
    overflow: hidden;
    z-index: 3;
    margin: auto 16mm 14mm 14mm;
    padding: 6.5mm 7mm 6mm;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: var(--radius-card);
  }
  .divider-index-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2.5px;
    background: var(--accent);
  }
  .divider-index-title {
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 2px;
    color: var(--accent-bright);
    margin-bottom: 4mm;
  }
  .divider-index-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.5mm 6mm;
  }
  .divider-index-item {
    display: flex;
    align-items: baseline;
    gap: 2.5mm;
    min-width: 0;
    overflow: hidden;
    font-size: 8.4pt;
    padding-bottom: 1.8mm;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
  .di-code {
    font-family: var(--font-condensed);
    font-weight: 700;
    color: var(--accent-bright);
    white-space: nowrap;
    flex-shrink: 0;
  }
  .di-name {
    color: rgba(255, 255, 255, 0.88);
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .divider-index-more {
    margin-top: 3mm;
    font-family: var(--font-condensed);
    font-size: 8pt;
    letter-spacing: 1.2px;
    color: rgba(255, 255, 255, 0.65);
  }
  .divider-spacer { flex: 1; }

  /* ============================
     SECTION INLINE BANNER
     ============================ */
  .section-inline-banner {
    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 3.5mm;
    margin-top: 3.5mm;
    padding: 2.8mm 4mm 2.8mm 5.2mm;
    background: var(--paper-alt);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    flex-shrink: 0;
  }
  .section-inline-banner::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 3.5px;
    background: var(--accent);
  }
  .section-inline-no {
    font-family: var(--font-display);
    font-size: 17pt;
    color: var(--accent);
    line-height: 1;
    padding-right: 3mm;
    border-right: 1px solid var(--border-strong);
  }
  .section-inline-copy {
    flex: 1;
    min-width: 0;
  }
  .section-inline-title {
    font-family: var(--font-condensed);
    font-size: 13.5pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.15;
  }
  .section-inline-sub {
    font-size: 8pt;
    color: var(--muted);
    margin-top: 0.5mm;
  }
  .section-inline-count {
    font-family: var(--font-condensed);
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 1px;
    color: var(--primary);
    background: var(--card-bg);
    border: 1px solid var(--border);
    padding: 2px 7px;
    border-radius: var(--radius-pill);
    white-space: nowrap;
  }

  /* ============================
     PRODUCT STAGES & SHARED STUDIO FRAME
     ============================ */
  .items-stage {
    flex: 1;
    padding: 3.8mm 0;
    display: grid;
    gap: 4.2mm;
    min-height: 0;
  }
  .items-stage.layout-grid_12 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(4, minmax(0, 1fr));
    gap: 2.2mm;
    padding: 2.4mm 0;
  }
  .items-stage.layout-grid_9 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(3, minmax(0, 1fr));
    gap: 2.6mm;
    padding: 3mm 0;
  }
  .items-stage.layout-grid_6 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: repeat(3, minmax(0, 1fr));
    gap: 3.2mm;
    padding: 3mm 0;
  }
  .items-stage.layout-grid_4 {
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: repeat(2, 1fr);
  }
  .items-stage.layout-grid_2 {
    grid-template-columns: 1fr;
    grid-template-rows: repeat(2, 1fr);
    gap: 4.8mm;
  }
  .items-stage.layout-detail_1 {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr;
  }

  .stage-corner {
    position: absolute;
    width: 3mm;
    height: 3mm;
    pointer-events: none;
    border-color: var(--border-strong);
    border-style: solid;
    opacity: 0.7;
  }
  .stage-corner.tl { top: 2mm; left: 2mm; border-width: 1px 0 0 1px; }
  .stage-corner.br { bottom: 2mm; right: 2mm; border-width: 0 1px 1px 0; }

  .img-placeholder {
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    color: var(--muted);
    font-weight: 600;
    letter-spacing: 1.5px;
    opacity: 0.6;
  }

  .cert-row {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  .cert-badge {
    font-family: var(--font-condensed);
    font-size: 6.8pt;
    font-weight: 700;
    letter-spacing: 0.4px;
    padding: 1.5px 5.5px;
    border-radius: var(--radius-pill);
    background: var(--accent-tint);
    color: var(--accent-deep);
    border: 1px solid var(--accent-border);
  }

  .card-footer-bar {
    margin-top: auto;
    padding-top: 2mm;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2mm;
    font-size: 7.5pt;
  }
  .meta-chip {
    display: inline-flex;
    align-items: baseline;
    gap: 1.5mm;
    color: var(--ink);
  }
  .meta-label {
    font-family: var(--font-condensed);
    font-size: 7pt;
    font-weight: 700;
    letter-spacing: 0.8px;
    color: var(--muted);
    text-transform: uppercase;
  }
  .meta-chip strong {
    font-weight: 700;
    color: var(--primary);
  }
  .price-chip {
    font-family: var(--font-condensed);
    font-weight: 700;
    color: #FFFFFF;
    background: var(--accent);
    padding: 1.5px 6.5px;
    border-radius: var(--radius-pill);
    font-size: 8.8pt;
    letter-spacing: 0.4px;
  }
  .price-chip.large {
    font-size: 10pt;
    padding: 2px 8px;
  }
  .card-footer-actions {
    display: inline-flex;
    align-items: center;
    gap: 1.8mm;
    flex-shrink: 0;
  }
  .card-footer-bar.solo-action {
    justify-content: stretch;
  }
  .card-footer-bar.solo-action .card-footer-actions {
    width: 100%;
  }
  .card-footer-bar.solo-action .detail-link-btn {
    width: 100%;
    justify-content: center;
  }
  .card-accent-strip {
    height: 2px;
    background: linear-gradient(90deg, var(--primary) 0%, var(--accent) 100%);
    flex-shrink: 0;
  }
  .detail-link-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 1.2mm;
    padding: 3px 10px;
    border-radius: var(--radius-pill);
    border: 1px solid var(--primary);
    background: var(--primary);
    color: #FFFFFF;
    font-family: var(--font-condensed);
    font-size: 8.2pt;
    font-weight: 700;
    letter-spacing: 0.7px;
    text-decoration: none;
    white-space: nowrap;
    line-height: 1.2;
  }
  .detail-link-btn.medium {
    padding: 3px 10px;
    background: var(--primary);
    border-color: var(--primary);
    color: #FFFFFF;
    font-size: 8.4pt;
    letter-spacing: 0.8px;
  }
  .detail-link-btn .detail-link-ico,
  .detail-link-btn.medium .detail-link-ico {
    color: var(--accent-bright);
  }
  .detail-link-ico {
    width: 11px;
    height: 11px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--accent-bright);
    flex-shrink: 0;
  }
  .detail-link-ico svg {
    width: 100%;
    height: 100%;
  }
  .detail-link-cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 1.4mm;
    padding: 2.2mm 3.8mm;
    border-radius: var(--radius-card);
    background: var(--primary);
    border: 1px solid var(--primary);
    color: #FFFFFF;
    font-family: var(--font-condensed);
    font-size: 8.6pt;
    font-weight: 700;
    letter-spacing: 0.9px;
    text-decoration: none;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .detail-link-cta .detail-link-ico {
    width: 12px;
    height: 12px;
    color: var(--accent-bright);
  }

  /* ============================
     GRID_4 CARD
     ============================ */
  .card-grid4 {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: var(--card-bg);
    min-height: 0;
  }
  .card-grid4-topbar {
    height: 6.5mm;
    padding: 0 3.2mm;
    background: var(--paper-alt);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }
  .card-code-badge {
    font-family: var(--font-condensed);
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.8px;
    color: var(--primary);
  }
  .card-sku-sub {
    font-family: var(--font-condensed);
    font-size: 7pt;
    color: var(--muted);
  }
  .card-topbar-dot {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    background: var(--accent);
  }
  .card-grid4-media {
    flex: 1 1 0;
    min-height: 36mm;
    background: #FFFFFF;
    border-bottom: 1px solid var(--border);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2mm;
    overflow: hidden;
  }
  .card-grid4-media img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .card-grid4-body {
    flex: 0 0 auto;
    padding: 2.2mm 3mm 2.2mm;
    display: flex;
    flex-direction: column;
    gap: 1.3mm;
    background: var(--card-bg);
    min-height: 0;
  }
  .card-grid4 .card-footer-bar {
    margin-top: 0.6mm;
    padding-top: 1.6mm;
  }
  .card-title {
    font-size: 9.4pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.24;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .card-subtitle {
    font-size: 7.8pt;
    color: var(--muted);
    margin-top: 0.6mm;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .spec-list-compact {
    display: flex;
    flex-direction: column;
    gap: 0.8mm;
    margin-top: 0.5mm;
  }
  .spec-list-compact .spec-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 2.5mm;
    font-size: 7.2pt;
    line-height: 1.32;
    border-bottom: 1px solid var(--paper);
    padding-bottom: 0.8mm;
  }
  .spec-list-compact .spec-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .spec-list-compact dt {
    color: var(--muted);
    font-weight: 600;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .spec-list-compact dd {
    color: var(--ink);
    font-weight: 500;
    text-align: right;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-summary {
    font-size: 7.4pt;
    line-height: 1.48;
    color: var(--ink-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* ============================
     GRID_6 (2x3), GRID_9 (3x3) & GRID_12 (3x4) COMPACT CARDS
     ============================ */
  .card-grid6,
  .card-grid9,
  .card-grid12 {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    background: var(--card-bg);
    min-width: 0;
    min-height: 0;
  }
  .card-grid6-topbar {
    height: 5.4mm;
    padding: 0 2.6mm;
    background: var(--paper-alt);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5mm;
    flex-shrink: 0;
  }
  .card-grid6-topbar .card-code-badge {
    font-size: 7.3pt;
    letter-spacing: 0.6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .card-grid6-topbar .card-sku-sub {
    font-size: 6.5pt;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .card-grid6-media {
    flex: 1 1 0;
    min-height: 22mm;
    background: #FFFFFF;
    border-bottom: 1px solid var(--border);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.6mm;
    overflow: hidden;
  }
  .card-grid6-media .stage-corner {
    width: 2.1mm;
    height: 2.1mm;
  }
  .card-grid6-media .stage-corner.tl { top: 1.2mm; left: 1.2mm; }
  .card-grid6-media .stage-corner.br { bottom: 1.2mm; right: 1.2mm; }
  .card-grid6-media img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .card-grid6-body {
    flex: 0 0 auto;
    padding: 1.6mm 2.4mm 1.8mm;
    display: flex;
    flex-direction: column;
    gap: 0.9mm;
    background: var(--card-bg);
    min-width: 0;
    overflow: hidden;
  }
  .card-grid6 .card-title {
    font-size: 8.3pt;
    line-height: 1.18;
  }
  .card-grid6 .card-subtitle {
    font-size: 6.8pt;
    margin-top: 0.25mm;
  }
  .card-grid6 .cert-row {
    gap: 2.5px;
  }
  .card-grid6 .cert-badge {
    font-size: 6pt;
    padding: 0.8px 4.2px;
    letter-spacing: 0.25px;
  }
  .card-grid6 .spec-list-compact {
    gap: 0.35mm;
    margin-top: 0.1mm;
  }
  .card-grid6 .spec-list-compact .spec-row {
    font-size: 6.6pt;
    line-height: 1.22;
    gap: 2mm;
    padding-bottom: 0.35mm;
  }
  .card-grid6 .card-summary {
    font-size: 6.7pt;
    line-height: 1.32;
    -webkit-line-clamp: 2;
  }
  .card-grid6 .card-footer-bar {
    margin-top: 0.5mm;
    padding-top: 1.2mm;
    gap: 1.5mm;
    font-size: 7pt;
  }
  .card-grid6 .meta-chip {
    gap: 1mm;
    min-width: 0;
    overflow: hidden;
  }
  .card-grid6 .meta-chip strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-grid6 .meta-label {
    font-size: 6.3pt;
    letter-spacing: 0.5px;
    flex-shrink: 0;
  }
  .card-grid6 .price-chip {
    font-size: 7.8pt;
    padding: 1.5px 6px;
  }
  .card-grid6 .detail-link-btn {
    font-size: 7.6pt;
    padding: 2.6px 9px;
    letter-spacing: 0.5px;
  }
  .card-grid6 .detail-link-ico {
    width: 10px;
    height: 10px;
  }

  .card-grid9-topbar {
    height: 4.5mm;
    padding: 0 2mm;
    background: var(--paper-alt);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1mm;
    flex-shrink: 0;
  }
  .card-grid9-topbar .card-code-badge {
    font-size: 6.7pt;
    letter-spacing: 0.45px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .card-grid9-topbar .card-topbar-dot {
    width: 3.6px;
    height: 3.6px;
    flex-shrink: 0;
  }
  .card-grid9-media {
    flex: 1 1 0;
    min-height: 24mm;
    background: #FFFFFF;
    border-bottom: 1px solid var(--border);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.2mm;
    overflow: hidden;
  }
  .card-grid9-media .stage-corner {
    width: 1.8mm;
    height: 1.8mm;
  }
  .card-grid9-media .stage-corner.tl { top: 1mm; left: 1mm; }
  .card-grid9-media .stage-corner.br { bottom: 1mm; right: 1mm; }
  .card-grid9-media img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .card-grid9-body {
    flex: 0 0 auto;
    padding: 1.4mm 2mm 1.5mm;
    display: flex;
    flex-direction: column;
    gap: 0.75mm;
    background: var(--card-bg);
    min-width: 0;
    overflow: hidden;
  }
  .card-grid9 .card-title {
    font-size: 7.7pt;
    line-height: 1.16;
  }
  .card-grid9 .card-subtitle {
    font-size: 6.3pt;
    margin-top: 0.2mm;
  }
  .card-grid9 .cert-row {
    flex-wrap: nowrap;
    overflow: hidden;
    gap: 2px;
  }
  .card-grid9 .cert-badge {
    font-size: 5.7pt;
    padding: 0.7px 3.6px;
    letter-spacing: 0.2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .card-grid9 .spec-list-compact {
    gap: 0.3mm;
    margin-top: 0.1mm;
  }
  .card-grid9 .spec-list-compact .spec-row {
    font-size: 6.2pt;
    line-height: 1.2;
    gap: 1.2mm;
    padding-bottom: 0.3mm;
  }
  .card-grid9 .spec-list-compact dt {
    max-width: 46%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .card-grid9 .card-summary {
    font-size: 6.2pt;
    line-height: 1.28;
    -webkit-line-clamp: 2;
  }
  .card-grid9 .card-footer-bar {
    margin-top: 0.45mm;
    padding-top: 1.1mm;
    gap: 1mm;
    font-size: 6.3pt;
  }
  .card-grid9 .meta-chip {
    gap: 0.8mm;
    min-width: 0;
    overflow: hidden;
  }
  .card-grid9 .meta-chip strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-grid9 .meta-label {
    font-size: 5.8pt;
    letter-spacing: 0.3px;
    flex-shrink: 0;
  }
  .card-grid9 .card-footer-actions {
    gap: 1mm;
  }
  .card-grid9 .price-chip {
    font-size: 7.2pt;
    padding: 1.2px 5px;
  }
  .detail-link-btn.compact {
    gap: 0.8mm;
    padding: 2.3px 8.5px;
    font-size: 7.3pt;
    letter-spacing: 0.45px;
  }
  .detail-link-btn.compact .detail-link-ico {
    width: 9.5px;
    height: 9.5px;
  }

  .card-grid12-topbar {
    height: 4mm;
    padding: 0 1.6mm;
    background: var(--paper-alt);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1mm;
    flex-shrink: 0;
  }
  .card-grid12-topbar .card-code-badge {
    font-size: 6.1pt;
    letter-spacing: 0.3px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  .card-grid12-topbar .card-topbar-dot {
    width: 3px;
    height: 3px;
    flex-shrink: 0;
  }
  .card-grid12-media {
    flex: 1 1 0;
    min-height: 17mm;
    background: #FFFFFF;
    border-bottom: 1px solid var(--border);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.9mm;
    overflow: hidden;
  }
  .card-grid12-media .stage-corner {
    width: 1.5mm;
    height: 1.5mm;
  }
  .card-grid12-media .stage-corner.tl { top: 0.8mm; left: 0.8mm; }
  .card-grid12-media .stage-corner.br { bottom: 0.8mm; right: 0.8mm; }
  .card-grid12-media img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .card-grid12-body {
    flex: 0 0 auto;
    padding: 1.1mm 1.6mm 1.2mm;
    display: flex;
    flex-direction: column;
    gap: 0.55mm;
    background: var(--card-bg);
    min-width: 0;
    overflow: hidden;
  }
  .card-grid12 .card-title {
    font-size: 6.9pt;
    line-height: 1.14;
  }
  .card-grid12 .card-subtitle {
    font-size: 5.7pt;
    margin-top: 0.15mm;
  }
  .card-grid12 .cert-row {
    flex-wrap: nowrap;
    overflow: hidden;
    gap: 1.5px;
  }
  .card-grid12 .cert-badge {
    font-size: 5.1pt;
    padding: 0.5px 3px;
    letter-spacing: 0.15px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .card-grid12 .spec-list-compact {
    gap: 0.25mm;
    margin-top: 0.08mm;
  }
  .card-grid12 .spec-list-compact .spec-row {
    font-size: 5.7pt;
    line-height: 1.16;
    gap: 1mm;
    padding-bottom: 0.22mm;
  }
  .card-grid12 .spec-list-compact dt {
    max-width: 46%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .card-grid12 .card-summary {
    font-size: 5.7pt;
    line-height: 1.24;
    -webkit-line-clamp: 2;
  }
  .card-grid12 .card-footer-bar {
    margin-top: 0.35mm;
    padding-top: 0.85mm;
    gap: 0.8mm;
    font-size: 5.8pt;
  }
  .card-grid12 .meta-chip {
    gap: 0.6mm;
    min-width: 0;
    overflow: hidden;
  }
  .card-grid12 .meta-chip strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-grid12 .meta-label {
    font-size: 5.3pt;
    letter-spacing: 0.2px;
    flex-shrink: 0;
  }
  .card-grid12 .card-footer-actions {
    gap: 0.8mm;
  }
  .card-grid12 .price-chip {
    font-size: 6.5pt;
    padding: 0.9px 4.2px;
  }
  .card-grid12 .detail-link-btn.compact {
    gap: 0.7mm;
    padding: 1.9px 7px;
    font-size: 6.7pt;
    letter-spacing: 0.35px;
  }
  .card-grid12 .detail-link-btn.compact .detail-link-ico {
    width: 8.5px;
    height: 8.5px;
  }

  /* ============================
     GRID_2 CARD
     ============================ */
  .card-grid2 {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    overflow: hidden;
    display: grid;
    grid-template-columns: 67mm 1fr;
    background: var(--card-bg);
    min-height: 0;
  }
  .card-grid2-media-col {
    background: radial-gradient(circle at 50% 42%, #FFFFFF 30%, var(--stage-bg) 100%);
    border-right: 1px solid var(--border);
    padding: 3.8mm;
    display: flex;
    flex-direction: column;
    gap: 2.8mm;
    min-height: 0;
  }
  .card-grid2-main-img {
    flex: 1;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
    padding: 2mm;
  }
  .card-grid2-main-img img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
  .card-grid2-thumbs {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 2.2mm;
    height: 20mm;
    flex-shrink: 0;
  }
  .thumb-box {
    border: 1px solid var(--border);
    border-radius: var(--radius-pill);
    padding: 1.2mm;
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
    padding: 4.2mm 5mm 3.8mm;
    display: flex;
    flex-direction: column;
    gap: 2.2mm;
    background: var(--card-bg);
    min-height: 0;
  }
  .model-tag-row {
    margin-bottom: 1mm;
  }
  .model-tag {
    display: inline-block;
    font-family: var(--font-condensed);
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.9px;
    color: #FFFFFF;
    background: var(--primary);
    padding: 1.5px 7px;
    border-left: 2.5px solid var(--accent);
    border-radius: var(--radius-pill);
  }
  .card-grid2-title {
    font-size: 12pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.2;
  }
  .card-grid2-subtitle {
    font-size: 8.6pt;
    color: var(--muted);
    margin-top: 0.6mm;
  }
  .card-grid2-summary {
    font-size: 7.9pt;
    line-height: 1.46;
    color: var(--ink-secondary);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  /* Refined Editorial Spec Table (Horizontal Hairlines) */
  .spec-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 7.5pt;
    border-top: 1.5px solid var(--primary);
    border-bottom: 1px solid var(--border-strong);
  }
  .spec-table tr:nth-child(even) {
    background: var(--paper-alt);
  }
  .spec-table th, .spec-table td {
    padding: 1.5mm 2.4mm;
    border-bottom: 1px solid var(--border);
    text-align: left;
    vertical-align: top;
    line-height: 1.32;
  }
  .spec-table tr:last-child th,
  .spec-table tr:last-child td {
    border-bottom: none;
  }
  .spec-table th {
    width: 34%;
    color: var(--muted);
    font-weight: 700;
  }
  .spec-table td {
    color: var(--ink);
    font-weight: 500;
  }
  .spec-table.large {
    font-size: 8.6pt;
  }
  .spec-table.large th, .spec-table.large td {
    padding: 2.4mm 3.5mm;
  }
  .spec-table.dense {
    font-size: 7.9pt;
  }
  .spec-table.dense th, .spec-table.dense td {
    padding: 1.7mm 3mm;
  }

  /* ============================
     DETAIL_1 TECHNICAL SPEC SHEET
     ============================ */
  .card-detail1 {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    padding: 5.5mm;
    display: flex;
    flex-direction: column;
    gap: 5mm;
    background: var(--card-bg);
    min-height: 0;
  }
  .detail1-top {
    display: grid;
    grid-template-columns: 82mm 1fr;
    gap: 6mm;
    flex-shrink: 0;
  }
  .detail1-gallery {
    display: flex;
    flex-direction: column;
    gap: 2.8mm;
  }
  .detail1-main-img {
    height: 74mm;
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    padding: 3.5mm;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle at 50% 45%, #FFFFFF 35%, var(--stage-bg) 100%);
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
    height: 21mm;
  }
  .detail1-head {
    display: flex;
    flex-direction: column;
    gap: 2.6mm;
  }
  .detail1-title {
    font-family: var(--font-condensed);
    font-size: 19pt;
    font-weight: 700;
    color: var(--primary);
    line-height: 1.12;
  }
  .detail1-subtitle {
    font-size: 10.5pt;
    color: var(--muted);
  }
  .detail1-rule {
    width: 14mm;
    height: 2px;
    background: var(--accent);
  }
  .detail1-summary {
    font-size: 8.8pt;
    line-height: 1.62;
    color: var(--ink-secondary);
  }
  .detail1-commercial {
    display: flex;
    gap: 2.5mm;
    margin-top: auto;
  }
  .commercial-pill {
    flex: 1;
    background: var(--paper-alt);
    border: 1px solid var(--border);
    border-top: 2px solid var(--primary);
    padding: 2.2mm 3mm;
    border-radius: var(--radius-card);
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .commercial-pill.accent {
    background: var(--accent-tint);
    border-color: var(--accent-border);
    border-top-color: var(--accent);
  }
  .commercial-pill span {
    font-family: var(--font-condensed);
    font-size: 7pt;
    font-weight: 700;
    letter-spacing: 1px;
    color: var(--muted);
    white-space: nowrap;
  }
  .commercial-pill strong {
    font-family: var(--font-condensed);
    font-size: 10.5pt;
    font-weight: 700;
    color: var(--primary);
    margin-top: 0.5mm;
    white-space: nowrap;
  }
  .commercial-pill.accent strong {
    color: var(--accent-deep);
  }
  .detail1-specs {
    flex: 1;
    min-height: 0;
  }
  .detail1-specs-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 2mm;
  }
  .detail1-specs-title {
    font-family: var(--font-condensed);
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 1.5px;
    color: var(--accent);
  }
  .detail1-specs-count {
    font-family: var(--font-condensed);
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 1px;
    color: var(--muted);
  }
  .detail1-footnote {
    margin-top: auto;
    padding-top: 2.5mm;
    border-top: 1px dashed var(--border-strong);
    display: flex;
    align-items: center;
    gap: 2mm;
    font-size: 7.4pt;
    color: var(--muted);
  }
  .footnote-dot {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    background: var(--accent);
    flex-shrink: 0;
  }

  /* ============================
     BACK COVER PAGE
     ============================ */
  .back-cover-page {
    background: linear-gradient(155deg, var(--primary) 0%, var(--primary-deep) 100%);
    color: #FFFFFF;
    padding-left: 5mm;
  }
  .back-spine {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 5mm;
    background: var(--accent);
    z-index: 4;
  }
  .back-grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
    background-size: 14mm 14mm;
    pointer-events: none;
    z-index: 1;
  }
  .back-top-bar {
    position: relative;
    z-index: 3;
    padding: 14mm 16mm 6mm 14mm;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  }
  .back-edition-tag {
    font-family: var(--font-condensed);
    font-size: 8.5pt;
    letter-spacing: 1.6px;
    color: rgba(255, 255, 255, 0.72);
    text-transform: uppercase;
  }
  .back-main {
    position: relative;
    z-index: 3;
    padding: 14mm 16mm 10mm 14mm;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .back-kicker {
    display: inline-flex;
    align-items: center;
    gap: 2.5mm;
    font-family: var(--font-condensed);
    font-size: 10pt;
    font-weight: 700;
    letter-spacing: 2.5px;
    color: var(--accent-bright);
    margin-bottom: 4.5mm;
  }
  .back-company {
    font-family: var(--font-condensed);
    font-size: 24.5pt;
    font-weight: 700;
    line-height: 1.16;
    margin-bottom: 3.5mm;
    max-width: 170mm;
    text-wrap: balance;
  }
  .back-tagline {
    font-size: 10.5pt;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.78);
    margin-bottom: 10mm;
    max-width: 150mm;
  }
  .back-pillars {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 3.5mm;
    margin-bottom: 8.5mm;
  }
  .back-pillar {
    position: relative;
    overflow: hidden;
    padding: 3.8mm 4.5mm 3.8mm 5.2mm;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--radius-card);
  }
  .back-pillar::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 2.5px;
    background: var(--accent);
  }
  .back-pillar strong {
    display: block;
    font-family: var(--font-condensed);
    font-size: 9.8pt;
    letter-spacing: 0.6px;
    color: #FFFFFF;
  }
  .back-pillar span {
    display: block;
    font-size: 7.8pt;
    color: rgba(255, 255, 255, 0.68);
    margin-top: 0.8mm;
  }
  .back-contact-grid {
    position: relative;
    overflow: hidden;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 5.5mm 6mm;
    padding: 7.5mm 7.5mm 7mm;
    background: rgba(255, 255, 255, 0.07);
    border-radius: var(--radius-card);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }
  .back-contact-grid::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2.5px;
    background: var(--accent);
  }
  .contact-item {
    display: flex;
    align-items: flex-start;
    gap: 3mm;
  }
  .contact-item.full {
    grid-column: 1 / -1;
    padding-top: 3.5mm;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }
  .contact-ico {
    width: 18px;
    height: 18px;
    color: var(--accent-bright);
    flex-shrink: 0;
    margin-top: 1.5px;
  }
  .contact-ico svg { width: 100%; height: 100%; }
  .contact-label {
    display: block;
    font-family: var(--font-condensed);
    font-size: 7.5pt;
    letter-spacing: 1.5px;
    color: var(--accent-bright);
    font-weight: 700;
    margin-bottom: 1mm;
  }
  .contact-item strong {
    display: block;
    font-size: 10pt;
    font-weight: 600;
    color: #FFFFFF;
    word-break: break-word;
  }
  .back-bottom {
    position: relative;
    z-index: 3;
    padding: 6mm 16mm 12mm 14mm;
    border-top: 1px solid rgba(255, 255, 255, 0.14);
  }
  .back-note {
    font-size: 7.8pt;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.62);
  }

  /* ============================
     THEME VARIATION: EDITORIAL ORANGE
     ============================ */
  body.theme-editorial_orange .cover-title,
  body.theme-editorial_orange .divider-title,
  body.theme-editorial_orange .toc-heading {
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }
  body.theme-editorial_orange .page-header {
    border-bottom-width: 2px;
  }
  body.theme-editorial_orange .card-grid12,
  body.theme-editorial_orange .card-grid9,
  body.theme-editorial_orange .card-grid6,
  body.theme-editorial_orange .card-grid4,
  body.theme-editorial_orange .card-grid2,
  body.theme-editorial_orange .card-detail1 {
    border-color: var(--border-strong);
    box-shadow: 0 1px 0 rgba(26, 22, 19, 0.04);
  }
  body.theme-editorial_orange .edge-index-tab {
    background: var(--accent);
    border-left: 2.5px solid var(--primary);
  }

  /* ============================
     THEME VARIATION: MINIMAL SWISS (LIGHT ARCHITECTURAL COVER & DIVIDER)
     ============================ */
  body.theme-minimal_swiss .cover-page,
  body.theme-minimal_swiss .divider-page,
  body.theme-minimal_swiss .back-cover-page {
    background: #FFFFFF;
    color: var(--ink);
  }
  body.theme-minimal_swiss .cover-grid-bg,
  body.theme-minimal_swiss .divider-grid-bg,
  body.theme-minimal_swiss .back-grid-bg {
    background-image:
      linear-gradient(rgba(15, 23, 42, 0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(15, 23, 42, 0.035) 1px, transparent 1px);
  }
  body.theme-minimal_swiss .cover-brand,
  body.theme-minimal_swiss .back-top-bar {
    border-bottom-color: var(--border-strong);
  }
  body.theme-minimal_swiss .cover-brand-mark {
    color: var(--primary);
  }
  body.theme-minimal_swiss .cover-edition {
    border-color: var(--border-strong);
    background: var(--paper-alt);
    color: var(--primary);
  }
  body.theme-minimal_swiss .cover-eyebrow,
  body.theme-minimal_swiss .divider-kicker-no,
  body.theme-minimal_swiss .back-kicker,
  body.theme-minimal_swiss .contact-label,
  body.theme-minimal_swiss .contact-ico,
  body.theme-minimal_swiss .divider-index-title,
  body.theme-minimal_swiss .di-code {
    color: var(--accent);
  }
  body.theme-minimal_swiss .cover-subtitle,
  body.theme-minimal_swiss .divider-desc,
  body.theme-minimal_swiss .back-tagline,
  body.theme-minimal_swiss .back-edition-tag {
    color: var(--muted);
  }
  body.theme-minimal_swiss .cover-visual {
    border-color: var(--border-strong);
    box-shadow: 0 10px 26px rgba(15, 23, 42, 0.08);
  }
  body.theme-minimal_swiss .cover-visual-scrim {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0) 65%, rgba(15, 23, 42, 0.35) 100%);
  }
  body.theme-minimal_swiss .cover-cert-pill {
    background: var(--paper-alt);
    border-color: var(--border);
    border-left: 2.5px solid var(--accent);
    color: var(--primary);
  }
  body.theme-minimal_swiss .cert-ico {
    color: var(--accent);
  }
  body.theme-minimal_swiss .cover-footer-domain {
    color: var(--primary);
  }
  body.theme-minimal_swiss .divider-watermark {
    color: rgba(15, 23, 42, 0.055);
  }
  body.theme-minimal_swiss .divider-subtitle {
    color: var(--accent);
  }
  body.theme-minimal_swiss .divider-count {
    background: var(--paper-alt);
    border-color: var(--border-strong);
    color: var(--primary);
  }
  body.theme-minimal_swiss .divider-banner {
    border-color: var(--border-strong);
    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
  }
  body.theme-minimal_swiss .divider-index-card {
    background: var(--paper-alt);
    border-color: var(--border);
  }
  body.theme-minimal_swiss .divider-index-item {
    border-bottom-color: var(--border);
  }
  body.theme-minimal_swiss .di-name {
    color: var(--ink);
  }
  body.theme-minimal_swiss .divider-index-more {
    color: var(--muted);
  }
  body.theme-minimal_swiss .back-pillar {
    background: var(--paper-alt);
    border-color: var(--border);
  }
  body.theme-minimal_swiss .back-pillar strong {
    color: var(--primary);
  }
  body.theme-minimal_swiss .back-pillar span {
    color: var(--muted);
  }
  body.theme-minimal_swiss .back-contact-grid {
    background: var(--paper-alt);
    border-color: var(--border);
  }
  body.theme-minimal_swiss .contact-item.full {
    border-top-color: var(--border);
  }
  body.theme-minimal_swiss .contact-item strong {
    color: var(--primary);
  }
  body.theme-minimal_swiss .back-bottom {
    border-top-color: var(--border);
  }
  body.theme-minimal_swiss .back-note {
    color: var(--muted);
  }
  body.theme-minimal_swiss .divider-page .page-footer {
    padding: 0 15mm 0 13mm;
    position: relative;
    z-index: 3;
  }
  body.theme-minimal_swiss .edge-index-tab {
    background: var(--paper);
    color: var(--primary);
    border: 1px solid var(--border-strong);
    border-right: none;
    border-left: 2.5px solid var(--accent);
  }
</style>
</head>
<body class="theme-${themePreset}">
${numberedPages.join('\n')}
</body>
</html>`

  return { html, pageCount: totalPages }
}
