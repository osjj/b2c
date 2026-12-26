import assert from 'node:assert/strict'
import test from 'node:test'

import sharp from 'sharp'

import {
  buildOpenAiResponsesUrl,
  DEFAULT_CATALOG_AI_IMAGE_MODEL,
  extractGeneratedImagesFromResponsesPayload,
  generateCatalogAiEditedImages,
} from './ai-image-edit'
import { getRenderableSections, renderCatalogHtml } from './html-renderer'
import { optimizeCatalogUploadImage, prepareCatalogPdfImage } from './image-pipeline'
import { closeCatalogPdfBrowser, generateCatalogPdfBuffer } from './playwright-pdf'
import {
  catalogItemInputSchema,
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
            isHidden: false,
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
            isHidden: false,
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

test('catalog items default to visible and accept only boolean visibility flags', () => {
  assert.equal(catalogItemInputSchema.parse({}).isHidden, false)
  assert.equal(catalogItemInputSchema.parse({ isHidden: true }).isHidden, true)
  for (const isHidden of ['false', 1, null]) {
    assert.equal(catalogItemInputSchema.safeParse({ isHidden }).success, false)
  }
})

test('catalog source links are optional, trimmed, clearable and limited to absolute HTTP(S) URLs', () => {
  const sourceUrl = 'https://supplier.example/offer/123.html?variant=12%2B34&color=blue#specs'
  assert.equal(catalogItemInputSchema.parse({}).sourceUrl, undefined)
  assert.equal(catalogItemInputSchema.parse({ sourceUrl: `  ${sourceUrl}  ` }).sourceUrl, sourceUrl)
  for (const blank of [null, '', '  ']) {
    assert.equal(catalogItemInputSchema.parse({ sourceUrl: blank }).sourceUrl, null)
  }
  for (const invalid of [
    'javascript:alert(1)', '/products/123', '//example.com', 'https:///missing-host',
    'https://user:pass@supplier.example', 'http://invalid host', sourceUrl.padEnd(2001, 'a'), 123,
  ]) {
    assert.equal(catalogItemInputSchema.safeParse({ sourceUrl: invalid }).success, false)
  }
})

test('private source URLs never reach PDF image preparation or change the rendered catalog and its detail links', () => {
  const catalog = buildSampleCatalog('')
  const detailUrl = 'https://www.laifappe.com/products/public-boot'
  catalog.sections[0].items[0].productUrl = detailUrl
  const baseline = renderCatalogHtml(catalog)
  const sourceUrl = 'https://supplier.example/offer/123?ref=private&model=456'
  for (const section of catalog.sections) section.items[0].sourceUrl = sourceUrl

  const sections = getRenderableSections(catalog.sections)
  assert.equal(sections.length, 2)
  for (const section of sections) assert.ok(!('sourceUrl' in section.items[0]))
  assert.equal(sections[0].items[0].productUrl, detailUrl)
  assert.equal(sections[1].items[0].productUrl, null)

  const preview = renderCatalogHtml(catalog)
  assert.deepEqual(preview, baseline)
  assert.ok(preview.html.includes(`href="${detailUrl}"`))
  assert.equal((preview.html.match(/class="detail-link-btn/g) || []).length, 1)
  for (const section of catalog.sections) assert.equal(section.items[0].sourceUrl, sourceUrl)
})

test('preview and PDF exclude hidden products and fully hidden chapters before pagination and image loading', async () => {
  const catalog = buildSampleCatalog('')
  const [boots, gloves] = catalog.sections
  const png = await sharp({
    create: { width: 32, height: 32, channels: 3, background: 'red' },
  }).png().toBuffer()
  const hiddenImage = `data:image/png;base64,${png.toString('base64')}`
  boots.title = 'Concealed chapter'
  boots.items[0].isHidden = true
  boots.bannerImage = hiddenImage
  gloves.layoutOverride = 'DETAIL_1'
  gloves.showDividerPage = true
  gloves.items.push({
    ...gloves.items[0],
    isHidden: true,
    nameEn: 'Hidden model',
    model: 'HIDDEN-123',
    productUrl: '/products/hidden-model',
    images: [{ url: hiddenImage }],
  })
  const original = structuredClone(catalog)
  const preview = renderCatalogHtml(catalog)
  assert.equal(preview.pageCount, 5)
  assert.match(preview.html, /01 CATEGORY · 1 PRODUCT/)
  assert.match(preview.html, /P\.03/)
  assert.match(preview.html, /CHAPTER 01/)
  assert.match(preview.html, /1 PRODUCT IN THIS SECTION/)
  assert.match(preview.html, /HPPE Level E Cut Resistant Glove/)
  assert.doesNotMatch(preview.html, /Concealed chapter|Steel Toe Safety Boot|Hidden model|HIDDEN-123|hidden-model/)
  assert.ok(!preview.html.includes(hiddenImage))

  const withToc = renderCatalogHtml({
    ...catalog,
    layoutConfig: { ...catalog.layoutConfig, showToc: true },
  })
  assert.equal(withToc.pageCount, 6)
  assert.match(withToc.html, /class="toc-page-num">04</)
  assert.doesNotMatch(withToc.html, /Concealed chapter/)

  try {
    const result = await generateCatalogPdfBuffer(catalog)
    assert.equal(result.pageCount, preview.pageCount)
    assert.equal(result.imageCount, 0)
    assert.equal(result.totalImageBytes, 0)
    assert.deepEqual(catalog, original)
  } finally {
    await closeCatalogPdfBrowser()
  }
})

test('fully hidden products leave intentional divider pages intact and cannot generate a blank PDF', async () => {
  const catalog = buildSampleCatalog('')
  catalog.layoutConfig = parseLayoutConfig({ showCover: false, showIntro: false, showBackCover: false })
  const [divider, products] = catalog.sections
  divider.items = []
  products.items[0].isHidden = true
  const preview = renderCatalogHtml(catalog)
  assert.equal(preview.pageCount, 1)
  assert.match(preview.html, /Safety Footwear/)
  assert.doesNotMatch(preview.html, /Cut Resistant Gloves/)

  catalog.sections = [products]
  catalog.layoutConfig.showToc = true
  assert.throws(() => renderCatalogHtml(catalog), /没有可显示的页面/)
  await assert.rejects(generateCatalogPdfBuffer(catalog), /没有可显示的页面/)
})

test('renderCatalogHtml supports all 3 theme presets, embedded fonts, and optional dedicated TOC', () => {
  const sampleCatalog = buildSampleCatalog('')

  // 1. Default theme includes embedded industrial font-face & inline directory on intro page
  const navy = renderCatalogHtml(sampleCatalog)
  assert.match(navy.html, /body class="theme-industrial_navy"/)
  assert.match(navy.html, /Catalog Barlow Condensed/)
  assert.match(navy.html, /edge-index-tab/)
  assert.match(navy.html, /intro-directory/)
  assert.match(navy.html, /P\.03/) // Section 1 starts on page 3 (Cover=1, Intro=2, Divider=3)

  // 2. Editorial orange with dedicated TOC page increments pageCount by 1 & shifts section start pages
  const orangeCatalog: CatalogDTO = {
    ...sampleCatalog,
    layoutConfig: parseLayoutConfig({
      ...sampleCatalog.layoutConfig,
      themePreset: 'editorial_orange',
      primaryColor: '#1B1714',
      accentColor: '#C83A06',
      showToc: true,
    }),
  }
  const orange = renderCatalogHtml(orangeCatalog)
  assert.equal(orange.pageCount, 7)
  assert.match(orange.html, /body class="theme-editorial_orange"/)
  assert.match(orange.html, /toc-page/)
  assert.match(orange.html, /--accent: #c83a06/i)
  assert.doesNotMatch(orange.html, /#6CE5DE/i)

  // 3. Minimal Swiss light cover + DETAIL_1 + Chinese language
  const swissCatalog: CatalogDTO = {
    ...sampleCatalog,
    language: 'CHINESE',
    defaultLayout: 'DETAIL_1',
    layoutConfig: parseLayoutConfig({
      ...sampleCatalog.layoutConfig,
      themePreset: 'minimal_swiss',
      primaryColor: '#111827',
      accentColor: '#1D4ED8',
      showToc: false,
    }),
    sections: sampleCatalog.sections.map((s) => ({ ...s, layoutOverride: 'DETAIL_1' })),
  }
  const swiss = renderCatalogHtml(swissCatalog)
  assert.equal(swiss.pageCount, 6)
  assert.match(swiss.html, /body class="theme-minimal_swiss"/)
  assert.match(swiss.html, /card-detail1/)
  assert.match(swiss.html, /技术规格与关键参数/)
})

test('product detail button renders only when productUrl is configured and valid across all layouts', () => {
  const baseCatalog = buildSampleCatalog('')

  // Default sample items have productUrl: null -> no button rendered anywhere
  const withoutLinks = renderCatalogHtml(baseCatalog)
  assert.doesNotMatch(withoutLinks.html, /class="detail-link-btn/)
  assert.doesNotMatch(withoutLinks.html, /class="detail-link-cta"/)

  // Configure valid full URL, relative path, and unsafe scheme across GRID_4 / GRID_2 / DETAIL_1
  const withLinksCatalog: CatalogDTO = {
    ...baseCatalog,
    sections: [
      {
        ...baseCatalog.sections[0],
        layoutOverride: 'GRID_4',
        items: [
          {
            ...baseCatalog.sections[0].items[0],
            productUrl: 'https://www.laifappe.com/products/steel-toe-s3',
          },
          {
            ...baseCatalog.sections[0].items[0],
            nameEn: 'Unsafe Link Item',
            productUrl: 'javascript:alert(1)',
          },
        ],
      },
      {
        ...baseCatalog.sections[1],
        layoutOverride: 'GRID_2',
        items: [
          {
            ...baseCatalog.sections[1].items[0],
            productUrl: '/products/cut-resistant-glove',
          },
        ],
      },
      {
        ...baseCatalog.sections[0],
        title: 'Flagship Detail',
        layoutOverride: 'DETAIL_1',
        showDividerPage: false,
        items: [
          {
            ...baseCatalog.sections[0].items[0],
            productUrl: 'www.laifappe.com/products/flagship-boot',
          },
        ],
      },
    ],
  }

  const renderedEn = renderCatalogHtml(withLinksCatalog)
  assert.match(renderedEn.html, /href="https:\/\/www\.laifappe\.com\/products\/steel-toe-s3"/)
  assert.match(renderedEn.html, /href="https:\/\/www\.laifappe\.com\/products\/cut-resistant-glove"/)
  assert.match(renderedEn.html, /href="https:\/\/www\.laifappe\.com\/products\/flagship-boot"/)
  assert.match(renderedEn.html, /VIEW DETAILS/)
  assert.doesNotMatch(renderedEn.html, /javascript:alert/)
  // Exactly 2 .detail-link-btn (GRID_4 item 1 + GRID_2 item 1) and 1 .detail-link-cta (DETAIL_1)
  assert.equal((renderedEn.html.match(/class="detail-link-btn/g) || []).length, 2)
  assert.equal((renderedEn.html.match(/class="detail-link-cta"/g) || []).length, 1)

  const renderedZh = renderCatalogHtml({ ...withLinksCatalog, language: 'CHINESE' })
  assert.match(renderedZh.html, /查看详情/)
})

test('GRID_6, GRID_9, and GRID_12 compact layouts paginate densely and trim card specs/certifications', () => {
  const baseCatalog = buildSampleCatalog('')
  const baseItem = {
    ...baseCatalog.sections[0].items[0],
    productUrl: 'https://www.laifappe.com/products/compact-boot',
    specifications: [
      { label: 'Upper', value: 'Full Grain Leather' },
      { label: 'Toe Cap', value: '200J Steel Toe' },
      { label: 'Outsole', value: 'Dual-Density PU' },
      { label: 'Lining', value: 'Breathable Mesh' },
    ],
    certifications: ['EN ISO 20345', 'S3 SRC', 'CE', 'ISO 9001'],
  }

  const tenItems = Array.from({ length: 10 }, (_, idx) => ({
    ...baseItem,
    nameEn: `Compact Safety Item ${idx + 1}`,
    model: `LF-C${idx + 1}`,
    sortOrder: idx,
  }))

  const thirteenItems = Array.from({ length: 13 }, (_, idx) => ({
    ...baseItem,
    nameEn: `Ultra Compact Item ${idx + 1}`,
    model: `LF-U${idx + 1}`,
    sortOrder: idx,
  }))

  const compactCatalog: CatalogDTO = {
    ...baseCatalog,
    layoutConfig: parseLayoutConfig({
      ...baseCatalog.layoutConfig,
      showCover: false,
      showIntro: false,
      showToc: false,
      showBackCover: false,
    }),
    sections: [
      {
        ...baseCatalog.sections[0],
        title: 'Six Per Page',
        showDividerPage: false,
        layoutOverride: 'GRID_6',
        items: tenItems,
      },
      {
        ...baseCatalog.sections[0],
        title: 'Nine Per Page',
        showDividerPage: false,
        layoutOverride: 'GRID_9',
        items: tenItems,
      },
      {
        ...baseCatalog.sections[0],
        title: 'Twelve Per Page',
        showDividerPage: false,
        layoutOverride: 'GRID_12',
        items: thirteenItems,
      },
    ],
  }

  const rendered = renderCatalogHtml(compactCatalog)
  // 10 items in GRID_6 -> 2 pages; 10 items in GRID_9 -> 2 pages; 13 items in GRID_12 -> 2 pages => 6 pages total
  assert.equal(rendered.pageCount, 6)
  assert.match(rendered.html, /layout-grid_6/)
  assert.match(rendered.html, /layout-grid_9/)
  assert.match(rendered.html, /layout-grid_12/)
  assert.equal((rendered.html.match(/<article class="card-grid6">/g) || []).length, 10)
  assert.equal((rendered.html.match(/<article class="card-grid9">/g) || []).length, 10)
  assert.equal((rendered.html.match(/<article class="card-grid12">/g) || []).length, 13)
  assert.match(rendered.html, /has-inline-banner/)
  assert.match(rendered.html, /class="detail-link-btn compact"/)
  assert.match(rendered.html, />DETAILS</)
  // 4th spec ('Lining') is trimmed in GRID_6 (max 3), GRID_9 (max 2), and GRID_12 (max 2)
  assert.doesNotMatch(rendered.html, /Breathable Mesh/)
  // 4th cert ('ISO 9001') is trimmed in GRID_6 (max 3), GRID_9 (max 2), and GRID_12 (max 2)
  assert.doesNotMatch(rendered.html, /ISO 9001/)
})

test('catalog AI image edit calls /v1/responses with gpt-6.2-sol and reference image context', async () => {
  assert.equal(
    buildOpenAiResponsesUrl('https://chat.glarivoglass.com'),
    'https://chat.glarivoglass.com/v1/responses',
  )
  assert.equal(
    buildOpenAiResponsesUrl('https://chat.glarivoglass.com/v1/chat/completions'),
    'https://chat.glarivoglass.com/v1/responses',
  )

  const refPng = await sharp({
    create: { width: 120, height: 120, channels: 3, background: { r: 240, g: 180, b: 20 } },
  })
    .png()
    .toBuffer()
  const refDataUrl = `data:image/png;base64,${refPng.toString('base64')}`

  const fakeOutB64 = refPng.toString('base64')
  let capturedUrl = ''
  let capturedBody: Record<string, unknown> | null = null

  const mockFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input)
    capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>
    return new Response(
      JSON.stringify({
        id: 'resp_test_1',
        status: 'completed',
        model: DEFAULT_CATALOG_AI_IMAGE_MODEL,
        output: [
          {
            id: 'ig_1',
            type: 'image_generation_call',
            status: 'completed',
            result: fakeOutB64,
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  }

  const result = await generateCatalogAiEditedImages(
    {
      prompt: 'Pure white background product photo',
      productName: 'ABS Safety Helmet',
      referenceImages: [{ url: refDataUrl }],
      aspectRatio: '1:1',
      count: 1,
    },
    {
      env: {
        OPENAI_API_ENDPOINT: 'https://chat.glarivoglass.com',
        OPENAI_API_KEY: 'sk-test-key',
      },
      fetchImpl: mockFetch,
    },
  )

  assert.equal(capturedUrl, 'https://chat.glarivoglass.com/v1/responses')
  assert.equal(result.model, 'gpt-6.2-sol')
  assert.equal(result.referenceCount, 1)
  assert.equal(result.images.length, 1)
  assert.ok(result.images[0].startsWith('data:image/png;base64,'))

  assert.ok(capturedBody)
  const body = capturedBody as {
    model: string
    input: Array<{ content: Array<{ type: string; image_url?: string; text?: string }> }>
    tools: Array<{ type: string; size?: string }>
  }
  assert.equal(body.model, 'gpt-6.2-sol')
  assert.equal(body.tools[0].type, 'image_generation')
  assert.equal(body.tools[0].size, '1024x1024')
  assert.equal(body.input[0].content.filter((c) => c.type === 'input_image').length, 1)

  const extracted = extractGeneratedImagesFromResponsesPayload({
    output: [{ type: 'image_generation_call', result: fakeOutB64 }],
  })
  assert.equal(extracted.length, 1)
})
