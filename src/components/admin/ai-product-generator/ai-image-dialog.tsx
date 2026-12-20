'use client'

import { useState, useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import Image from 'next/image'
import { Upload, X, Loader2, ImageIcon, Check, RotateCcw, Settings, ZoomIn } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { ImagePreviewDialog } from '../image-preview-dialog'
import {
  IMAGE_PROMPT_PRESETS,
  GPT_IMAGE_MODELS,
  DEFAULT_IMAGE_MODEL,
  IMAGE_ANGLE_PRESETS,
  DEFAULT_ANGLE_COMBINATION,
  NANO_BANANA_MODELS,
} from '@/types/ai-generation'
import type { GenerateImageResponse, ThirdPartyImageConfig } from '@/types/ai-generation'

const THIRD_PARTY_OPTION = 'third-party'
const MAX_REFERENCE_IMAGES = 10
const THIRD_PARTY_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4', '21:9']
const RATIO_LABELS: Record<string, string> = {
  '1:1': '1:1 (Square)',
  '16:9': '16:9 (Landscape)',
  '9:16': '9:16 (Portrait)',
  '3:2': '3:2 (Landscape)',
  '2:3': '2:3 (Portrait)',
  '21:9': '21:9 (Ultra Wide)',
}

interface AIImageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  referenceImages: string[]
  productName: string
  onImagesGenerated: (images: string[]) => void
}

export function AIImageDialog(props: AIImageDialogProps) {
  // 保留第三方配置，每次打开时重置本次生成的模型、参考图和结果。
  const [thirdPartyConfig, setThirdPartyConfig] = useState<ThirdPartyImageConfig>({
    url: process.env.NEXT_PUBLIC_THIRD_PARTY_IMAGE_URL || 'https://grsai.dakka.com.cn/v1/draw/nano-banana',
    apiKey: process.env.NEXT_PUBLIC_THIRD_PARTY_IMAGE_API_KEY || '',
    model: process.env.NEXT_PUBLIC_THIRD_PARTY_IMAGE_MODEL || 'nano-banana-fast',
  })

  if (!props.open) return null
  return (
    <AIImageDialogSession
      {...props}
      thirdPartyConfig={thirdPartyConfig}
      setThirdPartyConfig={setThirdPartyConfig}
    />
  )
}

function AIImageDialogSession({
  open,
  onOpenChange,
  referenceImages,
  productName,
  onImagesGenerated,
  thirdPartyConfig,
  setThirdPartyConfig,
}: AIImageDialogProps & {
  thirdPartyConfig: ThirdPartyImageConfig
  setThirdPartyConfig: Dispatch<SetStateAction<ThirdPartyImageConfig>>
}) {
  // 参考图片（继承自主弹框或新上传）
  const [images, setImages] = useState(() => referenceImages.slice(0, MAX_REFERENCE_IMAGES))
  const [uploading, setUploading] = useState(false)

  // 模型选择
  const [model, setModel] = useState<string>(DEFAULT_IMAGE_MODEL)
  const [preferredRatio, setAspectRatio] = useState('1:1')
  const selectedGPT = GPT_IMAGE_MODELS.find((option) => option.id === model)
  const ratios: string[] = selectedGPT?.sizes.map(({ ratio }) => ratio) ?? THIRD_PARTY_RATIOS
  const aspectRatio = ratios.includes(preferredRatio) ? preferredRatio : '1:1'
  const [imageCount, setImageCount] = useState<number>(1)

  // 提示词
  const [prompt, setPrompt] = useState('')

  // 生成状态
  const [generating, setGenerating] = useState(false)
  const activeRequest = useRef<AbortController | null>(null)
  // 关闭弹框后停止排队的多角度/多张请求。
  useEffect(() => () => activeRequest.current?.abort(), [])
  const [generatedImages, setGeneratedImages] = useState<string[]>([])
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set())
  const [error, setError] = useState('')

  // 多角度模式
  const [multiAngleMode, setMultiAngleMode] = useState(false)
  const [angleSelections, setAngleSelections] = useState<string[]>(
    [...DEFAULT_ANGLE_COMBINATION]
  )
  const [generatingProgress, setGeneratingProgress] = useState<{
    current: number
    total: number
    currentAngle: string
  } | null>(null)

  const [settingsOpen, setSettingsOpen] = useState(false)

  // 图片预览状态
  const [previewImage, setPreviewImage] = useState<string | null>(null)

  const useThirdParty = model === THIRD_PARTY_OPTION
  const thirdPartyConfigured = Boolean(
    thirdPartyConfig.url.trim() && thirdPartyConfig.apiKey.trim() && thirdPartyConfig.model.trim()
  )
  const needsThirdPartyConfig = useThirdParty && !thirdPartyConfigured
  const thirdPartyName = NANO_BANANA_MODELS.find((m) => m.id === thirdPartyConfig.model)?.name
    ?? thirdPartyConfig.model

  // 将 URL 转换为 base64 (通过后端 API 代理避免 CORS 问题)
  const urlToBase64 = async (url: string): Promise<string> => {
    // 如果已经是 base64，直接返回
    if (url.startsWith('data:')) {
      return url
    }

    try {
      const response = await fetch('/api/image-to-base64', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: new URL(url, window.location.origin).href }),
      })

      const result = await response.json()
      if (result.success && result.base64) {
        return result.base64
      }
      console.error('Failed to convert image:', result.error)
      return ''
    } catch (error) {
      console.error('Failed to convert URL to base64:', error)
      return ''
    }
  }

  // 图片上传
  const handleImageUpload = useCallback(async (files: FileList) => {
    if (images.length >= MAX_REFERENCE_IMAGES) return

    setUploading(true)
    const newImages: string[] = []

    for (const file of Array.from(files)) {
      if (images.length + newImages.length >= MAX_REFERENCE_IMAGES) break

      const reader = new FileReader()
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(file)
      })
      newImages.push(base64)
    }

    setImages((prev) => [...prev, ...newImages])
    setUploading(false)
  }, [images.length])

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  // 应用预设提示词
  const applyPreset = (presetPrompt: string) => {
    let processedPrompt = presetPrompt

    // 检查并替换 [Product Name] 占位符
    if (presetPrompt.includes('[Product Name]')) {
      if (productName) {
        processedPrompt = processedPrompt.replace(/\[Product Name\]/g, productName)
      } else {
        // 如果没有产品名称，使用通用描述
        processedPrompt = processedPrompt.replace(/\[Product Name\]/g, 'the product')
      }
      setPrompt(processedPrompt)
    } else {
      // 对于没有占位符的预设，在前面添加产品名称
      const productContext = productName
        ? `Product: ${productName}. `
        : ''
      setPrompt(productContext + presetPrompt)
    }
  }

  // 更新角度选择
  const updateAngleSelection = (index: number, angleId: string) => {
    setAngleSelections((prev) => {
      const newSelections = [...prev]
      newSelections[index] = angleId
      return newSelections
    })
  }

  // 重置为默认角度
  const resetToDefaultAngles = () => {
    setAngleSelections([...DEFAULT_ANGLE_COMBINATION])
  }

  // 构建最终的图片生成 prompt
  // 顺序：productName + anglePrompt + userPrompt
  const buildFinalPrompt = (userPrompt: string, anglePrompt?: string) => {
    const parts: string[] = []

    // 1. 产品名称
    if (productName) {
      parts.push(`Product: ${productName}`)
    }

    // 2. 角度描述
    if (anglePrompt) {
      parts.push(anglePrompt)
    }

    // 3. 用户自定义 prompt（包含预设内容，如白底图的完整 prompt）
    if (userPrompt.trim()) {
      parts.push(userPrompt.trim())
    }

    return parts.join('. ')
  }

  const generateBatch = async (
    finalPrompt: string,
    references: string[],
    count: number,
    signal: AbortSignal
  ): Promise<string[]> => {
    const path = useThirdParty ? '/api/ai/generate-image-third-party' : '/api/ai/generate-image'
    const options = useThirdParty
      ? {
          url: thirdPartyConfig.url.trim(),
          apiKey: thirdPartyConfig.apiKey.trim(),
          model: thirdPartyConfig.model.trim(),
          aspectRatio: aspectRatio === '1:1' ? 'auto' : aspectRatio,
          imageSize: '1K',
        }
      : { model, count, aspectRatio }
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...options, prompt: finalPrompt, referenceImages: references }),
      signal,
    })

    const result: GenerateImageResponse = await response.json()

    if (!response.ok || !result.success || !result.images?.length) {
      throw new Error(result.error || 'Failed to generate images')
    }

    return result.images
  }

  // 生成图片
  const handleGenerate = async () => {
    if (needsThirdPartyConfig) {
      setSettingsOpen(true)
      return
    }

    if (!prompt.trim()) {
      setError('Please enter a prompt')
      return
    }

    const controller = new AbortController()
    activeRequest.current = controller
    setGenerating(true)
    setError('')
    const newImages: string[] = []

    try {
      const references = await Promise.all(images.map(urlToBase64))
      if (references.some((image) => !image)) {
        throw new Error('无法读取参考图，请重新上传或移除无法读取的图片。')
      }

      // GPT 普通模式可一次生成多张。第三方和多角度模式逐张请求。
      if (!multiAngleMode && !useThirdParty) {
        newImages.push(...await generateBatch(buildFinalPrompt(prompt), references, imageCount, controller.signal))
      } else {
        const total = multiAngleMode ? angleSelections.length : imageCount
        for (let i = 0; i < total; i++) {
          const angle = multiAngleMode
            ? IMAGE_ANGLE_PRESETS.find((preset) => preset.id === angleSelections[i])
            : undefined
          setGeneratingProgress({
            current: i + 1,
            total,
            currentAngle: angle?.nameZh ?? `图片 ${i + 1}`,
          })
          const finalPrompt = buildFinalPrompt(prompt, angle?.prompt)
          const [image] = await generateBatch(finalPrompt, references, 1, controller.signal)
          newImages.push(image)
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return
      setError(err instanceof Error ? err.message : 'Failed to generate images')
    } finally {
      activeRequest.current = null
      setGeneratingProgress(null)
      setGenerating(false)
    }

    // 中途失败时保留已完成的结果，避免用户重复生成。
    if (newImages.length) {
      setGeneratedImages((prev) => [...newImages, ...prev])
      setSelectedImages((prev) => {
        const shiftedPrev = Array.from(prev, (index) => index + newImages.length)
        return new Set([...newImages.keys(), ...shiftedPrev])
      })
    }
  }

  // 切换图片选择
  const toggleImageSelection = (index: number) => {
    setSelectedImages((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(index)) {
        newSet.delete(index)
      } else {
        newSet.add(index)
      }
      return newSet
    })
  }

  // 应用选中的图片
  const handleApply = () => {
    const selected = generatedImages.filter((_, i) => selectedImages.has(i))
    if (selected.length > 0) {
      onImagesGenerated(selected)
    }
  }

  // 重置弹框
  const handleClose = (isOpen: boolean) => {
    if (!isOpen && generatedImages.length > 0) {
      // 有生成内容时，二次确认
      const confirmed = window.confirm(
        'You have generated images that have not been used. Are you sure you want to close?'
      )
      if (!confirmed) return
    }

    onOpenChange(isOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex flex-row items-start justify-between flex-shrink-0">
          <div>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              AI Image Generator
              {useThirdParty && thirdPartyConfigured && (
                <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                  第三方
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              Generate product images using AI based on reference images and prompt
            </DialogDescription>
          </div>

          {/* 设置按钮 */}
          <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="第三方接口配置"
                disabled={generating}
                className={cn(
                  'h-8 w-8',
                  useThirdParty && thirdPartyConfigured && 'text-green-600'
                )}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>第三方接口配置</SheetTitle>
                <SheetDescription>
                  配置完成后，在 Image Model 中选择“第三方”即可使用。选择 GPT 模型时会保留此配置。
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>API URL</Label>
                  <Input
                    value={thirdPartyConfig.url}
                    onChange={(e) =>
                      setThirdPartyConfig((prev) => ({
                        ...prev,
                        url: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                  />
                </div>

                <div className="space-y-2">
                  <Label>API Key</Label>
                  <Input
                    type="password"
                    value={thirdPartyConfig.apiKey}
                    onChange={(e) =>
                      setThirdPartyConfig((prev) => ({
                        ...prev,
                        apiKey: e.target.value,
                      }))
                    }
                    placeholder="输入第三方接口的 API Key"
                  />
                </div>

                <div className="space-y-2">
                  <Label>模型</Label>
                  <Select
                    value={thirdPartyConfig.model}
                    onValueChange={(v) =>
                      setThirdPartyConfig((prev) => ({
                        ...prev,
                        model: v,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NANO_BANANA_MODELS.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-4 flex justify-between items-center border-t">
                  <span className="text-sm text-muted-foreground">
                    {!thirdPartyConfigured ? '配置未完成' : useThirdParty ? '已配置，当前使用第三方' : '已配置，当前使用 GPT'}
                  </span>
                  {thirdPartyConfig.apiKey && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setThirdPartyConfig((prev) => ({
                          ...prev,
                          apiKey: '',
                        }))
                      }
                    >
                      清除配置
                    </Button>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </DialogHeader>

        <div className="space-y-4 py-4 overflow-y-auto flex-1">
          {/* 参考图片 */}
          <div className="space-y-2">
            <Label>Reference Images (Max {MAX_REFERENCE_IMAGES})</Label>
            <div className="flex flex-wrap gap-2">
              {images.map((src, index) => (
                <div key={index} className="relative w-20 h-20 group">
                  <Image
                    src={src}
                    alt={`Reference ${index + 1}`}
                    fill
                    className="object-cover rounded-md cursor-pointer"
                    onClick={() => setPreviewImage(src)}
                  />
                  {/* 放大按钮 */}
                  <button
                    type="button"
                    onClick={() => setPreviewImage(src)}
                    className="absolute top-1 left-1 p-0.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    title="查看大图"
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                  {/* 删除按钮 */}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute -top-1 -right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {images.length < MAX_REFERENCE_IMAGES && (
                <label
                  className={cn(
                    'w-20 h-20 border-2 border-dashed rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors',
                    uploading && 'pointer-events-none opacity-50'
                  )}
                >
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                    disabled={uploading}
                  />
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  ) : (
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  )}
                </label>
              )}
            </div>
          </div>

          {/* 模型和比例选择 */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="col-span-2 space-y-2 sm:col-span-1">
              <Label htmlFor="image-model">Image Model</Label>
              <Select value={model} onValueChange={setModel} disabled={generating}>
                <SelectTrigger id="image-model" className="max-w-full">
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  {GPT_IMAGE_MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                  <SelectItem value={THIRD_PARTY_OPTION}>
                    {thirdPartyConfigured ? `第三方 · ${thirdPartyName}` : '第三方（需配置）'}
                  </SelectItem>
                </SelectContent>
              </Select>
              {needsThirdPartyConfig && (
                <Button type="button" variant="link" className="h-auto p-0" onClick={() => setSettingsOpen(true)}>
                  配置第三方接口
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="image-ratio">Aspect Ratio</Label>
              <Select value={aspectRatio} onValueChange={setAspectRatio} disabled={generating}>
                <SelectTrigger id="image-ratio">
                  <SelectValue placeholder="Select ratio" />
                </SelectTrigger>
                <SelectContent>
                  {ratios.map((ratio) => (
                    <SelectItem key={ratio} value={ratio}>{RATIO_LABELS[ratio] ?? ratio}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Image Count</Label>
              <Select
                value={String(imageCount)}
                onValueChange={(v) => setImageCount(Number(v))}
                disabled={multiAngleMode || generating}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Count" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1</SelectItem>
                  <SelectItem value="2">2</SelectItem>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="4">4</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 多角度模式 */}
          <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  id="multi-angle-mode"
                  disabled={generating}
                  checked={multiAngleMode}
                  onCheckedChange={setMultiAngleMode}
                />
                <Label htmlFor="multi-angle-mode" className="cursor-pointer">
                  多角度模式
                </Label>
                <span className="text-xs text-muted-foreground">
                  (自动生成4张不同角度的图片)
                </span>
              </div>
              {multiAngleMode && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetToDefaultAngles}
                  className="h-7 text-xs gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  重置默认
                </Button>
              )}
            </div>

            {multiAngleMode && (
              <div className="grid grid-cols-4 gap-3">
                {angleSelections.map((angleId, index) => (
                  <div key={index} className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      图片 {index + 1}
                    </Label>
                    <Select
                      value={angleId}
                      onValueChange={(v) => updateAngleSelection(index, v)}
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {IMAGE_ANGLE_PRESETS.map((angle) => (
                          <SelectItem key={angle.id} value={angle.id}>
                            {angle.nameZh}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 提示词 */}
          <div className="space-y-2">
            <Label>Prompt</Label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the image you want to generate..."
              rows={3}
            />
          </div>

          {/* 预设提示词 */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Quick Presets</Label>
            <div className="flex flex-wrap gap-2">
              {IMAGE_PROMPT_PRESETS.map((preset) => (
                <Button
                  key={preset.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyPreset(preset.prompt)}
                  className="text-xs"
                >
                  {preset.nameZh}
                </Button>
              ))}
            </div>
          </div>

          {/* 生成按钮 */}
          <Button
            type="button"
            onClick={handleGenerate}
            disabled={generating || uploading || needsThirdPartyConfig || !prompt.trim()}
            className="w-full gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {generatingProgress
                  ? `生成中 (${generatingProgress.current}/${generatingProgress.total}) - ${generatingProgress.currentAngle}...`
                  : 'Generating Images...'}
              </>
            ) : (
              <>
                <ImageIcon className="h-4 w-4" />
                {multiAngleMode ? '生成4张多角度图片' : 'Generate Images'}
              </>
            )}
          </Button>

          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md">
              {error}
            </div>
          )}

          {/* 生成结果 */}
          {generatedImages.length > 0 && (
            <div className="space-y-2">
              <Label>Generated Images (Click to select)</Label>
              <div className="grid grid-cols-4 gap-3">
                {generatedImages.map((src, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => toggleImageSelection(index)}
                    className={cn(
                      'relative aspect-square rounded-lg overflow-hidden border-2 transition-all group',
                      selectedImages.has(index)
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-transparent hover:border-muted-foreground/30'
                    )}
                  >
                    <Image
                      src={src}
                      alt={`Generated ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                    {/* 放大按钮 */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation()
                        setPreviewImage(src)
                      }}
                      className="absolute top-2 left-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-black/70"
                      title="查看大图"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </div>
                    {/* 选中标记 */}
                    {selectedImages.has(index) && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary-foreground" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedImages.size} image(s) selected
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0">
          <Button type="button" variant="outline" onClick={() => handleClose(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            disabled={selectedImages.size === 0}
          >
            Use Selected Images
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* 图片预览弹框 */}
      <ImagePreviewDialog
        open={!!previewImage}
        onOpenChange={(open) => !open && setPreviewImage(null)}
        src={previewImage || ''}
        alt="图片预览"
      />
    </Dialog>
  )
}
