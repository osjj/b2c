'use client'

import { useState } from 'react'
import {
  Check,
  Loader2,
  Sparkles,
  Upload,
  Wand2,
  X,
  ZoomIn,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { CatalogImageRef } from '@/lib/catalog-pdf/types'
import { cn } from '@/lib/utils'
import { WHITE_BG_BASE_PROMPT, WHITE_BG_NEGATIVE_PROMPT } from '@/types/ai-generation'

const CATALOG_AI_MODELS = [
  { id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol（推荐）' },
  { id: 'gpt-6.1-sol', name: 'GPT-6.1 Sol' },
] as const

const DEFAULT_MODEL = 'gpt-6.2-sol'

interface CatalogAiPromptPreset {
  id: string
  label: string
  badge?: string
  buildPrompt: (productName: string) => string
}

const CATALOG_AI_PROMPT_PRESETS: CatalogAiPromptPreset[] = [
  {
    id: 'white-bg',
    label: '商品白底图',
    badge: '推荐',
    buildPrompt: (name) =>
      `${name ? `Product: ${name}. ` : ''}${WHITE_BG_BASE_PROMPT} Remove all original background clutter, Chinese/English text, logos, watermarks, and extra props. Keep the exact product shape, color, and material details from the reference image. [Negative: ${WHITE_BG_NEGATIVE_PROMPT}]`,
  },
  {
    id: 'clean-hd',
    label: '去文字/去水印高清化',
    buildPrompt: (name) =>
      `${name ? `Product: ${name}. ` : ''}Clean up the reference product photo: remove all text labels, promotional badges, watermarks, logos, and background artifacts while preserving the exact product appearance, color, and proportions. Enhance lighting, sharpness, and studio clarity on a clean pure white background (#FFFFFF).`,
  },
  {
    id: 'white-bg-34',
    label: '白底 45° 立体主图',
    buildPrompt: (name) =>
      `${name ? `Product: ${name}. ` : ''}Three-quarter (45 degree) studio product shot of the exact product shown in the reference image, centered on a pure white background (#FFFFFF), soft natural contact shadow, crisp industrial catalog lighting, full product visible with balanced margins, no text, no watermark, no extra props.`,
  },
  {
    id: 'texture-boost',
    label: '工业质感棚拍增强',
    buildPrompt: (name) =>
      `${name ? `Product: ${name}. ` : ''}Upgrade the reference product photo to publication-grade B2B industrial catalog photography on a pure white background (#FFFFFF). Highlight realistic material textures, stitching, contours, and surface finish with balanced softbox studio lighting and subtle grounded shadow. No text, no watermark.`,
  },
  {
    id: 'scene-industrial',
    label: '工业作业场景图',
    buildPrompt: (name) =>
      `Professional B2B industrial photography featuring ${name || 'the exact PPE product from the reference image'} being worn or used in a modern manufacturing or construction environment. Keep the product appearance strictly faithful to the reference image, sharp focus on the product, natural depth-of-field background, no text or watermark.`,
  },
]

interface ReferenceEntry {
  key: string
  url: string
  privateQuotationKey?: string
  label: string
  isCustom?: boolean
}

interface CatalogAiImageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productName: string
  /** All existing images of the catalog item */
  itemImages: CatalogImageRef[]
  /** Index of the image being edited/replaced, or null for add-new mode */
  targetIndex: number | null
  /** Maximum total images allowed on the item (default 4) */
  maxImages?: number
  /** Uploads and saves the chosen AI image (replaceIndex !== null replaces in place; null appends) */
  onApplyImage: (file: File, replaceIndex: number | null) => Promise<void>
}

export function CatalogAiImageDialog({
  open,
  onOpenChange,
  productName,
  itemImages,
  targetIndex,
  maxImages = 4,
  onApplyImage,
}: CatalogAiImageDialogProps) {
  const [selectedRefKeys, setSelectedRefKeys] = useState<string[]>([])
  const [customRefs, setCustomRefs] = useState<ReferenceEntry[]>([])
  const [model, setModel] = useState<string>(DEFAULT_MODEL)
  const [aspectRatio, setAspectRatio] = useState<string>('1:1')
  const [count, setCount] = useState<number>(1)
  const [prompt, setPrompt] = useState<string>('')
  const [activePresetId, setActivePresetId] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [applying, setApplying] = useState(false)
  const [generatedImages, setGeneratedImages] = useState<string[]>([])
  const [selectedGeneratedIdx, setSelectedGeneratedIdx] = useState<number>(0)
  const [error, setError] = useState<string>('')
  const [zoomSrc, setZoomSrc] = useState<string | null>(null)

  const existingRefs: ReferenceEntry[] = itemImages.map((img, idx) => ({
    key: `item-${idx}-${img.url}`,
    url: img.url,
    privateQuotationKey: img.privateQuotationKey,
    label: idx === 0 ? '主图' : `图 ${idx + 1}`,
  }))
  const allRefs: ReferenceEntry[] = [...existingRefs, ...customRefs]

  // A null target means add mode. Only opening or changing targets starts a new draft.
  const [previousTarget, setPreviousTarget] = useState<number | null | 'closed'>('closed')
  const currentTarget = open ? targetIndex : 'closed'
  if (previousTarget !== currentTarget) {
    setPreviousTarget(currentTarget)
    if (open) {
      setCustomRefs([])
      setGeneratedImages([])
      setSelectedGeneratedIdx(0)
      setError('')
      setModel(DEFAULT_MODEL)
      setAspectRatio('1:1')
      setCount(1)

      const target = targetIndex === null ? undefined : existingRefs[targetIndex]
      setSelectedRefKeys(target ? [target.key] : existingRefs.slice(0, 4).map(ref => ref.key))
      const defaultPreset = CATALOG_AI_PROMPT_PRESETS[0]
      setPrompt(defaultPreset.buildPrompt(productName))
      setActivePresetId(defaultPreset.id)
    }
  }

  const selectedRefs = allRefs.filter((r) => selectedRefKeys.includes(r.key))
  const primaryOriginalUrl =
    targetIndex !== null && itemImages[targetIndex] ? itemImages[targetIndex].url : null

  function toggleRefKey(key: string) {
    setSelectedRefKeys((prev) => {
      if (prev.includes(key)) {
        return prev.filter((k) => k !== key)
      }
      if (prev.length >= 4) {
        toast.error('最多同时引用 4 张参考图作为上下文')
        return prev
      }
      return [...prev, key]
    })
  }

  async function handleAddCustomReference(files: FileList | null) {
    if (!files || !files.length) return
    const remainingSlots = Math.max(0, 4 - selectedRefKeys.length)
    const added: ReferenceEntry[] = []

    for (const file of Array.from(files).slice(0, Math.max(1, remainingSlots))) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.readAsDataURL(file)
      })
      if (!dataUrl) continue
      const key = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      added.push({ key, url: dataUrl, label: '上传参考', isCustom: true })
    }

    if (added.length) {
      setCustomRefs((prev) => [...prev, ...added])
      setSelectedRefKeys((prev) => [...prev, ...added.map((a) => a.key)].slice(0, 4))
    }
  }

  function applyPreset(preset: CatalogAiPromptPreset) {
    setPrompt(preset.buildPrompt(productName))
    setActivePresetId(preset.id)
    setError('')
  }

  async function handleGenerate() {
    if (!prompt.trim()) {
      setError('请输入提示词或选择一个内置模板')
      return
    }
    setGenerating(true)
    setError('')

    try {
      const res = await fetch('/api/admin/catalogs/ai-edit-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          productName: productName.trim() || undefined,
          model,
          aspectRatio,
          count,
          referenceImages: selectedRefs.map((ref) => ({
            url: ref.url,
            privateQuotationKey: ref.privateQuotationKey,
          })),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.success || !json.data?.images?.length) {
        throw new Error(json.error || 'AI 生成图片失败，请重试')
      }

      const nextImages: string[] = json.data.images
      setGeneratedImages((prev) => [...nextImages, ...prev])
      setSelectedGeneratedIdx(0)
      toast.success(`已使用 ${json.data.model || model} 生成 ${nextImages.length} 张图片`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI 生成图片失败'
      setError(msg)
      toast.error(msg)
    } finally {
      setGenerating(false)
    }
  }

  async function handleUseSelected(replaceIndex: number | null) {
    const pickedUrl = generatedImages[selectedGeneratedIdx]
    if (!pickedUrl) return

    setApplying(true)
    try {
      const res = await fetch(pickedUrl)
      if (!res.ok) throw new Error('无法读取生成的图片数据')
      const blob = await res.blob()
      const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/webp' ? 'webp' : 'png'
      const file = new File([blob], `catalog-ai-${Date.now()}.${ext}`, {
        type: blob.type || 'image/png',
      })
      await onApplyImage(file, replaceIndex)
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '应用图片失败')
    } finally {
      setApplying(false)
    }
  }

  const busy = generating || applying
  const canAppendAsNew = itemImages.length < maxImages

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (busy) return
          onOpenChange(nextOpen)
        }}
      >
        <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
              <Wand2 className="h-4 w-4 text-purple-600" />
              <span>
                {targetIndex !== null
                  ? `AI 编辑图片（${targetIndex === 0 ? '主图' : `图片 ${targetIndex + 1}`}）`
                  : 'AI 生成产品图片'}
              </span>
              <Badge variant="secondary" className="font-mono text-[11px]">
                {model}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              自动引用当前商品图片作为参考上下文，支持一键套用商品白底图模板或自定义提示语重新生成。
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 space-y-4 overflow-y-auto py-2 pr-1">
            {/* Reference context images */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">
                  参考图上下文（已引用 {selectedRefs.length} / 4，点击图片可勾选/取消）
                </Label>
                {productName.trim() && (
                  <span className="max-w-[55%] truncate text-xs text-muted-foreground">
                    当前商品：{productName}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {allRefs.map((ref) => {
                  const active = selectedRefKeys.includes(ref.key)
                  return (
                    <div
                      key={ref.key}
                      className={cn(
                        'group relative h-20 w-20 cursor-pointer overflow-hidden rounded-md border-2 bg-white transition-all',
                        active
                          ? 'border-purple-600 ring-2 ring-purple-500/20'
                          : 'border-muted opacity-55 hover:opacity-90',
                      )}
                      onClick={() => !busy && toggleRefKey(ref.key)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={ref.url}
                        alt={ref.label}
                        className="h-full w-full object-contain p-1"
                      />
                      <button
                        type="button"
                        title="查看大图"
                        onClick={(e) => {
                          e.stopPropagation()
                          setZoomSrc(ref.url)
                        }}
                        className="absolute left-0.5 top-0.5 rounded bg-black/65 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <ZoomIn className="h-3 w-3" />
                      </button>
                      {ref.isCustom ? (
                        <button
                          type="button"
                          title="移除参考图"
                          onClick={(e) => {
                            e.stopPropagation()
                            setCustomRefs((prev) => prev.filter((c) => c.key !== ref.key))
                            setSelectedRefKeys((prev) => prev.filter((k) => k !== ref.key))
                          }}
                          className="absolute right-0.5 top-0.5 rounded bg-black/65 p-0.5 text-white hover:bg-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      ) : (
                        <div
                          className={cn(
                            'absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full border text-[10px]',
                            active
                              ? 'border-purple-600 bg-purple-600 text-white'
                              : 'border-gray-300 bg-white/90',
                          )}
                        >
                          {active && <Check className="h-2.5 w-2.5" />}
                        </div>
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-black/55 px-1 py-0.5 text-center text-[9px] text-white">
                        {ref.label}
                      </span>
                    </div>
                  )
                })}

                {selectedRefs.length < 4 && (
                  <label
                    className={cn(
                      'flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-[11px] text-muted-foreground hover:border-primary hover:bg-muted/50',
                      busy && 'pointer-events-none opacity-50',
                    )}
                  >
                    <Upload className="h-4 w-4" />
                    <span>加参考图</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      className="hidden"
                      disabled={busy}
                      onChange={(e) => {
                        void handleAddCustomReference(e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Model, ratio, and count */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs">AI 模型</Label>
                <Select value={model} onValueChange={setModel} disabled={busy}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATALOG_AI_MODELS.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">输出比例</Label>
                <Select value={aspectRatio} onValueChange={setAspectRatio} disabled={busy}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1:1">1:1（画册网格推荐）</SelectItem>
                    <SelectItem value="4:3">4:3（横向展示）</SelectItem>
                    <SelectItem value="3:4">3:4（竖向展示）</SelectItem>
                    <SelectItem value="auto">自动跟随原图</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">单次生成数量</Label>
                <Select
                  value={String(count)}
                  onValueChange={(v) => setCount(Number(v))}
                  disabled={busy}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 张（最快）</SelectItem>
                    <SelectItem value="2">2 张（方便对比挑选）</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Built-in presets */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">快捷内置模板（点击自动填充提示语）</Label>
              <div className="flex flex-wrap gap-2">
                {CATALOG_AI_PROMPT_PRESETS.map((preset) => {
                  const active = activePresetId === preset.id
                  return (
                    <Button
                      key={preset.id}
                      type="button"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      disabled={busy}
                      onClick={() => applyPreset(preset)}
                      className="h-7 gap-1.5 px-2.5 text-xs"
                    >
                      <span>{preset.label}</span>
                      {preset.badge && (
                        <span
                          className={cn(
                            'rounded px-1 py-0.5 text-[9px] leading-none',
                            active
                              ? 'bg-primary-foreground/20 text-primary-foreground'
                              : 'bg-purple-100 text-purple-700',
                          )}
                        >
                          {preset.badge}
                        </span>
                      )}
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Prompt input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">提示语（支持中英文自由编辑或追加要求）</Label>
                {prompt && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setPrompt('')
                      setActivePresetId(null)
                    }}
                    className="text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    清空提示语
                  </button>
                )}
              </div>
              <Textarea
                rows={4}
                value={prompt}
                disabled={busy}
                onChange={(e) => {
                  setPrompt(e.target.value)
                  setActivePresetId(null)
                }}
                placeholder="例如：将参考商品抠成纯白底高清棚拍图，去除背景杂物和中文文字，保留黄色安全帽原外观..."
                className="text-xs leading-relaxed"
              />
            </div>

            {/* Generate trigger */}
            <Button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={busy || !prompt.trim()}
              className="w-full gap-2 bg-purple-600 text-white hover:bg-purple-700"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在使用 {model} 生成图片（约 15–30 秒）...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {generatedImages.length > 0 ? '再次生成新候选图' : '开始 AI 生成'}
                </>
              )}
            </Button>

            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </div>
            )}

            {/* Generated preview & side-by-side comparison */}
            {generatedImages.length > 0 && (
              <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">
                    生成结果（点击选中要应用的图片，共 {generatedImages.length} 张）
                  </Label>
                  {primaryOriginalUrl && (
                    <button
                      type="button"
                      onClick={() => setZoomSrc(primaryOriginalUrl)}
                      className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                    >
                      查看原图对比
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {generatedImages.map((src, idx) => {
                    const selected = selectedGeneratedIdx === idx
                    return (
                      <div
                        key={`${idx}-${src.slice(0, 32)}`}
                        onClick={() => !applying && setSelectedGeneratedIdx(idx)}
                        className={cn(
                          'group relative aspect-square cursor-pointer overflow-hidden rounded-md border-2 bg-white transition-all',
                          selected
                            ? 'border-purple-600 ring-2 ring-purple-500/20'
                            : 'border-muted hover:border-muted-foreground/40',
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`AI 生成结果 ${idx + 1}`}
                          className="h-full w-full object-contain p-1.5"
                        />
                        <button
                          type="button"
                          title="放大查看"
                          onClick={(e) => {
                            e.stopPropagation()
                            setZoomSrc(src)
                          }}
                          className="absolute left-1.5 top-1.5 rounded-full bg-black/65 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <ZoomIn className="h-3.5 w-3.5" />
                        </button>
                        {selected && (
                          <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 text-white shadow">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                        <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                          候选 {idx + 1}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              取消
            </Button>
            {targetIndex !== null && canAppendAsNew && generatedImages.length > 0 && (
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() => void handleUseSelected(null)}
              >
                {applying ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                保留原图，另存为新图
              </Button>
            )}
            <Button
              type="button"
              disabled={busy || generatedImages.length === 0}
              onClick={() => void handleUseSelected(targetIndex)}
            >
              {applying ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              {targetIndex !== null ? '替换当前图片' : '添加到产品图片'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lightbox for inspecting reference or generated image */}
      <Dialog open={Boolean(zoomSrc)} onOpenChange={(v) => !v && setZoomSrc(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-base">高清大图预览</DialogTitle>
            <DialogDescription>检查商品细节、纯白底边缘与清晰度。</DialogDescription>
          </DialogHeader>
          {zoomSrc && (
            <div className="flex h-[65vh] items-center justify-center overflow-hidden rounded-md border bg-white p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={zoomSrc} alt="Preview" className="max-h-full max-w-full object-contain" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
