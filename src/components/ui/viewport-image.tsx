"use client"

import Image, { type ImageProps } from "next/image"
import { useEffect, useRef, useState } from "react"

type ViewportImageProps = ImageProps & {
  frameClassName?: string
  rootMargin?: string
}

export function ViewportImage({
  alt,
  frameClassName = "absolute inset-0",
  rootMargin = "300px 0px",
  ...props
}: ViewportImageProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (typeof IntersectionObserver === "undefined") {
      const frameId = requestAnimationFrame(() => setReady(true))
      return () => cancelAnimationFrame(frameId)
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      setReady(true)
      observer.disconnect()
    }, { rootMargin })

    observer.observe(frame)
    return () => observer.disconnect()
  }, [rootMargin])

  return (
    <div ref={frameRef} className={frameClassName} data-viewport-image>
      {ready && <Image {...props} alt={alt} />}
      <noscript><Image {...props} alt={alt} /></noscript>
    </div>
  )
}
