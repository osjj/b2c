"use client"

import { useTranslations } from 'next-intl'
import * as Dialog from "@radix-ui/react-dialog"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import Image from "next/image"
import { useCallback, useState } from "react"
import { getFactoryTourImages } from "./data"
import styles from "./home-new.module.css"
import { useAnimatedDialog } from "./useAnimatedDialog"
import { pointerPressHandlers } from "./pointerPress"

export function FactoryTourDialog() {
  const t = useTranslations('Home')

  const [activeIndex, setActiveIndex] = useState(0)
  const images = getFactoryTourImages(t)
  const imageCount = images.length
  const activeImage = images[activeIndex]
  const { open: present, requestOpen, onTriggerClick, panelRef, overlayRef } = useAnimatedDialog("modal")

  const showPrevious = useCallback(() => {
    setActiveIndex((index) => (index === 0 ? imageCount - 1 : index - 1))
  }, [imageCount])

  const showNext = useCallback(() => {
    setActiveIndex((index) => (index + 1) % imageCount)
  }, [imageCount])

  return (
    <Dialog.Root open={present} onOpenChange={(open) => {
      if (open && !present) setActiveIndex(0)
      requestOpen(open)
    }}>
      <Dialog.Trigger asChild onClick={onTriggerClick}>
        <button {...pointerPressHandlers} className={`${styles.btn} ${styles.btnWhite}`} type="button">{t('tourTheFactory')}<span className={styles.arr} aria-hidden="true">
            &rarr;
          </span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay ref={overlayRef} className={styles.factoryTourOverlay} />
        <Dialog.Content
          ref={panelRef}
          className={styles.factoryTourDialog}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault()
              showPrevious()
            }

            if (event.key === "ArrowRight") {
              event.preventDefault()
              showNext()
            }
          }}
        >
          <Dialog.Title className={styles.srOnly}>{t('factoryTourGallery')}</Dialog.Title>
          <Dialog.Description className={styles.srOnly}>{t('browseLaifappeFactoryOfficeAndWarehousePhotos')}</Dialog.Description>
          <div className={styles.factoryTourImageFrame}>
            <Image
              key={activeImage.src}
              src={activeImage.src}
              alt={activeImage.alt}
              fill
              sizes="(max-width: 768px) 92vw, 1040px"
              className={styles.factoryTourImage}
              priority={activeIndex === 0}
            />
          </div>
          <button
            {...pointerPressHandlers}
            className={`${styles.factoryTourArrow} ${styles.factoryTourArrowLeft}`}
            type="button"
            onClick={showPrevious}
            aria-label={t('previousFactoryPhoto')}
          >
            <ChevronLeft size={26} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            {...pointerPressHandlers}
            className={`${styles.factoryTourArrow} ${styles.factoryTourArrowRight}`}
            type="button"
            onClick={showNext}
            aria-label={t('nextFactoryPhoto')}
          >
            <ChevronRight size={26} strokeWidth={2} aria-hidden="true" />
          </button>
          <Dialog.Close {...pointerPressHandlers} className={styles.factoryTourClose} aria-label={t('closeFactoryTour')}>
            <X size={22} strokeWidth={2} aria-hidden="true" />
          </Dialog.Close>
          <div className={styles.factoryTourFooter}>
            <div>
              <span>
                {String(activeIndex + 1).padStart(2, "0")} / {String(imageCount).padStart(2, "0")}
              </span>
              <strong>{activeImage.title}</strong>
            </div>
            <div className={styles.factoryTourDots} aria-label={t('factoryPhotoSelector')}>
              {images.map((image, index) => (
                <button
                  key={image.src}
                  className={index === activeIndex ? styles.factoryTourDotActive : undefined}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={t('showImage', { name: image.title })}
                  aria-current={index === activeIndex ? "true" : undefined}
                />
              ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
