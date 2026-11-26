import assert from 'node:assert/strict'
import test from 'node:test'

import sharp from 'sharp'

import { renderCatalogHtml } from './html-renderer'
import { optimizeCatalogUploadImage, prepareCatalogPdfImage } from './image-pipeline'
import { closeCatalogPdfBrowser, generateCatalogPdfBuffer } from './playwright-pdf'
import {
  parseBackCoverConfig,
  parseCoverConfig,
  parseIntroConfig,
  parseLayoutConfig,
  type CatalogDTO,
} from './types'

function buildSampleCatalog(sampleImageDataUrl: string): CatalogDTO {
  return {
    id: 'clsamplecatalog0000000001',
    slug: 'industrial-ppe-2026',
    title: '2026 Industrial PPE Catalog',
    subtitle: 'Factory-Direct Safety Gear',
    description: null,
    language: 'BILINGUAL',
    status: 'DRAFT',
    defaultLayout: 'GRID_4',
    layoutConfig: parseLayoutConfig({
      showCover: true,
      showIntro: true,
      showBackCover: true,
      showPrice: true,
      showMoq: true,
      showSku: true,
      showCertifications: true,
    }),
    coverConfig: parseCoverConfig({
      title: '2026 Industrial PPE Catalog',
      coverImage: sampleImageDataUrl,
    }),
    introConfig: parseIntroConfig({}),
    backCoverConfig: parseBackCoverConfig({}),
    currentVersion: 0,
    showOnStorefront: false,
    createdBy: 'test-admin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sections: [
      {
        title: 'Safety Footwear',
        subtitle: 'S3 / S1P Industrial Boots',
        description: 'Heavy-duty impact and puncture protection.',
        bannerImage: null,
        layoutOverride: 'GRID_4',
        showDividerPage: true,
        sortOrder: 0,
        items: [
          {
            sourceType: 'MANUAL',
            productId: null,
            quotationProductId: null,
            nameEn: 'Steel Toe Safety Boot S3',
            nameZh: 'S3 防砸防刺穿安全鞋',
            model: 'LF-S301',
            sku: 'SKU-S301',
            summary: 'Full grain cow leather with 200J steel toe cap.',
            specifications: [
              { label: 'Upper', value: 'Full Grain Cow Leather' },
              { label: 'Toe Cap', value: '200J Steel Toe' },
              { label: 'Outsole', value: 'Dual-Density PU/PU' },
            ],
            certifications: ['EN ISO 20345:2022', 'S3 SRC', 'CE'],
            moqText: '500 pairs',
            priceText: '$14.50',
            showPrice: true,
            productUrl: null,
            images: [{ url: sampleImageDataUrl, alt: 'Boot' }],
            sortOrder: 0,
          },
        ],
      },
      {
        title: 'Cut Resistant Gloves',
        subtitle: 'EN388 Level C-F',
        description: null,
        bannerImage: null,
        layoutOverride: 'GRID_2',
        showDividerPage: false,
        sortOrder: 1,
        items: [
          {
            sourceType: 'MANUAL',
            productId: null,
            quotationProductId: null,
            nameEn: 'HPPE Level E Cut Resistant Glove',
            nameZh: 'HPPE E级防割手套',
            model: 'LF-G502',
            sku: 'SKU-G502',
            summary: 'Sandy nitrile palm coating for oily industrial surfaces.',
            specifications: [
              { label: 'Liner', value: '13G HPPE + Steel Fiber' },
              { label: 'Coating', value: 'Sandy Nitrile' },
            ],
            certifications: ['EN388 4X43E', 'ANSI A5'],
            moqText: '1200 pairs',
            priceText: '$1.85',
            showPrice: true,
            productUrl: null,
            images: [{ url: sampleImageDataUrl, alt: 'Glove' }],
            sortOrder: 0,
          },
        ],
      },
    ],
    files: [],
  }
}

test('image compression optimizes opaque PNG to compact JPEG and downsamples for PDF', async () => {
  const pngBuffer = await sharp({
    create: {
      width: 1600,
      height: 1200,
      channels: 4,
      background: { r: 24, g: 53, b: 71, alpha: 1 },
    },
  })
    .png()
    .toBuffer()

  const uploaded = await optimizeCatalogUploadImage({
    bytes: pngBuffer,
    contentType: 'image/png',
  })
  assert.equal(uploaded.contentType, 'image/jpeg')
  assert.ok(uploaded.sizeBytes > 0)
  assert.ok(uploaded.sha256.length === 64)

  const dataUrl = `data:image/jpeg;base64,${uploaded.bytes.toString('base64')}`
  const cardStd = await prepareCatalogPdfImage({ url: dataUrl }, 'card', 'standard')
  assert.ok(cardStd && cardStd.dataUrl.startsWith('data:image/jpeg;base64,'))
  assert.ok(cardStd.sizeBytes < 200_000)
})

test('renderCatalogHtml and Playwright generate a valid multi-page A4 PDF', async () => {
  const sampleJpg = await sharp({
    create: {
      width: 600,
      height: 600,
      channels: 3,
      background: { r: 19, g: 139, b: 134 },
    },
  })
    .jpeg({ quality: 80 })
    .toBuffer()
  const sampleDataUrl = `data:image/jpeg;base64,${sampleJpg.toString('base64')}`
  const catalog = buildSampleCatalog(sampleDataUrl)

  const rendered = renderCatalogHtml(catalog)
  // Cover (1) + Intro (1) + Divider (1) + Section1 Page (1) + Section2 Page (1) + Back Cover (1) = 6 pages
  assert.equal(rendered.pageCount, 6)
  assert.match(rendered.html, /Page 5 \/ 6/)
  assert.match(rendered.html, /Steel Toe Safety Boot S3/)
  assert.match(rendered.html, /HPPE Level E Cut Resistant Glove/)

  try {
    const pdfResult = await generateCatalogPdfBuffer(catalog, { quality: 'standard' })
    assert.equal(pdfResult.pageCount, 6)
    assert.equal(pdfResult.pdfBuffer.subarray(0, 5).toString('ascii'), '%PDF-')
    assert.ok(pdfResult.pdfBuffer.length > 5000)
  } finally {
    await closeCatalogPdfBrowser()
  }
})
