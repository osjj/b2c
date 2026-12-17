'use client'

import Image from 'next/image'
import { useEffect, useId, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { SEAL_CANVAS_SIZE as previewSize, sealWatermarkLayout } from '@/lib/quotation/seal-watermark-layout'
import { SEAL_WATERMARK, type WorkbenchSettings } from '@/lib/quotation/workbench-config'

type Watermark = WorkbenchSettings['sealWatermark']
const sampleDate = '2026-12-16'

function WatermarkOverlay({ text, opacity }: Watermark) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    const { lineWidth, lineHeight, gap } = sealWatermarkLayout(previewSize, previewSize)
    context.clearRect(0, 0, previewSize, previewSize)
    context.save()
    context.translate(previewSize / 2, previewSize / 2)
    context.rotate(SEAL_WATERMARK.angle * Math.PI / 180)
    context.fillStyle = SEAL_WATERMARK.color
    context.globalAlpha = opacity / 100
    context.font = 'bold 100px Arial, "Microsoft YaHei", sans-serif'
    context.textAlign = 'center'
    for (const [index, line] of [text.trim(), SEAL_WATERMARK.sampleReference].entries()) {
      if (!line) continue
      const { width, actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = context.measureText(line)
      const scale = Math.min(lineWidth / width, lineHeight / (ascent + descent))
      context.save()
      context.translate(0, (index - 0.5) * (lineHeight + gap))
      context.scale(scale, scale)
      context.fillText(line, 0, (ascent - descent) / 2)
      context.restore()
    }
    context.restore()
  }, [text, opacity])

  return <canvas ref={canvas} width={previewSize} height={previewSize} role="img"
    aria-label={`水印示例 ${text.trim()} ${SEAL_WATERMARK.sampleReference}`} className="pointer-events-none absolute inset-0 size-full" />
}

interface SealWatermarkSettingsProps {
  sourceId: string
  value: Watermark
  error?: string
  onChange: (value: Watermark) => void
}

export function SealWatermarkSettings({ sourceId, value, error, onChange }: SealWatermarkSettingsProps) {
  const [imageStatus, setImageStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const id = useId()
  return (
    <div className="grid gap-4 rounded-xl border bg-slate-50 p-4 text-sm sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-8">
      <div className="min-w-0 space-y-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
          <input type="checkbox" checked={value.enabled} className="size-4 accent-teal-700"
            onChange={event => onChange({ ...value, enabled: event.target.checked })} />
          启用印章防盗用水印
        </label>
        {value.enabled ? <>
          <div className="space-y-2">
            <label htmlFor={id}>水印文字</label>
            <Input id={id} className="h-11 bg-white" value={value.text} maxLength={SEAL_WATERMARK.maxLength}
              aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
              onChange={event => onChange({ ...value, text: event.target.value })} />
            {error && <p id={`${id}-error`} role="alert" className="text-red-700">{error}</p>}
          </div>
          <div>
            <div className="flex justify-between">
              <label htmlFor={`${id}-opacity`}>水印不透明度</label>
              <span className="font-medium tabular-nums text-teal-800">{value.opacity}%</span>
            </div>
            <input id={`${id}-opacity`} type="range" className="h-11 w-full cursor-pointer accent-teal-700"
              min={SEAL_WATERMARK.minOpacity} max={SEAL_WATERMARK.maxOpacity} value={value.opacity}
              aria-valuetext={`${value.opacity}%`} onChange={event => onChange({ ...value, opacity: event.target.valueAsNumber })} />
          </div>
          <p className="text-xs leading-5 text-slate-600">生成正式文件时，水印文字、报价单号和修订号会一起印入章图。报价日期显示在印章下方。</p>
        </> : <p className="text-amber-800">水印已关闭，正式文件中的印章原图可被单独提取。</p>}
      </div>
      <figure className="flex flex-col items-center justify-center gap-2 rounded-lg border bg-white p-3 text-xs text-slate-600">
        <figcaption>印章预览 · 示例{value.enabled ? '编号与' : ''}日期</figcaption>
        {imageStatus === 'error' ? <p role="alert" className="text-red-700">印章图片加载失败，请检查后重试。</p> : <>
          <div className="relative grid aspect-square w-full max-w-48 place-items-center">
            {imageStatus === 'loading' && <span>正在加载印章…</span>}
            {!value.enabled && imageStatus === 'ready' && <span className="text-lg">{sampleDate}</span>}
            <Image unoptimized width={previewSize} height={previewSize} alt="印章预览原图"
              src={`/api/admin/quotation-images/${sourceId}?kind=source`}
              className="absolute inset-0 size-full object-contain" onLoad={() => setImageStatus('ready')} onError={() => setImageStatus('error')} />
            {value.enabled && imageStatus === 'ready' && <WatermarkOverlay {...value} />}
          </div>
          <span>Date: {sampleDate}</span>
        </>}
      </figure>
    </div>
  )
}
