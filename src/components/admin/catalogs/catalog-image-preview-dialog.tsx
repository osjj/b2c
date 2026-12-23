'use client'

import { useCallback, useLayoutEffect, useRef, useState, type WheelEvent } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, RotateCcw, Star, Wand2, X, ZoomIn, ZoomOut } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { CatalogImageRef } from '@/lib/catalog-pdf/types'
import { cn } from '@/lib/utils'

const MIN_SCALE = 0.25
const MAX_SCALE = 3
const ZOOM_STEP = 0.25

interface CatalogImagePreviewDialogProps {
  productName: string
  images: CatalogImageRef[]
  index: number | null
  editingDisabled: boolean
  onIndexChange: (index: number | null) => void
  onSetPrimary: (index: number) => void
  onEdit: (index: number) => void
}

export function CatalogImagePreviewDialog({
  productName,
  images,
  index,
  editingDisabled,
  onIndexChange,
  onSetPrimary,
  onEdit,
}: CatalogImagePreviewDialogProps) {
  const [scale, setScale] = useState(1)
  const wheelDelta = useRef(0)
  const previewImage = index === null ? null : images[index]
  const previewTitle = productName || '产品图片预览'
  const caption = previewImage?.alt || previewImage?.url

  function resetZoom() {
    wheelDelta.current = 0
    setScale(1)
  }

  function showPreview(nextIndex: number | null) {
    resetZoom()
    onIndexChange(nextIndex)
  }

  function zoomBy(delta: number) {
    wheelDelta.current = 0
    setScale((current) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, current + delta)))
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return
    // Combine small trackpad movements into one step. Line and page wheels already emit steps.
    if (event.deltaMode === 0) {
      if (wheelDelta.current * event.deltaY < 0) wheelDelta.current = 0
      wheelDelta.current += event.deltaY
      if (Math.abs(wheelDelta.current) < 48) return
    }
    zoomBy(event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP)
  }

  return (
    <Dialog open={!!previewImage} onOpenChange={(open) => !open && showPreview(null)}>
      <DialogContent
        showCloseButton={false}
        className="h-[min(92dvh,56rem)] w-[calc(100%-1.5rem)] max-w-6xl grid-cols-1 grid-rows-[auto_minmax(6rem,1fr)_auto] gap-3 overflow-y-auto overscroll-contain p-3 transition-none [-webkit-tap-highlight-color:transparent] sm:p-5 motion-reduce:animate-none"
      >
        <div className="flex min-w-0 flex-col gap-2 min-[32rem]:flex-row min-[32rem]:items-center">
          <DialogHeader className="min-w-0 gap-1 pr-8 text-left min-[32rem]:pr-0">
            <DialogTitle className="flex min-w-0 items-center gap-2 text-base leading-6">
              <span className="truncate" title={previewTitle}>
                {previewTitle}
              </span>
              {index !== null && (
                <Badge variant={index === 0 ? 'default' : 'secondary'}>
                  {index === 0 ? '主图' : `图片 ${index + 1} / ${images.length}`}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription className="sr-only sm:not-sr-only sm:text-sm">
              使用滚轮或按钮缩放，放大后可拖动查看细节。
            </DialogDescription>
          </DialogHeader>
          <div
            role="group"
            aria-label="图片缩放"
            className="flex shrink-0 items-center self-center rounded-lg border bg-background shadow-xs min-[32rem]:ml-auto"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 pointer-fine:size-9"
              aria-label="缩小图片"
              title="缩小"
              disabled={scale <= MIN_SCALE}
              onClick={() => zoomBy(-ZOOM_STEP)}
            >
              <ZoomOut />
            </Button>
            <span className="w-14 text-center text-sm font-medium tabular-nums" aria-live="polite">
              {Math.round(scale * 100)}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 pointer-fine:size-9"
              aria-label="放大图片"
              title="放大"
              disabled={scale >= MAX_SCALE}
              onClick={() => zoomBy(ZOOM_STEP)}
            >
              <ZoomIn />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 rounded-l-none border-l pointer-fine:size-9"
              aria-label="重置缩放"
              title="重置缩放"
              disabled={scale === 1}
              onClick={resetZoom}
            >
              <RotateCcw />
            </Button>
          </div>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-0.5 right-0.5 size-11 min-[32rem]:static"
              aria-label="关闭图片预览"
            >
              <X />
            </Button>
          </DialogClose>
        </div>
        {index !== null && previewImage && (
          <>
            <div
              className="relative min-h-0 min-w-0 overflow-hidden rounded-md border bg-white"
              onWheel={handleWheel}
            >
              <CatalogPreviewImage
                key={`${index}-${previewImage.url}`}
                src={previewImage.url}
                alt={previewImage.alt || previewTitle}
                scale={scale}
              />
              {images.length > 1 && (
                <>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    aria-label="上一张"
                    className="absolute left-2 top-1/2 size-11 -translate-y-1/2 rounded-full shadow pointer-fine:size-9"
                    onClick={() => showPreview((index - 1 + images.length) % images.length)}
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    aria-label="下一张"
                    className="absolute right-2 top-1/2 size-11 -translate-y-1/2 rounded-full shadow pointer-fine:size-9"
                    onClick={() => showPreview((index + 1) % images.length)}
                  >
                    <ChevronRight />
                  </Button>
                </>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-2 min-[32rem]:flex-row min-[32rem]:items-center min-[32rem]:gap-4">
              <span
                className="min-w-0 truncate text-xs text-muted-foreground min-[32rem]:flex-1"
                title={caption}
              >
                {caption}
              </span>
              <div className="flex flex-wrap items-center justify-end gap-2 max-[22rem]:gap-1 max-[22rem]:[&>button]:px-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={editingDisabled}
                  className="border-purple-200 text-purple-700 hover:bg-purple-50 hover:text-purple-800 pointer-coarse:h-11"
                  onClick={() => {
                    showPreview(null)
                    onEdit(index)
                  }}
                >
                  <Wand2 />
                  AI 编辑此图
                </Button>
                {index > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={editingDisabled}
                    className="pointer-coarse:h-11"
                    onClick={() => {
                      onSetPrimary(index)
                      showPreview(0)
                    }}
                  >
                    <Star className="text-amber-500" />
                    设为主图
                  </Button>
                )}
                <Button type="button" size="sm" className="min-w-11 pointer-coarse:h-11" onClick={() => showPreview(null)}>
                  关闭
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface CatalogPreviewImageProps {
  src: string
  alt: string
  scale: number
}

function CatalogPreviewImage({ src, alt, scale }: CatalogPreviewImageProps) {
  const imageRef = useRef<HTMLImageElement>(null)
  const offset = useRef({ x: 0, y: 0 })
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)

  const panBy = useCallback((dx: number, dy: number) => {
    const image = imageRef.current
    if (!image?.naturalWidth || !image.naturalHeight) return

    // Only the photo can pan. Exclude the empty space added by object-contain.
    const { clientWidth, clientHeight, naturalWidth, naturalHeight } = image
    const fit = Math.min(clientWidth / naturalWidth, clientHeight / naturalHeight)
    const maxX = Math.max(0, (naturalWidth * fit * scale - clientWidth) / 2)
    const maxY = Math.max(0, (naturalHeight * fit * scale - clientHeight) / 2)
    const x = Math.min(maxX, Math.max(-maxX, offset.current.x + dx))
    const y = Math.min(maxY, Math.max(-maxY, offset.current.y + dy))
    offset.current = { x, y }
    image.style.translate = `${x}px ${y}px`
  }, [scale])

  useLayoutEffect(() => {
    const image = imageRef.current
    if (!image) return
    const constrain = () => panBy(0, 0)
    constrain()
    const observer = new ResizeObserver(constrain)
    observer.observe(image)
    return () => observer.disconnect()
  }, [panBy])

  return (
    <Image
      ref={imageRef}
      src={src}
      alt={alt}
      fill
      unoptimized
      draggable={false}
      className={cn('object-contain select-none', scale > 1 && 'touch-none cursor-grab active:cursor-grabbing')}
      style={{ transform: `scale(${scale})` }}
      onPointerDown={(event) => {
        if (scale <= 1 || !event.isPrimary || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      }}
      onPointerMove={(event) => {
        const previous = drag.current
        if (previous?.id !== event.pointerId) return
        panBy(event.clientX - previous.x, event.clientY - previous.y)
        previous.x = event.clientX
        previous.y = event.clientY
      }}
      onLostPointerCapture={(event) => {
        if (drag.current?.id === event.pointerId) drag.current = null
      }}
    />
  )
}
