'use client'

import { useEffect, useState } from 'react'
import { ImagePlus, Loader2, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { compressCatalogImageForUpload } from '@/lib/catalog-pdf/image-compression-client'
import {
  catalogSourceUrlSchema,
  type CatalogImageRef,
  type CatalogItemInput,
  type CatalogSpecRow,
} from '@/lib/catalog-pdf/types'
import { CatalogSourceUrlField } from './catalog-source-url-field'

interface ProductSourcePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddItems: (items: CatalogItemInput[]) => void
}

function parseMultilineSpecs(text: string): CatalogSpecRow[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const sep = line.includes('：') ? '：' : ':'
      const idx = line.indexOf(sep)
      if (idx > 0) {
        return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() }
      }
      return { label: 'Feature', value: line }
    })
    .filter((row) => row.label && row.value)
    .slice(0, 20)
}

export function ProductSourcePickerDialog({
  open,
  onOpenChange,
  onAddItems,
}: ProductSourcePickerDialogProps) {
  const [tab, setTab] = useState<'store' | 'quotation' | 'manual'>('store')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [candidates, setCandidates] = useState<CatalogItemInput[]>([])
  const [selectedIndexes, setSelectedIndexes] = useState<Set<number>>(new Set())

  // Manual entry state
  const [nameEn, setNameEn] = useState('')
  const [nameZh, setNameZh] = useState('')
  const [model, setModel] = useState('')
  const [sku, setSku] = useState('')
  const [moqText, setMoqText] = useState('')
  const [priceText, setPriceText] = useState('')
  const [certsText, setCertsText] = useState('')
  const [summary, setSummary] = useState('')
  const [productUrl, setProductUrl] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [specsText, setSpecsText] = useState('')
  const [manualImages, setManualImages] = useState<CatalogImageRef[]>([])
  const [uploadingImage, setUploadingImage] = useState(false)

  async function fetchCandidates(sourceType: 'store' | 'quotation', q: string) {
    setLoading(true)
    try {
      const params = new URLSearchParams({ type: sourceType })
      if (q.trim()) params.set('q', q.trim())
      const res = await fetch(`/api/admin/catalogs/sources?${params.toString()}`)
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '加载失败')
      setCandidates(json.data || [])
      setSelectedIndexes(new Set())
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '搜索产品失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!open || tab === 'manual') return
    let cancelled = false
    const params = new URLSearchParams({ type: tab })
    if (query.trim()) params.set('q', query.trim())
    fetch(`/api/admin/catalogs/sources?${params.toString()}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return
        if (!ok || !json.success) {
          throw new Error(json.error || '加载失败')
        }
        setCandidates(json.data || [])
        setSelectedIndexes(new Set())
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : '搜索产品失败')
        }
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab])

  function toggleSelect(index: number) {
    setSelectedIndexes((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function handleConfirmImport() {
    const picked = Array.from(selectedIndexes)
      .sort((a, b) => a - b)
      .map((idx) => candidates[idx])
      .filter(Boolean)
    if (!picked.length) {
      toast.error('请至少选择一个产品')
      return
    }
    onAddItems(picked)
    onOpenChange(false)
  }

  async function handleManualImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (manualImages.length >= 4) {
      toast.error('单个产品最多上传 4 张图片')
      return
    }
    setUploadingImage(true)
    try {
      const compressed = await compressCatalogImageForUpload(file)
      const formData = new FormData()
      formData.append('file', compressed)
      const res = await fetch('/api/admin/catalogs/upload-image', {
        method: 'POST',
        body: formData,
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '上传失败')
      setManualImages((prev) => [
        ...prev,
        {
          url: json.data.url,
          objectKey: json.data.objectKey,
          sha256: json.data.sha256,
          alt: nameEn || nameZh || file.name,
        },
      ])
      toast.success('图片已压缩并上传到 R2')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '图片上传失败')
    } finally {
      setUploadingImage(false)
    }
  }

  function handleAddManual() {
    if (!nameEn.trim() && !nameZh.trim()) {
      toast.error('请至少填写英文名称或中文名称')
      return
    }
    const source = catalogSourceUrlSchema.safeParse(sourceUrl)
    if (!source.success) {
      toast.error(source.error.issues[0].message)
      return
    }
    const certifications = certsText
      .split(/[,，]/)
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 10)

    const item: CatalogItemInput = {
      sourceType: 'MANUAL',
      productId: null,
      quotationProductId: null,
      nameEn: nameEn.trim() || null,
      nameZh: nameZh.trim() || null,
      model: model.trim() || null,
      sku: sku.trim() || null,
      summary: summary.trim() || null,
      specifications: parseMultilineSpecs(specsText),
      certifications,
      moqText: moqText.trim() || null,
      priceText: priceText.trim() || null,
      showPrice: Boolean(priceText.trim()),
      isHidden: false,
      productUrl: productUrl.trim() || null,
      sourceUrl: source.data,
      images: manualImages,
      sortOrder: 0,
    }

    onAddItems([item])
    setNameEn('')
    setNameZh('')
    setModel('')
    setSku('')
    setMoqText('')
    setPriceText('')
    setCertsText('')
    setSummary('')
    setProductUrl('')
    setSourceUrl('')
    setSpecsText('')
    setManualImages([])
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>添加产品到当前章节</DialogTitle>
          <DialogDescription>
            支持从商城商品、报价产品库批量勾选导入，或直接手动录入新品（图片会自动压缩上传至 R2）。
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as 'store' | 'quotation' | 'manual')}
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="store">商城商品库</TabsTrigger>
            <TabsTrigger value="quotation">报价产品库</TabsTrigger>
            <TabsTrigger value="manual">手动录入</TabsTrigger>
          </TabsList>

          {tab !== 'manual' ? (
            <TabsContent value={tab} className="mt-4 space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder={
                    tab === 'store'
                      ? '搜索商城商品名称 / SKU / Slug...'
                      : '搜索报价产品中英文名 / 型号 / 内部编号...'
                  }
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void fetchCandidates(tab, query)
                  }}
                />
                <Button
                  variant="secondary"
                  disabled={loading}
                  onClick={() => void fetchCandidates(tab, query)}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>

              <div className="max-h-80 space-y-2 overflow-y-auto rounded-md border p-2">
                {loading ? (
                  <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    加载产品中...
                  </div>
                ) : candidates.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    没有找到匹配的产品
                  </div>
                ) : (
                  candidates.map((item, idx) => {
                    const checked = selectedIndexes.has(idx)
                    const thumb = item.images[0]?.url
                    return (
                      <label
                        key={`${item.productId || item.quotationProductId || idx}`}
                        className="flex cursor-pointer items-center gap-3 rounded-md border p-2.5 hover:bg-muted/50"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleSelect(idx)}
                        />
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border bg-white">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt=""
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] text-muted-foreground">无图</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">
                            {item.nameEn || item.nameZh}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {item.model && <Badge variant="outline">{item.model}</Badge>}
                            {item.moqText && <span>MOQ: {item.moqText}</span>}
                            {item.priceText && <span>{item.priceText}</span>}
                            <span>{item.specifications.length} 项规格</span>
                          </div>
                        </div>
                      </label>
                    )
                  })
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  取消
                </Button>
                <Button
                  disabled={selectedIndexes.size === 0}
                  onClick={handleConfirmImport}
                >
                  导入已选 ({selectedIndexes.size})
                </Button>
              </DialogFooter>
            </TabsContent>
          ) : (
            <TabsContent value="manual" className="mt-4 space-y-3">
              <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>英文产品名称 *</Label>
                    <Input
                      placeholder="Steel Toe Safety Boot S3"
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>中文产品名称（可选）</Label>
                    <Input
                      placeholder="S3 防砸防刺穿安全鞋"
                      value={nameZh}
                      onChange={(e) => setNameZh(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label>型号 Model</Label>
                    <Input
                      placeholder="LF-2026A"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>SKU</Label>
                    <Input
                      placeholder="SKU-001"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>MOQ</Label>
                    <Input
                      placeholder="500 pairs"
                      value={moqText}
                      onChange={(e) => setMoqText(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>参考价（可选）</Label>
                    <Input
                      placeholder="$14.50 / pair"
                      value={priceText}
                      onChange={(e) => setPriceText(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>认证/标准标签（英文逗号分隔）</Label>
                  <Input
                    placeholder="EN ISO 20345:2022, S3 SRC, CE"
                    value={certsText}
                    onChange={(e) => setCertsText(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label>简短卖点描述</Label>
                  <Input
                    placeholder="Heavy-duty leather upper with 200J steel toe cap and Kevlar midsole"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label>商品详情页跳转链接（可选，配置后画册将显示跳转按钮）</Label>
                  <Input
                    placeholder="https://www.laifappe.com/products/... 或 /products/..."
                    value={productUrl}
                    onChange={(e) => setProductUrl(e.target.value)}
                  />
                </div>

                <CatalogSourceUrlField value={sourceUrl} onChange={setSourceUrl} />

                <div className="space-y-1">
                  <Label>核心规格参数（每行一条，格式「参数名: 参数值」）</Label>
                  <Textarea
                    rows={4}
                    placeholder={'Upper: Full Grain Cow Leather\nToe Cap: 200J Steel Toe\nOutsole: Dual-Density PU/PU\nSize Range: EU 36 - 47'}
                    value={specsText}
                    onChange={(e) => setSpecsText(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>产品图片（最多 4 张，自动压缩并上传 R2）</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {manualImages.map((img, i) => (
                      <div
                        key={img.url + i}
                        className="relative h-16 w-16 overflow-hidden rounded border bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.url} alt="" className="h-full w-full object-contain" />
                        <button
                          type="button"
                          onClick={() =>
                            setManualImages((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="absolute right-0.5 top-0.5 rounded bg-black/70 p-0.5 text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {manualImages.length < 4 && (
                      <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded border border-dashed text-xs text-muted-foreground hover:bg-muted">
                        {uploadingImage ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ImagePlus className="h-4 w-4" />
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={uploadingImage}
                          onChange={handleManualImageUpload}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  取消
                </Button>
                <Button onClick={handleAddManual}>添加到章节</Button>
              </DialogFooter>
            </TabsContent>
          )}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
