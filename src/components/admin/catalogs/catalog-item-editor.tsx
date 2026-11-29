'use client'

import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Star,
  Trash2,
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { CatalogItemInput, CatalogSpecRow } from '@/lib/catalog-pdf/types'
import { CatalogAiImageDialog } from './catalog-ai-image-dialog'

interface CatalogItemEditorProps {
  item: CatalogItemInput
  uploading: boolean
  onChange: (patch: Partial<CatalogItemInput>) => void
  onUploadImage: (file: File, replaceIndex?: number | null) => Promise<void>
}

export function CatalogItemEditor({
  item,
  uploading,
  onChange,
  onUploadImage,
}: CatalogItemEditorProps) {
  const [newCert, setNewCert] = useState('')
  const [bulkSpecOpen, setBulkSpecOpen] = useState(false)
  const [bulkSpecText, setBulkSpecText] = useState('')
  const [zoomIndex, setZoomIndex] = useState<number | null>(null)
  const [aiDialogOpen, setAiDialogOpen] = useState(false)
  const [aiTargetIndex, setAiTargetIndex] = useState<number | null>(null)

  function openAiEdit(index: number | null) {
    setAiTargetIndex(index)
    setAiDialogOpen(true)
  }

  function addCert() {
    const trimmed = newCert.trim()
    if (!trimmed) return
    if (item.certifications.length >= 10) {
      toast.error('最多添加 10 个认证标签')
      return
    }
    if (!item.certifications.includes(trimmed)) {
      onChange({ certifications: [...item.certifications, trimmed] })
    }
    setNewCert('')
  }

  function removeCert(index: number) {
    onChange({
      certifications: item.certifications.filter((_, i) => i !== index),
    })
  }

  function updateSpec(index: number, patch: Partial<CatalogSpecRow>) {
    onChange({
      specifications: item.specifications.map((row, i) =>
        i === index ? { ...row, ...patch } : row,
      ),
    })
  }

  function addSpecRow() {
    if (item.specifications.length >= 20) {
      toast.error('单个产品最多添加 20 条规格')
      return
    }
    onChange({
      specifications: [...item.specifications, { label: '', value: '' }],
    })
  }

  function removeSpecRow(index: number) {
    onChange({
      specifications: item.specifications.filter((_, i) => i !== index),
    })
  }

  function applyBulkSpecs() {
    const parsed = bulkSpecText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sep = line.includes('：') ? '：' : ':'
        const idx = line.indexOf(sep)
        return idx > 0
          ? { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() }
          : { label: 'Feature', value: line }
      })
      .filter((r) => r.label && r.value)
    if (!parsed.length) {
      toast.error('未解析到有效规格，请按「参数名: 参数值」每行一条输入')
      return
    }
    onChange({
      specifications: [...item.specifications, ...parsed].slice(0, 20),
    })
    setBulkSpecText('')
    setBulkSpecOpen(false)
    toast.success(`已追加 ${parsed.length} 条规格`)
  }

  function setAsPrimaryImage(index: number) {
    if (index === 0) return
    const next = [...item.images]
    const [picked] = next.splice(index, 1)
    next.unshift(picked)
    onChange({ images: next })
    toast.success('已设为主图')
  }

  const trimmedProductUrl = item.productUrl?.trim() || ''
  const previewDetailHref = /^https?:\/\//i.test(trimmedProductUrl)
    ? trimmedProductUrl
    : trimmedProductUrl.startsWith('/')
      ? trimmedProductUrl
      : /^www\./i.test(trimmedProductUrl)
        ? `https://${trimmedProductUrl}`
        : null

  return (
    <div className="space-y-4 border-t bg-muted/20 p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">英文名称</Label>
          <Input
            value={item.nameEn || ''}
            placeholder="Product English Name"
            onChange={(e) => onChange({ nameEn: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">中文名称</Label>
          <Input
            value={item.nameZh || ''}
            placeholder="产品中文名称（可选）"
            onChange={(e) => onChange({ nameZh: e.target.value })}
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="space-y-1">
          <Label className="text-xs">型号 Model</Label>
          <Input
            value={item.model || ''}
            placeholder="例如 LF-S301"
            onChange={(e) => onChange({ model: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">SKU</Label>
          <Input
            value={item.sku || ''}
            placeholder="例如 SKU-001"
            onChange={(e) => onChange({ sku: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">MOQ</Label>
          <Input
            value={item.moqText || ''}
            placeholder="例如 500 pairs"
            onChange={(e) => onChange({ moqText: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">参考价</Label>
          <Input
            value={item.priceText || ''}
            placeholder="例如 $14.50 / pair"
            onChange={(e) => onChange({ priceText: e.target.value })}
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">简短卖点描述</Label>
          <Textarea
            rows={2}
            value={item.summary || ''}
            placeholder="展示在画册卡片上的核心卖点或适用场景"
            onChange={(e) => onChange({ summary: e.target.value })}
          />
        </div>
        <div className="flex flex-col justify-between gap-2">
          <div className="space-y-1">
            <Label className="text-xs">
              商品详情页跳转链接（可选，配置后画册将显示跳转按钮，留空不显示）
            </Label>
            <div className="flex items-center gap-1.5">
              <Input
                value={item.productUrl || ''}
                placeholder="https://www.laifappe.com/products/... 或 /products/..."
                onChange={(e) => onChange({ productUrl: e.target.value })}
              />
              {trimmedProductUrl && (
                <>
                  {previewDetailHref && (
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-9 w-9 shrink-0"
                      title="测试打开详情页链接"
                      asChild
                    >
                      <a href={previewDetailHref} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 shrink-0"
                    title="清空链接（隐藏详情页按钮）"
                    onClick={() => onChange({ productUrl: null })}
                  >
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </>
              )}
            </div>
          </div>
          <label className="flex items-center justify-between rounded-md border bg-background px-3 py-2 text-xs">
            <span>在画册中单独显示此产品的参考价</span>
            <Switch
              checked={item.showPrice}
              onCheckedChange={(checked) => onChange({ showPrice: checked })}
            />
          </label>
        </div>
      </div>

      {/* Certifications tag editor */}
      <div className="space-y-2">
        <Label className="text-xs">认证与标准标签（例如 CE、EN388、EN ISO 20345）</Label>
        <div className="flex flex-wrap items-center gap-1.5">
          {item.certifications.map((cert, idx) => (
            <Badge key={`${cert}-${idx}`} variant="secondary" className="gap-1 pr-1">
              <span>{cert}</span>
              <button
                type="button"
                aria-label={`删除认证 ${cert}`}
                onClick={() => removeCert(idx)}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
        <div className="flex max-w-md gap-2">
          <Input
            className="h-8 text-xs"
            placeholder="输入认证名称后按回车或点击添加..."
            value={newCert}
            onChange={(e) => setNewCert(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addCert()
              }
            }}
          />
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={addCert}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            添加
          </Button>
        </div>
      </div>

      {/* Structured specs editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">核心规格参数（{item.specifications.length} / 20）</Label>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={() => setBulkSpecOpen((prev) => !prev)}
            >
              {bulkSpecOpen ? '收起批量粘贴' : '批量粘贴规格'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={addSpecRow}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              新增一行
            </Button>
          </div>
        </div>

        {bulkSpecOpen && (
          <div className="space-y-2 rounded-md border bg-background p-2.5">
            <Textarea
              rows={3}
              className="text-xs"
              placeholder={'每行一条，格式「参数名: 参数值」\nUpper: Full Grain Leather\nToe Cap: 200J Steel Toe'}
              value={bulkSpecText}
              onChange={(e) => setBulkSpecText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 text-xs"
                onClick={() => setBulkSpecOpen(false)}
              >
                取消
              </Button>
              <Button type="button" size="sm" className="h-7 text-xs" onClick={applyBulkSpecs}>
                解析并追加
              </Button>
            </div>
          </div>
        )}

        {item.specifications.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            暂无规格参数，点击「新增一行」或「批量粘贴规格」添加。
          </p>
        ) : (
          <div className="space-y-1.5">
            {item.specifications.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  className="h-8 w-40 shrink-0 text-xs"
                  placeholder="参数名（如 Material）"
                  value={row.label}
                  onChange={(e) => updateSpec(idx, { label: e.target.value })}
                />
                <Input
                  className="h-8 flex-1 text-xs"
                  placeholder="参数值（如 13G HPPE + Nitrile）"
                  value={row.value}
                  onChange={(e) => updateSpec(idx, { value: e.target.value })}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 shrink-0"
                  onClick={() => removeSpecRow(idx)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Images editor with primary image selector, AI edit, and zoom lightbox */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label className="text-xs">
            产品图片（最多 4 张，第 1 张为主图，点击紫色魔棒可 AI 改图/生白底图，上传自动压缩至 R2）
          </Label>
          {item.images.length < 4 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={uploading}
              onClick={() => openAiEdit(null)}
              className="h-7 gap-1.5 border-purple-200 px-2.5 text-xs text-purple-700 hover:bg-purple-50 hover:text-purple-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI 生成图片
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {item.images.map((img, imgIdx) => (
            <div
              key={`${img.url}-${imgIdx}`}
              className={`group relative h-24 w-24 overflow-hidden rounded border bg-white ${
                imgIdx === 0 ? 'ring-2 ring-primary' : ''
              }`}
            >
              <button
                type="button"
                title="点击放大查看"
                onClick={() => setZoomIndex(imgIdx)}
                className="flex h-full w-full items-center justify-center p-1"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt || ''} className="h-full w-full object-contain" />
              </button>
              <button
                type="button"
                title="放大查看"
                aria-label="放大查看图片"
                onClick={() => setZoomIndex(imgIdx)}
                className="absolute left-0.5 top-0.5 rounded bg-black/70 p-1 text-white transition-opacity hover:bg-black"
              >
                <ZoomIn className="h-3 w-3" />
              </button>
              <button
                type="button"
                title="AI 编辑 / 重新生成"
                aria-label="AI 编辑图片"
                disabled={uploading}
                onClick={() => openAiEdit(imgIdx)}
                className="absolute left-6 top-0.5 rounded bg-purple-600 p-1 text-white shadow-sm transition-colors hover:bg-purple-700 disabled:opacity-50"
              >
                <Wand2 className="h-3 w-3" />
              </button>
              {imgIdx === 0 ? (
                <span className="absolute bottom-0.5 left-0.5 rounded bg-primary px-1.5 py-0.5 text-[9px] font-semibold text-primary-foreground">
                  主图
                </span>
              ) : (
                <button
                  type="button"
                  title="设为主图"
                  aria-label="设为主图"
                  onClick={() => setAsPrimaryImage(imgIdx)}
                  className="absolute bottom-0.5 left-0.5 rounded bg-black/70 p-1 text-amber-300 hover:bg-black"
                >
                  <Star className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                title="移除图片"
                aria-label="移除图片"
                onClick={() => {
                  setZoomIndex(null)
                  onChange({
                    images: item.images.filter((_, i) => i !== imgIdx),
                  })
                }}
                className="absolute right-0.5 top-0.5 rounded bg-black/70 p-1 text-white hover:bg-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          {item.images.length < 4 && (
            <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded border border-dashed text-[11px] text-muted-foreground hover:bg-muted">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ImagePlus className="h-4 w-4" />
                  <span>上传图</span>
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  await onUploadImage(file, null)
                }}
              />
            </label>
          )}
        </div>
      </div>

      {/* Image Zoom Lightbox Dialog */}
      <Dialog open={zoomIndex !== null} onOpenChange={(open) => !open && setZoomIndex(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <span>{item.nameEn || item.nameZh || '产品图片预览'}</span>
              {zoomIndex !== null && (
                <Badge variant={zoomIndex === 0 ? 'default' : 'secondary'}>
                  {zoomIndex === 0 ? '主图' : `图片 ${zoomIndex + 1} / ${item.images.length}`}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              查看产品高清大图，可直接切换图片或设为画册主图。
            </DialogDescription>
          </DialogHeader>
          {zoomIndex !== null && item.images[zoomIndex] && (
            <div className="space-y-3">
              <div className="relative flex h-[60vh] items-center justify-center overflow-hidden rounded-md border bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.images[zoomIndex].url}
                  alt={item.images[zoomIndex].alt || ''}
                  className="max-h-full max-w-full object-contain"
                />
                {item.images.length > 1 && (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      aria-label="上一张"
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full shadow"
                      onClick={() =>
                        setZoomIndex((prev) =>
                          prev === null ? 0 : (prev - 1 + item.images.length) % item.images.length,
                        )
                      }
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      aria-label="下一张"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full shadow"
                      onClick={() =>
                        setZoomIndex((prev) =>
                          prev === null ? 0 : (prev + 1) % item.images.length,
                        )
                      }
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="truncate text-xs text-muted-foreground">
                  {item.images[zoomIndex].alt || item.images[zoomIndex].url}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-purple-200 text-purple-700 hover:bg-purple-50 hover:text-purple-800"
                    onClick={() => {
                      const target = zoomIndex
                      setZoomIndex(null)
                      openAiEdit(target)
                    }}
                  >
                    <Wand2 className="mr-1.5 h-3.5 w-3.5" />
                    AI 编辑此图
                  </Button>
                  {zoomIndex > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAsPrimaryImage(zoomIndex)
                        setZoomIndex(0)
                      }}
                    >
                      <Star className="mr-1.5 h-3.5 w-3.5 text-amber-500" />
                      设为主图
                    </Button>
                  )}
                  <Button type="button" size="sm" onClick={() => setZoomIndex(null)}>
                    关闭
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CatalogAiImageDialog
        open={aiDialogOpen}
        onOpenChange={(nextOpen) => {
          setAiDialogOpen(nextOpen)
          if (!nextOpen) setAiTargetIndex(null)
        }}
        productName={item.nameEn || item.nameZh || ''}
        itemImages={item.images}
        targetIndex={aiTargetIndex}
        onApplyImage={(file, replaceIndex) => onUploadImage(file, replaceIndex)}
      />
    </div>
  )
}
