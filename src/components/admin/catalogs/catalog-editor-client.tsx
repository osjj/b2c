'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronUp,
  CloudUpload,
  Copy,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

import { LinePosition } from '@/components/admin/quotation/line-position'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Toaster } from '@/components/ui/sonner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { compressCatalogImageForUpload } from '@/lib/catalog-pdf/image-compression-client'
import { CATALOG_THEME_PRESETS } from '@/lib/catalog-pdf/themes'
import type {
  CatalogDTO,
  CatalogFileDTO,
  CatalogItemInput,
  CatalogLanguage,
  CatalogPageLayout,
  CatalogQualityPreset,
  CatalogSectionInput,
  CatalogThemePreset,
} from '@/lib/catalog-pdf/types'
import { moveLine } from '@/lib/quotation/line-order'
import { CatalogItemEditor } from './catalog-item-editor'
import { ProductSourcePickerDialog } from './product-source-picker-dialog'

type ActivePanel =
  | { type: 'general' }
  | { type: 'cover' }
  | { type: 'intro' }
  | { type: 'back' }
  | { type: 'files' }
  | { type: 'section'; index: number }

const LAYOUT_SHORT_LABELS: Record<CatalogPageLayout, string> = {
  GRID_12: '12品',
  GRID_9: '9品',
  GRID_6: '6品',
  GRID_4: '4品',
  GRID_2: '2品',
  DETAIL_1: '1品',
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function uploadCompressedImage(file: File): Promise<{
  url: string
  objectKey: string
  sha256: string
}> {
  const compressed = await compressCatalogImageForUpload(file)
  const formData = new FormData()
  formData.append('file', compressed)
  const res = await fetch('/api/admin/catalogs/upload-image', {
    method: 'POST',
    body: formData,
  })
  const json = await res.json()
  if (!res.ok || !json.success) {
    throw new Error(json.error || '图片上传失败')
  }
  return json.data
}

export function CatalogEditorClient({ initialCatalog }: { initialCatalog: CatalogDTO }) {
  const [catalog, setCatalog] = useState<CatalogDTO>(initialCatalog)
  const [activePanel, setActivePanel] = useState<ActivePanel>(
    initialCatalog.sections.length > 0 ? { type: 'section', index: 0 } : { type: 'general' },
  )
  const [quality, setQuality] = useState<CatalogQualityPreset>('standard')
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)
  const itemUploadPending = useRef(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // Saving recreates the database rows. Keep input and editor state with each product across moves.
  const [itemKeys, setItemKeys] = useState(() =>
    initialCatalog.sections.map((section, s) => section.items.map((_, i) => `${s}-${i}`)),
  )
  const nextItemKey = useRef(0)
  const [expandedItemKey, setExpandedItemKey] = useState<string | null>(null)
  const expandedItemButton = useRef<HTMLButtonElement>(null)
  const firstHiddenItemButton = useRef<HTMLButtonElement>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [previewPages, setPreviewPages] = useState(0)

  const savingOrUploading = saving || uploadingKey !== null

  function buildPayload(purpose: 'save' | 'preview', overrideCatalog: CatalogDTO = catalog) {
    return {
      title: overrideCatalog.title,
      slug: overrideCatalog.slug,
      subtitle: overrideCatalog.subtitle,
      description: overrideCatalog.description,
      language: overrideCatalog.language,
      status: overrideCatalog.status,
      defaultLayout: overrideCatalog.defaultLayout,
      showOnStorefront: overrideCatalog.showOnStorefront,
      layoutConfig: overrideCatalog.layoutConfig,
      coverConfig: overrideCatalog.coverConfig,
      introConfig: overrideCatalog.introConfig,
      backCoverConfig: overrideCatalog.backCoverConfig,
      sections: overrideCatalog.sections.map((section, sIdx) => ({
        ...section,
        sortOrder: sIdx,
        items: section.items.map((item, iIdx) => ({
          ...item,
          sourceUrl: purpose === 'save' ? item.sourceUrl : undefined,
          specifications: item.specifications.filter((s) => s.label.trim() && s.value.trim()),
          sortOrder: iIdx,
        })),
      })),
    }
  }

  function applyThemePreset(presetId: CatalogThemePreset): CatalogDTO {
    const preset = CATALOG_THEME_PRESETS.find((t) => t.id === presetId) ?? CATALOG_THEME_PRESETS[0]
    const nextCatalog: CatalogDTO = {
      ...catalog,
      layoutConfig: {
        ...catalog.layoutConfig,
        themePreset: preset.id,
        primaryColor: preset.primaryColor,
        accentColor: preset.accentColor,
      },
    }
    setCatalog(nextCatalog)
    return nextCatalog
  }

  async function saveCatalog(silent = false): Promise<CatalogDTO | null> {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/catalogs/${catalog.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload('save')),
      })
      const json = await res.json()
      if (!res.ok || !json.success || json.data?.id !== catalog.id) {
        throw new Error(json.error || '保存失败')
      }
      setCatalog(json.data)
      toast.dismiss('catalog-visibility')
      if (!silent) toast.success('产品目录保存成功', { id: 'catalog-save' })
      return json.data
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存目录失败', { id: 'catalog-save' })
      return null
    } finally {
      setSaving(false)
    }
  }

  async function handlePreview(overrideCatalog?: CatalogDTO) {
    setPreviewOpen(true)
    setPreviewLoading(true)
    try {
      const res = await fetch(`/api/admin/catalogs/${catalog.id}/preview-html`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload('preview', overrideCatalog ?? catalog)),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '预览渲染失败')
      setPreviewHtml(json.data.html)
      setPreviewPages(json.data.pageCount)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '预览失败')
      setPreviewOpen(false)
    } finally {
      setPreviewLoading(false)
    }
  }

  async function handleExportPdf() {
    const saved = await saveCatalog(true)
    if (!saved) return
    setExporting(true)
    try {
      const res = await fetch(`/api/admin/catalogs/${catalog.id}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quality, watermark: false }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error || 'PDF 导出失败')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${saved.slug || 'catalog'}-${quality}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success(`PDF 导出成功（${formatBytes(blob.size)}）`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'PDF 导出失败')
    } finally {
      setExporting(false)
    }
  }

  async function handlePublishToR2() {
    const saved = await saveCatalog(true)
    if (!saved) return
    setPublishing(true)
    try {
      const res = await fetch(`/api/admin/catalogs/${catalog.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quality, updateLatest: true }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '发布到 R2 失败')

      const newFile: CatalogFileDTO = json.data.file
      setCatalog((prev) => ({
        ...prev,
        status: 'PUBLISHED',
        currentVersion: json.data.version,
        files: [newFile, ...prev.files.map((f) => ({ ...f, isLatest: false }))],
      }))
      toast.success(
        `已发布 v${json.data.version} 到 Cloudflare R2（${json.data.pageCount} 页，${formatBytes(newFile.sizeBytes)}）`,
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '发布到 R2 失败')
    } finally {
      setPublishing(false)
    }
  }

  function addSection() {
    const nextSection: CatalogSectionInput = {
      title: `Section ${catalog.sections.length + 1}`,
      subtitle: '',
      description: '',
      bannerImage: '',
      layoutOverride: null,
      showDividerPage: false,
      sortOrder: catalog.sections.length,
      items: [],
    }
    setCatalog((prev) => ({
      ...prev,
      sections: [...prev.sections, nextSection],
    }))
    setItemKeys((keys) => [...keys, []])
    setActivePanel({ type: 'section', index: catalog.sections.length })
  }

  function moveSection(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= catalog.sections.length) return
    setCatalog((prev) => ({ ...prev, sections: moveLine(prev.sections, index, target) }))
    setItemKeys((keys) => moveLine(keys, index, target))
    setActivePanel({ type: 'section', index: target })
  }

  function deleteSection(index: number) {
    if (!window.confirm('确定删除这个章节及其下所有目录产品条目吗？')) return
    setCatalog((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== index),
    }))
    setItemKeys((keys) => keys.filter((_, i) => i !== index))
    setActivePanel({ type: 'general' })
  }

  function updateSection(index: number, patch: Partial<CatalogSectionInput>) {
    setCatalog((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }))
  }

  function updateItem(sectionIdx: number, itemIdx: number, patch: Partial<CatalogItemInput>) {
    setCatalog((prev) => ({
      ...prev,
      sections: prev.sections.map((s, sI) =>
        sI !== sectionIdx
          ? s
          : {
              ...s,
              items: s.items.map((item, iI) => (iI === itemIdx ? { ...item, ...patch } : item)),
            },
      ),
    }))
  }

  async function uploadItemImages(
    sectionIdx: number,
    itemIdx: number,
    files: File[],
    replaceIndex: number | null = null,
  ) {
    if (savingOrUploading || itemUploadPending.current || !files.length) return
    const { images } = catalog.sections[sectionIdx].items[itemIdx]
    const remaining = 4 - images.length
    if (replaceIndex === null && files.length > remaining) {
      toast.error(`每个产品最多 4 张图片，当前还可添加 ${remaining} 张`)
      return
    }
    if (replaceIndex !== null && (!images[replaceIndex] || files.length !== 1)) {
      toast.error('请重新选择要替换的图片')
      return
    }

    // Lock immediately, even for two paste events before React renders the busy state.
    itemUploadPending.current = true
    setUploadingKey(itemKeys[sectionIdx][itemIdx])
    try {
      const nextImages = [...images]
      for (const file of files) {
        const { url, objectKey, sha256 } = await uploadCompressedImage(file)
        if (replaceIndex !== null) {
          nextImages[replaceIndex] = { url, objectKey, sha256, alt: images[replaceIndex].alt }
        } else {
          nextImages.push({ url, objectKey, sha256 })
        }
        updateItem(sectionIdx, itemIdx, { images: [...nextImages] })
      }
      toast.success(replaceIndex === null ? '图片已压缩上传' : 'AI 图片已压缩上传并替换原图')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '上传失败')
    } finally {
      itemUploadPending.current = false
      setUploadingKey(null)
    }
  }

  function applyItemOrder(sectionIdx: number, items: CatalogItemInput[], keys: string[]) {
    updateSection(sectionIdx, { items })
    setItemKeys((prev) => prev.map((current, i) => (i === sectionIdx ? keys : current)))
  }

  function insertItems(sectionIdx: number, index: number, additions: CatalogItemInput[]) {
    if (!additions.length) return
    const items = [...catalog.sections[sectionIdx].items]
    const keys = [...itemKeys[sectionIdx]]
    const newKeys = additions.map(() => `new-${nextItemKey.current++}`)
    items.splice(index, 0, ...additions)
    keys.splice(index, 0, ...newKeys)
    applyItemOrder(sectionIdx, items, keys)
    setExpandedItemKey(newKeys[0])
  }

  function duplicateItem(sectionIdx: number, itemIdx: number) {
    const items = catalog.sections[sectionIdx].items
    if (savingOrUploading || itemUploadPending.current || !items[itemIdx]) return
    if (items.length >= 200) {
      toast.error('每个章节最多 200 个产品，当前章节已满')
      return
    }

    const copy = structuredClone(items[itemIdx])
    delete copy.id
    const copyIndex = itemIdx + 1
    copy.sortOrder = copyIndex
    insertItems(sectionIdx, copyIndex, [copy])
    requestAnimationFrame(() => {
      expandedItemButton.current?.focus({ preventScroll: true })
      expandedItemButton.current?.scrollIntoView({ block: 'center', inline: 'nearest' })
    })
    toast.success('已在下方复制商品，编辑完成后请点击「保存」')
  }

  function moveItem(sectionIdx: number, itemIdx: number, target: number) {
    if (savingOrUploading || itemUploadPending.current || pickerOpen) return
    const items = catalog.sections[sectionIdx].items
    if (items[itemIdx]?.isHidden || items[target]?.isHidden) return
    const next = moveLine(items, itemIdx, target)
    if (next === items) return
    applyItemOrder(sectionIdx, next, moveLine(itemKeys[sectionIdx], itemIdx, target))
  }

  function toggleItemVisibility(sectionIdx: number, itemIdx: number) {
    if (savingOrUploading || itemUploadPending.current || pickerOpen) return
    const items = [...catalog.sections[sectionIdx].items]
    const item = items[itemIdx]
    const target = item.isHidden ? visibleItemCount : items.length - 1
    items[itemIdx] = { ...item, isHidden: !item.isHidden }
    applyItemOrder(
      sectionIdx,
      moveLine(items, itemIdx, target),
      moveLine(itemKeys[sectionIdx], itemIdx, target),
    )
    toast.success(
      item.isHidden ? '已恢复显示，排在可见商品末尾' : '已隐藏商品并移到本章末尾',
      { id: 'catalog-visibility', description: '请点击「保存」保留更改。' },
    )
  }

  function removeItem(sectionIdx: number, itemIdx: number) {
    const section = catalog.sections[sectionIdx]
    if (!section) return
    const keys = itemKeys[sectionIdx]
    if (expandedItemKey === keys[itemIdx]) setExpandedItemKey(null)
    applyItemOrder(
      sectionIdx,
      section.items.filter((_, idx) => idx !== itemIdx),
      keys.filter((_, idx) => idx !== itemIdx),
    )
  }

  const activeSection =
    activePanel.type === 'section' ? catalog.sections[activePanel.index] ?? null : null
  const visibleItemCount = activeSection?.items.filter((item) => !item.isHidden).length ?? 0
  const hiddenItemCount = (activeSection?.items.length ?? 0) - visibleItemCount

  return (
    <div className="space-y-4">
      {/* Top sticky toolbar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/catalogs">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              返回
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold">{catalog.title}</h1>
              <Badge variant={catalog.status === 'PUBLISHED' ? 'default' : 'secondary'}>
                {catalog.status === 'PUBLISHED' ? `v${catalog.currentVersion}` : '草稿'}
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {catalog.sections.length} 章节 ·{' '}
              {catalog.sections.reduce((s, sec) => s + sec.items.length, 0)} 个产品
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={quality} onValueChange={(v) => setQuality(v as CatalogQualityPreset)}>
            <SelectTrigger className="h-9 w-44 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">标准分享版 (150 DPI)</SelectItem>
              <SelectItem value="print">高清印刷版 (300 DPI)</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" disabled={savingOrUploading} onClick={() => void saveCatalog()}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
            保存
          </Button>

          <Button variant="outline" size="sm" onClick={() => void handlePreview()}>
            <Eye className="mr-1.5 h-4 w-4" />
            预览画册
          </Button>

          <Button variant="secondary" size="sm" disabled={exporting || savingOrUploading} onClick={() => void handleExportPdf()}>
            {exporting ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-1.5 h-4 w-4" />
            )}
            导出 PDF
          </Button>

          <Button size="sm" disabled={publishing || savingOrUploading} onClick={() => void handlePublishToR2()}>
            {publishing ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <CloudUpload className="mr-1.5 h-4 w-4" />
            )}
            发布到 R2
          </Button>
        </div>
      </div>

      {/* Main layout: Left nav + Right editor */}
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Left structure tree */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">目录结构</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 p-3 pt-0">
            {[
              { key: 'general', label: '基础设置与开关' },
              { key: 'cover', label: `封面页${catalog.layoutConfig.showCover ? '' : ' (隐藏)'}` },
              { key: 'intro', label: `公司简介页${catalog.layoutConfig.showIntro ? '' : ' (隐藏)'}` },
              { key: 'back', label: `封底联系页${catalog.layoutConfig.showBackCover ? '' : ' (隐藏)'}` },
              { key: 'files', label: `R2 发布记录 (${catalog.files.length})` },
            ].map((item) => {
              const active = activePanel.type === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActivePanel({ type: item.key as ActivePanel['type'] } as ActivePanel)}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    active ? 'bg-primary text-primary-foreground font-medium' : 'hover:bg-muted'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}

            <div className="mt-4 flex items-center justify-between border-t pt-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                产品章节
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs"
                disabled={savingOrUploading}
                onClick={addSection}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                新增
              </Button>
            </div>

            <div className="space-y-1">
              {catalog.sections.map((section, idx) => {
                const active = activePanel.type === 'section' && activePanel.index === idx
                return (
                  <div
                    key={section.id || `sec-${idx}`}
                    className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-sm ${
                      active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                    }`}
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left"
                      onClick={() => setActivePanel({ type: 'section', index: idx })}
                    >
                      <span className="mr-1.5 opacity-70">{String(idx + 1).padStart(2, '0')}</span>
                      {section.title} ({section.items.length})
                    </button>
                    {section.layoutOverride && (
                      <span
                        className={`shrink-0 rounded px-1 py-0.5 text-[10px] font-medium leading-none ${
                          active
                            ? 'bg-primary-foreground/20 text-primary-foreground'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                        title={`该章节单独锁定为 ${LAYOUT_SHORT_LABELS[section.layoutOverride]}，不跟随全局默认版式`}
                      >
                        {LAYOUT_SHORT_LABELS[section.layoutOverride]}
                      </span>
                    )}
                    <button
                      type="button"
                      className="p-0.5 opacity-70 hover:opacity-100"
                      disabled={savingOrUploading}
                      onClick={() => moveSection(idx, -1)}
                      title="上移"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="p-0.5 opacity-70 hover:opacity-100"
                      disabled={savingOrUploading}
                      onClick={() => moveSection(idx, 1)}
                      title="下移"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Right workspace */}
        <div className="min-w-0 space-y-4">
          {activePanel.type === 'general' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">基础设置与全局开关</CardTitle>
                <CardDescription>控制目录语言、品牌主色、默认网格密度与字段显示。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Curated Visual Theme Presets */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>画册视觉风格模板</Label>
                    <span className="text-xs text-muted-foreground">
                      切换风格会自动同步推荐配色，也可在下方微调 HEX
                    </span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {CATALOG_THEME_PRESETS.map((preset) => {
                      const selected =
                        (catalog.layoutConfig.themePreset || 'industrial_navy') === preset.id
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyThemePreset(preset.id)}
                          className={`group flex flex-col gap-2 rounded-lg border p-3 text-left transition-all ${
                            selected
                              ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                              : 'border-border bg-card hover:border-primary/40 hover:bg-muted/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-4 w-4 rounded-sm border border-black/15"
                                style={{ backgroundColor: preset.primaryColor }}
                              />
                              <span
                                className="h-4 w-4 rounded-sm border border-black/15"
                                style={{ backgroundColor: preset.accentColor }}
                              />
                              <span
                                className="h-4 w-4 rounded-sm border border-black/15"
                                style={{ backgroundColor: preset.paperColor }}
                              />
                            </div>
                            {selected && (
                              <Badge variant="default" className="h-5 px-1.5 text-[10px]">
                                当前使用
                              </Badge>
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-semibold">{preset.name}</div>
                            <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                              {preset.tagline}
                            </div>
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {preset.description}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid gap-4 border-t pt-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>目录标题</Label>
                    <Input
                      value={catalog.title}
                      onChange={(e) => setCatalog({ ...catalog, title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Slug（用于生成 R2 路径 catalogs/slug/latest.pdf）</Label>
                    <Input
                      value={catalog.slug}
                      onChange={(e) => setCatalog({ ...catalog, slug: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>目录语言</Label>
                    <Select
                      value={catalog.language}
                      onValueChange={(v) => setCatalog({ ...catalog, language: v as CatalogLanguage })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ENGLISH">英文 (English)</SelectItem>
                        <SelectItem value="BILINGUAL">中英双语 (Bilingual)</SelectItem>
                        <SelectItem value="CHINESE">中文 (Chinese)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>默认产品页版式</Label>
                    <Select
                      value={catalog.defaultLayout}
                      onValueChange={(v) => {
                        const nextLayout = v as CatalogPageLayout
                        const prevLayout = catalog.defaultLayout
                        setCatalog((prev) => ({
                          ...prev,
                          defaultLayout: nextLayout,
                          sections: prev.sections.map((section) =>
                            section.layoutOverride === prevLayout
                              ? { ...section, layoutOverride: null }
                              : section,
                          ),
                        }))
                      }}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GRID_12">12 品/页 (3×4 极密画册)</SelectItem>
                        <SelectItem value="GRID_9">9 品/页 (3×3 高密度画册)</SelectItem>
                        <SelectItem value="GRID_6">6 品/页 (2×3 紧凑画册)</SelectItem>
                        <SelectItem value="GRID_4">4 品/页 (2×2 工业画册)</SelectItem>
                        <SelectItem value="GRID_2">2 品/页 (重点参数卡)</SelectItem>
                        <SelectItem value="DETAIL_1">1 品/页 (单品规格书)</SelectItem>
                      </SelectContent>
                    </Select>
                    {(() => {
                      const overriddenCount = catalog.sections.filter((s) => Boolean(s.layoutOverride)).length
                      if (overriddenCount === 0) return null
                      return (
                        <div className="flex items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                          <span>
                            有 {overriddenCount} 个章节单独锁定了版式，不会跟随全局切换
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-6 shrink-0 border-amber-300 bg-white px-2 text-[11px] text-amber-900 hover:bg-amber-100 dark:bg-transparent dark:text-amber-100"
                            onClick={() => {
                              setCatalog((prev) => ({
                                ...prev,
                                sections: prev.sections.map((s) => ({ ...s, layoutOverride: null })),
                              }))
                              toast.success(
                                `已将全部 ${catalog.sections.length} 个章节统一为「${LAYOUT_SHORT_LABELS[catalog.defaultLayout]}/页」，请点击保存生效`,
                              )
                            }}
                          >
                            全部统一为此版式
                          </Button>
                        </div>
                      )
                    })()}
                  </div>
                  <div className="space-y-1.5">
                    <Label>品牌主色 (HEX)</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        className="h-9 w-12 p-1"
                        value={catalog.layoutConfig.primaryColor}
                        onChange={(e) =>
                          setCatalog({
                            ...catalog,
                            layoutConfig: { ...catalog.layoutConfig, primaryColor: e.target.value },
                          })
                        }
                      />
                      <Input
                        value={catalog.layoutConfig.primaryColor}
                        onChange={(e) =>
                          setCatalog({
                            ...catalog,
                            layoutConfig: { ...catalog.layoutConfig, primaryColor: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>强调色 (HEX)</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        className="h-9 w-12 p-1"
                        value={catalog.layoutConfig.accentColor}
                        onChange={(e) =>
                          setCatalog({
                            ...catalog,
                            layoutConfig: { ...catalog.layoutConfig, accentColor: e.target.value },
                          })
                        }
                      />
                      <Input
                        value={catalog.layoutConfig.accentColor}
                        onChange={(e) =>
                          setCatalog({
                            ...catalog,
                            layoutConfig: { ...catalog.layoutConfig, accentColor: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>页眉左侧文案</Label>
                    <Input
                      value={catalog.layoutConfig.headerText}
                      onChange={(e) =>
                        setCatalog({
                          ...catalog,
                          layoutConfig: { ...catalog.layoutConfig, headerText: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>页脚左侧文案</Label>
                    <Input
                      value={catalog.layoutConfig.footerText}
                      onChange={(e) =>
                        setCatalog({
                          ...catalog,
                          layoutConfig: { ...catalog.layoutConfig, footerText: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 border-t pt-4 sm:grid-cols-2 md:grid-cols-3">
                  {(
                    [
                      ['showCover', '显示封面页'],
                      ['showIntro', '显示公司简介页'],
                      ['showToc', '显示独立目录页 (TOC)'],
                      ['showBackCover', '显示封底联系页'],
                      ['showSku', '显示型号 / SKU'],
                      ['showMoq', '显示 MOQ'],
                      ['showPrice', '全局显示参考价'],
                      ['showCertifications', '显示认证徽章'],
                    ] as const
                  ).map(([field, label]) => (
                    <label
                      key={field}
                      className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                    >
                      <span>{label}</span>
                      <Switch
                        checked={catalog.layoutConfig[field]}
                        onCheckedChange={(checked) =>
                          setCatalog({
                            ...catalog,
                            layoutConfig: { ...catalog.layoutConfig, [field]: checked },
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {activePanel.type === 'cover' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">封面页配置</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>顶部期号/年份标识</Label>
                    <Input
                      value={catalog.coverConfig.eyebrow}
                      onChange={(e) =>
                        setCatalog({
                          ...catalog,
                          coverConfig: { ...catalog.coverConfig, eyebrow: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>右上角版本标签</Label>
                    <Input
                      value={catalog.coverConfig.editionLabel}
                      onChange={(e) =>
                        setCatalog({
                          ...catalog,
                          coverConfig: { ...catalog.coverConfig, editionLabel: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>封面主标题</Label>
                  <Input
                    value={catalog.coverConfig.title}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        coverConfig: { ...catalog.coverConfig, title: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>封面副标题</Label>
                  <Textarea
                    rows={2}
                    value={catalog.coverConfig.subtitle}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        coverConfig: { ...catalog.coverConfig, subtitle: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>底部认证徽章（英文逗号分隔）</Label>
                  <Input
                    value={catalog.coverConfig.certifications.join(', ')}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        coverConfig: {
                          ...catalog.coverConfig,
                          certifications: e.target.value
                            .split(/[,，]/)
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 8),
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>封面主图（自动压缩上传至 R2）</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <Input
                      className="flex-1"
                      placeholder="https://... 或点击右侧上传"
                      value={catalog.coverConfig.coverImage}
                      onChange={(e) =>
                        setCatalog({
                          ...catalog,
                          coverConfig: { ...catalog.coverConfig, coverImage: e.target.value },
                        })
                      }
                    />
                    <Button variant="outline" size="sm" asChild disabled={savingOrUploading}>
                      <label className="cursor-pointer">
                        {uploadingKey === 'cover' ? (
                          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                        ) : (
                          <ImagePlus className="mr-1.5 h-4 w-4" />
                        )}
                        上传封面图
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={savingOrUploading}
                          onChange={async (e) => {
                            const file = e.target.files?.[0]
                            e.target.value = ''
                            if (!file) return
                            setUploadingKey('cover')
                            try {
                              const uploaded = await uploadCompressedImage(file)
                              setCatalog((prev) => ({
                                ...prev,
                                coverConfig: { ...prev.coverConfig, coverImage: uploaded.url },
                              }))
                              toast.success('封面图已压缩并上传')
                            } catch (err) {
                              toast.error(err instanceof Error ? err.message : '上传失败')
                            } finally {
                              setUploadingKey(null)
                            }
                          }}
                        />
                      </label>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activePanel.type === 'intro' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">公司简介与制造实力页</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>页面标题</Label>
                  <Input
                    value={catalog.introConfig.heading}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        introConfig: { ...catalog.introConfig, heading: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>公司介绍正文</Label>
                  <Textarea
                    rows={5}
                    value={catalog.introConfig.body}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        introConfig: { ...catalog.introConfig, body: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>核心实力指标（最多 4–6 项）</Label>
                  <div className="grid gap-2 md:grid-cols-2">
                    {catalog.introConfig.highlights.map((h, i) => (
                      <div key={i} className="flex gap-2">
                        <Input
                          className="w-28"
                          placeholder="指标值"
                          value={h.metric}
                          onChange={(e) => {
                            const next = catalog.introConfig.highlights.map((item, idx) =>
                              idx === i ? { ...item, metric: e.target.value } : item,
                            )
                            setCatalog({
                              ...catalog,
                              introConfig: { ...catalog.introConfig, highlights: next },
                            })
                          }}
                        />
                        <Input
                          placeholder="说明文案"
                          value={h.label}
                          onChange={(e) => {
                            const next = catalog.introConfig.highlights.map((item, idx) =>
                              idx === i ? { ...item, label: e.target.value } : item,
                            )
                            setCatalog({
                              ...catalog,
                              introConfig: { ...catalog.introConfig, highlights: next },
                            })
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {activePanel.type === 'back' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">封底联系页配置</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5 md:col-span-2">
                  <Label>公司名称</Label>
                  <Input
                    value={catalog.backCoverConfig.companyName}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, companyName: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>品牌标语</Label>
                  <Input
                    value={catalog.backCoverConfig.tagline}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, tagline: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>联系邮箱</Label>
                  <Input
                    value={catalog.backCoverConfig.email}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, email: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>联系电话</Label>
                  <Input
                    value={catalog.backCoverConfig.phone}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, phone: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>WhatsApp</Label>
                  <Input
                    value={catalog.backCoverConfig.whatsapp}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, whatsapp: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>官网地址</Label>
                  <Input
                    value={catalog.backCoverConfig.website}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, website: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>公司/工厂地址</Label>
                  <Input
                    value={catalog.backCoverConfig.address}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, address: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>底部声明/备注</Label>
                  <Textarea
                    rows={2}
                    value={catalog.backCoverConfig.note}
                    onChange={(e) =>
                      setCatalog({
                        ...catalog,
                        backCoverConfig: { ...catalog.backCoverConfig, note: e.target.value },
                      })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {activePanel.type === 'files' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Cloudflare R2 发布历史</CardTitle>
                <CardDescription>
                  点击右上角「发布到 R2」会自动递增版本号并同步更新固定链接{' '}
                  <code>catalogs/{catalog.slug}/latest.pdf</code>。
                </CardDescription>
              </CardHeader>
              <CardContent>
                {catalog.files.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    尚未发布过到 R2，点击右上角「发布到 R2」生成首个正式版本。
                  </p>
                ) : (
                  <div className="divide-y">
                    {catalog.files.map((file) => (
                      <div
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                      >
                        <div>
                          <div className="flex items-center gap-2 font-medium">
                            <span>{file.filename}</span>
                            {file.isLatest && <Badge>最新</Badge>}
                            {file.qualityPreset && (
                              <Badge variant="outline">{file.qualityPreset}</Badge>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {formatBytes(file.sizeBytes)}
                            {file.pageCount ? ` · ${file.pageCount} 页` : ''} ·{' '}
                            {new Date(file.createdAt).toLocaleString('zh-CN')}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              void navigator.clipboard.writeText(file.publicUrl)
                              toast.success('已复制 R2 链接')
                            }}
                          >
                            <Copy className="mr-1.5 h-3.5 w-3.5" />
                            复制链接
                          </Button>
                          <Button size="sm" variant="outline" asChild>
                            <a href={file.publicUrl} target="_blank" rel="noreferrer">
                              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                              打开
                            </a>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activePanel.type === 'section' && activeSection && (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <div>
                    <CardTitle className="text-base">
                      章节 {String(activePanel.index + 1).padStart(2, '0')} 设置
                    </CardTitle>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    disabled={savingOrUploading}
                    onClick={() => deleteSection(activePanel.index)}
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    删除章节
                  </Button>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>章节标题 *</Label>
                    <Input
                      value={activeSection.title}
                      onChange={(e) => updateSection(activePanel.index, { title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>章节副标题（可选）</Label>
                    <Input
                      value={activeSection.subtitle || ''}
                      onChange={(e) =>
                        updateSection(activePanel.index, { subtitle: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>本章节产品页版式</Label>
                    <Select
                      value={activeSection.layoutOverride || 'INHERIT'}
                      onValueChange={(v) =>
                        updateSection(activePanel.index, {
                          layoutOverride: v === 'INHERIT' ? null : (v as CatalogPageLayout),
                        })
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INHERIT">
                          跟随全局默认 ({LAYOUT_SHORT_LABELS[catalog.defaultLayout]}/页)
                        </SelectItem>
                        <SelectItem value="GRID_12">12 品/页 (3×4 极密画册)</SelectItem>
                        <SelectItem value="GRID_9">9 品/页 (3×3 高密度)</SelectItem>
                        <SelectItem value="GRID_6">6 品/页 (2×3 紧凑网格)</SelectItem>
                        <SelectItem value="GRID_4">4 品/页 (2×2 网格)</SelectItem>
                        <SelectItem value="GRID_2">2 品/页 (重点参数卡)</SelectItem>
                        <SelectItem value="DETAIL_1">1 品/页 (单品规格书)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <label className="flex w-full items-center justify-between rounded-md border px-3 py-2 text-sm">
                      <span>生成独立章节扉页</span>
                      <Switch
                        checked={activeSection.showDividerPage}
                        onCheckedChange={(checked) =>
                          updateSection(activePanel.index, { showDividerPage: checked })
                        }
                      />
                    </label>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                  <div className="min-w-0 flex-1 basis-60 space-y-1.5">
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      章节产品列表 ({activeSection.items.length})
                      {hiddenItemCount > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-7 gap-1 text-xs"
                          title="跳转到本章末尾的隐藏商品"
                          onClick={() => {
                            firstHiddenItemButton.current?.focus({ preventScroll: true })
                            firstHiddenItemButton.current?.scrollIntoView({ block: 'center' })
                          }}
                        >
                          <EyeOff className="size-3.5" />
                          已隐藏 {hiddenItemCount}
                          <ArrowDown className="size-3" />
                        </Button>
                      )}
                    </CardTitle>
                    <CardDescription>
                      {hiddenItemCount > 0 && `显示 ${visibleItemCount} 个商品。隐藏商品不会出现在预览和新生成的 PDF 中。`}
                      {visibleItemCount > 1
                        ? '修改序号后按回车或点击别处移动，按 Esc 取消。调整后请保存。'
                        : hiddenItemCount === 0 && '支持从商城商品、报价产品库导入或手动录入，展开条目即可微调参数与图片。'}
                    </CardDescription>
                  </div>
                  <Button size="sm" disabled={savingOrUploading} onClick={() => setPickerOpen(true)}>
                    <Plus className="mr-1.5 h-4 w-4" />
                    添加产品
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {activeSection.items.length === 0 ? (
                    <div className="rounded-md border border-dashed py-10 text-center text-sm text-muted-foreground">
                      该章节暂无产品，点击右上角「添加产品」导入或手动录入。
                    </div>
                  ) : (
                    activeSection.items.map((item, itemIdx) => {
                      const itemKey = itemKeys[activePanel.index][itemIdx]
                      const expanded = expandedItemKey === itemKey
                      const thumb = item.images[0]?.url
                      return (
                        <div
                          key={itemKey}
                          className={`rounded-md border ${item.isHidden ? 'border-dashed bg-muted/40' : 'bg-card'}`}
                        >
                          <div className="flex flex-wrap items-center gap-3 p-3">
                            {item.isHidden ? (
                              <div className="sm:w-32">
                                <Badge variant="secondary" className="gap-1 text-muted-foreground">
                                  <EyeOff className="size-3.5" />
                                  已隐藏
                                </Badge>
                              </div>
                            ) : (
                              <LinePosition
                                key={visibleItemCount}
                                position={itemIdx + 1}
                                total={visibleItemCount}
                                disabled={savingOrUploading || pickerOpen || visibleItemCount === 1}
                                onCommit={(position) => moveItem(activePanel.index, itemIdx, position - 1)}
                              />
                            )}
                            <button
                              type="button"
                              className="flex min-w-0 grow basis-48 items-center gap-3 text-left"
                              onClick={() => setExpandedItemKey(expanded ? null : itemKey)}
                            >
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border bg-white">
                                {thumb ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={thumb} alt="" className="h-full w-full object-contain" />
                                ) : (
                                  <span className="text-[10px] text-muted-foreground">无图</span>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="truncate font-medium text-sm">
                                    {item.nameEn || item.nameZh || '未命名产品'}
                                  </span>
                                  <Badge variant="outline" className="text-[10px]">
                                    {item.sourceType === 'STORE_PRODUCT'
                                      ? '商城导入'
                                      : item.sourceType === 'QUOTATION_PRODUCT'
                                        ? '报价库导入'
                                        : '手动录入'}
                                  </Badge>
                                </div>
                                <div className="mt-0.5 text-xs text-muted-foreground">
                                  {[
                                    item.model,
                                    item.sku,
                                    item.moqText && `MOQ ${item.moqText}`,
                                    item.productUrl?.trim() && '已配置详情页按钮',
                                    `${item.specifications.length} 项规格`,
                                    `${item.images.length} 张图`,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </div>
                              </div>
                            </button>
                            <div className="flex flex-wrap items-center gap-1 max-sm:w-full max-sm:[&>button]:px-2 max-sm:[&>button>svg]:hidden">
                              <Button
                                ref={expanded ? expandedItemButton : null}
                                size="sm"
                                variant={expanded ? 'secondary' : 'outline'}
                                className="h-8 gap-1 px-2.5 text-xs pointer-coarse:h-11"
                                onClick={() => setExpandedItemKey(expanded ? null : itemKey)}
                              >
                                {expanded ? (
                                  <>
                                    <ChevronUp className="h-3.5 w-3.5" />
                                    收起
                                  </>
                                ) : (
                                  <>
                                    <Pencil className="h-3.5 w-3.5" />
                                    编辑
                                  </>
                                )}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                title="复制当前商品"
                                className="h-8 gap-1 px-2.5 text-xs pointer-coarse:h-11"
                                disabled={savingOrUploading}
                                onClick={() => duplicateItem(activePanel.index, itemIdx)}
                              >
                                <Copy className="h-3.5 w-3.5" />
                                复制
                              </Button>
                              <Button
                                ref={item.isHidden && itemIdx === visibleItemCount ? firstHiddenItemButton : null}
                                type="button"
                                size="sm"
                                variant="outline"
                                title={item.isHidden ? '恢复到可见商品末尾' : '移到本章末尾，在画册预览和 PDF 中隐藏'}
                                className="h-8 gap-1 px-2.5 text-xs pointer-coarse:h-11"
                                disabled={savingOrUploading || pickerOpen}
                                onClick={() => toggleItemVisibility(activePanel.index, itemIdx)}
                              >
                                {item.isHidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                                {item.isHidden ? '恢复显示' : '隐藏'}
                              </Button>
                              <div className="ml-auto flex items-center gap-1">
                                {!item.isHidden && (
                                  <>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="上移"
                                      disabled={savingOrUploading || itemIdx === 0}
                                      onClick={() => moveItem(activePanel.index, itemIdx, itemIdx - 1)}
                                    >
                                      <ArrowUp className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="下移"
                                      disabled={savingOrUploading || itemIdx === visibleItemCount - 1}
                                      onClick={() => moveItem(activePanel.index, itemIdx, itemIdx + 1)}
                                    >
                                      <ArrowDown className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  title="移除产品"
                                  disabled={savingOrUploading}
                                  onClick={() => removeItem(activePanel.index, itemIdx)}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </div>
                          </div>

                          {expanded && (
                            <CatalogItemEditor
                              item={item}
                              uploading={uploadingKey === itemKey}
                              uploadDisabled={savingOrUploading}
                              onChange={(patch) => updateItem(activePanel.index, itemIdx, patch)}
                              onUploadImages={(files, replaceIndex) =>
                                uploadItemImages(activePanel.index, itemIdx, files, replaceIndex)
                              }
                            />
                          )}
                        </div>
                      )
                    })
                  )}
                </CardContent>
              </Card>

              <ProductSourcePickerDialog
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                onAddItems={(newItems) => {
                  insertItems(activePanel.index, visibleItemCount, newItems)
                  toast.success(
                    `已添加 ${newItems.length} 个产品到「${activeSection.title}」，可直接修改其内容（不影响原商品库）`,
                  )
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Live Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="flex h-[92vh] max-w-6xl flex-col">
          <DialogHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pr-8">
            <div>
              <DialogTitle>画册实时预览 {previewPages ? `（共 ${previewPages} 页）` : ''}</DialogTitle>
              <DialogDescription>
                预览与 Playwright 导出 PDF 使用完全一致的 A4 竖版排版模板，可直接切换风格对比。
              </DialogDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATALOG_THEME_PRESETS.map((preset) => {
                const active =
                  (catalog.layoutConfig.themePreset || 'industrial_navy') === preset.id
                return (
                  <Button
                    key={preset.id}
                    type="button"
                    size="sm"
                    variant={active ? 'default' : 'outline'}
                    className="h-8 gap-1.5 px-2.5 text-xs"
                    disabled={previewLoading}
                    onClick={() => {
                      const next = applyThemePreset(preset.id)
                      void handlePreview(next)
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/40"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    {preset.name}
                  </Button>
                )
              })}
            </div>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden rounded-md border bg-slate-200">
            {previewLoading ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                正在渲染画册预览...
              </div>
            ) : (
              <iframe
                title="Catalog Preview"
                srcDoc={previewHtml}
                className="h-full w-full border-0"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Toaster
        position="top-center"
        offset={88}
        richColors
        closeButton
        containerAriaLabel="画册操作提示"
        toastOptions={{ closeButtonAriaLabel: '关闭提示' }}
      />
    </div>
  )
}
