import { chromium, type Browser } from 'playwright'

import { getRenderableSections, renderCatalogHtml } from './html-renderer'
import {
  assertCatalogPdfImageBudget,
  prepareCatalogPdfImage,
  type PdfImageRole,
} from './image-pipeline'
import type { CatalogDTO, CatalogQualityPreset } from './types'

const MAX_CONCURRENT_RENDERS = 2
const IDLE_CLOSE_MS = 180_000
const IMAGE_PREP_CONCURRENCY = 6

let sharedBrowser: Browser | null = null
let browserLaunchPromise: Promise<Browser> | null = null
let idleTimer: NodeJS.Timeout | null = null
let activeRenders = 0
const waitQueue: Array<() => void> = []

function acquireRenderSlot(): Promise<void> {
  if (activeRenders < MAX_CONCURRENT_RENDERS) {
    activeRenders += 1
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    waitQueue.push(() => {
      activeRenders += 1
      resolve()
    })
  })
}

function releaseRenderSlot(): void {
  activeRenders = Math.max(0, activeRenders - 1)
  const next = waitQueue.shift()
  if (next) next()
}

function scheduleIdleClose(): void {
  if (idleTimer) clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    if (activeRenders === 0 && sharedBrowser) {
      const toClose = sharedBrowser
      sharedBrowser = null
      browserLaunchPromise = null
      void toClose.close().catch(() => {})
    }
  }, IDLE_CLOSE_MS)
  idleTimer.unref?.()
}

async function launchChromiumWithFallback(): Promise<Browser> {
  const baseArgs = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  const configuredPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim()
  if (configuredPath) {
    return chromium.launch({ headless: true, executablePath: configuredPath, args: baseArgs })
  }
  try {
    return await chromium.launch({ headless: true, args: baseArgs })
  } catch (primaryError) {
    for (const channel of ['chrome', 'msedge'] as const) {
      try {
        return await chromium.launch({ headless: true, channel, args: baseArgs })
      } catch {
        // Try next available system browser channel
      }
    }
    throw primaryError
  }
}

async function getBrowser(): Promise<Browser> {
  if (sharedBrowser?.isConnected()) {
    if (idleTimer) clearTimeout(idleTimer)
    return sharedBrowser
  }
  if (!browserLaunchPromise) {
    browserLaunchPromise = launchChromiumWithFallback()
      .then((browser) => {
        sharedBrowser = browser
        browser.on('disconnected', () => {
          if (sharedBrowser === browser) {
            sharedBrowser = null
            browserLaunchPromise = null
          }
        })
        return browser
      })
      .catch((error) => {
        browserLaunchPromise = null
        throw error
      })
  }
  return browserLaunchPromise
}

async function resolveAllCatalogImages(
  catalog: CatalogDTO,
  preset: CatalogQualityPreset,
): Promise<{ map: Map<string, string>; totalBytes: number; count: number }> {
  const jobs: Array<{ key: string; url: string; privateQuotationKey?: string; role: PdfImageRole }> = []
  const seen = new Set<string>()

  const enqueue = (url: string | null | undefined, privateQuotationKey: string | undefined, role: PdfImageRole) => {
    const key = privateQuotationKey || url?.trim() || ''
    if (!key || seen.has(key)) return
    seen.add(key)
    jobs.push({ key, url: url?.trim() || '', privateQuotationKey, role })
  }

  if (catalog.layoutConfig.showCover) {
    enqueue(catalog.coverConfig.coverImage, undefined, 'cover')
    enqueue(catalog.coverConfig.logoUrl, undefined, 'card')
  }
  if (catalog.layoutConfig.showIntro) {
    for (const img of catalog.introConfig.galleryImages) {
      enqueue(img, undefined, 'banner')
    }
  }
  for (const section of getRenderableSections(catalog.sections)) {
    if (section.showDividerPage && section.bannerImage) {
      enqueue(section.bannerImage, undefined, 'banner')
    }
    const effectiveLayout = section.layoutOverride || catalog.defaultLayout
    const role: PdfImageRole =
      effectiveLayout === 'DETAIL_1'
        ? 'detail'
        : effectiveLayout === 'GRID_6' || effectiveLayout === 'GRID_9' || effectiveLayout === 'GRID_12'
          ? 'compact'
          : 'card'
    const maxImagesPerItem =
      effectiveLayout === 'DETAIL_1' ? 4 : effectiveLayout === 'GRID_2' ? 3 : 1
    for (const item of section.items) {
      for (const img of item.images.slice(0, maxImagesPerItem)) {
        enqueue(img.url, img.privateQuotationKey, role)
      }
    }
  }

  const map = new Map<string, string>()
  let totalBytes = 0
  let count = 0
  let cursor = 0

  async function worker() {
    while (cursor < jobs.length) {
      const idx = cursor++
      const job = jobs[idx]
      const prepared = await prepareCatalogPdfImage(
        { url: job.url, privateQuotationKey: job.privateQuotationKey },
        job.role,
        preset,
      )
      if (prepared) {
        map.set(job.key, prepared.dataUrl)
        totalBytes += prepared.sizeBytes
        count += 1
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(IMAGE_PREP_CONCURRENCY, Math.max(1, jobs.length)) }, () => worker()),
  )

  assertCatalogPdfImageBudget(totalBytes)
  return { map, totalBytes, count }
}

export async function generateCatalogPdfBuffer(
  catalog: CatalogDTO,
  options: {
    quality?: CatalogQualityPreset
    watermark?: boolean
  } = {},
): Promise<{
  pdfBuffer: Buffer
  pageCount: number
  imageCount: number
  totalImageBytes: number
}> {
  const quality = options.quality ?? 'standard'
  const { map, totalBytes, count } = await resolveAllCatalogImages(catalog, quality)
  const { html, pageCount } = renderCatalogHtml(catalog, {
    watermark: options.watermark,
    resolvedImages: map,
  })

  await acquireRenderSlot()
  try {
    const browser = await getBrowser()
    const context = await browser.newContext({ viewport: { width: 794, height: 1123 } })
    try {
      const page = await context.newPage()
      await page.setContent(html, { waitUntil: 'load', timeout: 90_000 })
      const rawPdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
      })
      return {
        pdfBuffer: Buffer.from(rawPdf),
        pageCount,
        imageCount: count,
        totalImageBytes: totalBytes,
      }
    } finally {
      await context.close()
    }
  } finally {
    releaseRenderSlot()
    scheduleIdleClose()
  }
}

export async function closeCatalogPdfBrowser(): Promise<void> {
  if (idleTimer) {
    clearTimeout(idleTimer)
    idleTimer = null
  }
  const browser = sharedBrowser
  sharedBrowser = null
  browserLaunchPromise = null
  if (browser) {
    await browser.close().catch(() => {})
  }
}
