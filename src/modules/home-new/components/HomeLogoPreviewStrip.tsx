'use client'

import dynamic from 'next/dynamic'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowUpRight, Plus, Stamp, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { pushDataLayerEvent } from '@/lib/analytics-events'
import {
  BRANDING_METHODS,
  PPE_LOGO_ITEMS,
  getPpeLogoItem,
  getSpriteBackgroundPosition,
  type PpeLogoItemId,
} from '@/lib/ppe-logo-preview/presets'
import {
  HOME_LOGO_INQUIRY_SOURCE,
  buildPpeLogoInquiryMessage,
  type PpeLogoDesignConfig,
} from '@/lib/ppe-logo-preview/inquiry'
import { QuoteRequestForm } from './QuoteRequestForm'
import styles from './home-logo-preview.module.css'

const LazyPpeLogoStudio = dynamic(
  () => import('@/components/tools/ppe-logo-studio').then(mod => mod.PpeLogoStudio),
  {
    ssr: false,
    loading: () => <div className={styles.loadingBox}>Loading studio…</div>,
  },
)

const COPY = {
  en: {
    kicker: 'Interactive OEM Branding Studio',
    title: 'Preview Your Company Logo on PPE',
    sub: 'Pick a product and color below to test your logo placement locally in your browser and send the exact spec to our OEM team.',
    methods: ['Pad Printing', 'Heat Transfer', 'Screen Print', 'Embroidery', 'Private Packaging'],
    tryNow: 'Launch Logo Studio',
    openFullTool: 'Full tool',
    tryCard: 'Try logo',
    moqPrefix: 'MOQ',
    customizeAria: 'Customize logo on',
    footnote: 'Minimum quantities are estimates. Confirm the model, marking method, permitted logo position, colors and packaging with our OEM team before approving the design.',
    modalTitle: 'PPE Logo Preview Studio',
    quoteTitle: 'Request OEM Quote for This Concept',
    quoteEyebrow: 'OEM / ODM INQUIRY',
    backToStudio: 'Back to studio',
    closeModal: 'Close studio',
  },
  fr: {
    kicker: 'Studio Interactif Marquage OEM',
    title: 'Prévisualisez votre logo d’entreprise sur vos EPI',
    sub: 'Choisissez un EPI et une couleur ci-dessous pour tester votre logo en local puis envoyer la configuration à notre équipe OEM.',
    methods: ['Tampographie', 'Transfert thermique', 'Sérigraphie', 'Broderie', 'Emballage OEM'],
    tryNow: 'Ouvrir le studio',
    openFullTool: 'Outil complet',
    tryCard: 'Tester logo',
    moqPrefix: 'MOQ',
    customizeAria: 'Tester un logo sur',
    footnote: 'Les quantités minimales sont indicatives. Avant de valider le visuel, confirmez le modèle, le procédé de marquage, l’emplacement autorisé du logo, les couleurs et l’emballage avec notre équipe OEM.',
    modalTitle: 'Studio Aperçu Logo EPI',
    quoteTitle: 'Demander un devis OEM pour cet aperçu',
    quoteEyebrow: 'DEMANDE OEM / ODM',
    backToStudio: 'Retour au studio',
    closeModal: 'Fermer le studio',
  },
  es: {
    kicker: 'Estudio Interactivo de Marcaje OEM',
    title: 'Previsualiza el logotipo de tu empresa en EPP',
    sub: 'Elige un artículo y color abajo para probar la ubicación de tu logotipo en tu navegador y enviar la especificación exacta a nuestro equipo OEM.',
    methods: ['Tampografía', 'Transferencia térmica', 'Serigrafía', 'Bordado', 'Empaque OEM'],
    tryNow: 'Abrir estudio de logotipos',
    openFullTool: 'Herramienta completa',
    tryCard: 'Probar logo',
    moqPrefix: 'MOQ',
    customizeAria: 'Personalizar logotipo en',
    footnote: 'Las cantidades mínimas son orientativas. Antes de aprobar el diseño, confirma el modelo, la técnica de marcaje, la ubicación permitida del logotipo, los colores y el empaque con nuestro equipo OEM.',
    modalTitle: 'Estudio de Vista Previa de Logotipos EPP',
    quoteTitle: 'Solicitar cotización OEM para este concepto',
    quoteEyebrow: 'CONSULTA OEM / ODM',
    backToStudio: 'Volver al estudio',
    closeModal: 'Cerrar estudio',
  },
} as const

export function HomeLogoPreviewStrip({ locale }: { locale: Locale }) {
  const copy = COPY[locale]
  const panelRef = useRef<HTMLDivElement>(null)
  const [spritesVisible, setSpritesVisible] = useState(false)

  const [selectedColors, setSelectedColors] = useState<Record<PpeLogoItemId, string>>(() => ({
    'safety-helmet': PPE_LOGO_ITEMS[0].colors[0].id,
    'hi-vis-vest': PPE_LOGO_ITEMS[1].colors[0].id,
    'hi-vis-jacket': PPE_LOGO_ITEMS[2].colors[0].id,
    'work-gloves': PPE_LOGO_ITEMS[3].colors[0].id,
  }))

  const [dialogOpen, setDialogOpen] = useState(false)
  const [activeItem, setActiveItem] = useState<PpeLogoItemId>('safety-helmet')
  const [activeColor, setActiveColor] = useState<string>(PPE_LOGO_ITEMS[0].colors[0].id)
  const [quoteConfig, setQuoteConfig] = useState<PpeLogoDesignConfig | null>(null)

  useEffect(() => {
    const node = panelRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setSpritesVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setSpritesVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '420px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const openStudio = useCallback((itemId: PpeLogoItemId, colorId: string) => {
    setActiveItem(itemId)
    setActiveColor(colorId)
    setQuoteConfig(null)
    setDialogOpen(true)
    pushDataLayerEvent({
      event: 'logo_preview_open',
      ppe_item: itemId,
      surface: 'home',
    })
  }, [])

  const handleRequestQuote = useCallback((config: PpeLogoDesignConfig) => {
    setQuoteConfig(config)
  }, [])

  const quoteSummary = quoteConfig
    ? (() => {
        const item = getPpeLogoItem(quoteConfig.itemId)
        const color = item.colors.find(c => c.id === quoteConfig.colorId) ?? item.colors[0]
        const method = BRANDING_METHODS[quoteConfig.methodId]
        return `${item.shortName[locale]} · ${color.label[locale]} · ${method.label[locale]}`
      })()
    : ''

  return (
    <div ref={panelRef} className={styles.panel} aria-labelledby="home-logo-preview-heading">
      <div className={styles.header}>
        <div className={styles.headerCopy}>
          <p className={styles.kicker}>{'\u2014'} {copy.kicker}</p>
          <h3 id="home-logo-preview-heading" className={styles.title}>{copy.title}</h3>
          <p className={styles.sub}>{copy.sub}</p>
          <ul className={styles.methodsBar} aria-label={copy.kicker}>
            {copy.methods.map(method => (
              <li key={method}>{method}</li>
            ))}
          </ul>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => openStudio('safety-helmet', selectedColors['safety-helmet'])}
          >
            <Stamp size={15} aria-hidden="true" />
            <span>{copy.tryNow}</span>
          </button>
          <Link href="/tools/ppe-logo-preview" className={styles.studioLink}>
            <span>{copy.openFullTool}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={styles.grid}>
        {PPE_LOGO_ITEMS.map(item => {
          const currentColorId = selectedColors[item.id] ?? item.colors[0].id
          const currentColor = item.colors.find(c => c.id === currentColorId) ?? item.colors[0]
          return (
            <article key={item.id} className={styles.card}>
              <button
                type="button"
                className={styles.previewButton}
                aria-label={`${copy.customizeAria} ${item.name[locale]} (${currentColor.label[locale]})`}
                onClick={() => openStudio(item.id, currentColor.id)}
              >
                <span className={styles.moqTag}>
                  {copy.moqPrefix} ≈ {item.typicalMoq[locale]}
                </span>
                <span
                  className={styles.spriteBox}
                  aria-hidden="true"
                  style={
                    spritesVisible
                      ? {
                          backgroundImage: `url(${item.spriteUrl})`,
                          backgroundPosition: getSpriteBackgroundPosition(currentColor),
                        }
                      : undefined
                  }
                />
                <span className={styles.tryPill} aria-hidden="true">
                  <span>{copy.tryCard}</span>
                  <Plus size={13} strokeWidth={2.5} />
                </span>
              </button>

              <div className={styles.cardBody}>
                <button
                  type="button"
                  className={styles.itemNameBtn}
                  onClick={() => openStudio(item.id, currentColor.id)}
                >
                  {item.name[locale]}
                </button>
                <p className={styles.itemSub}>{item.subtitle[locale]}</p>
                <div className={styles.cardFooter}>
                  <div className={styles.swatches} role="group" aria-label={item.name[locale]}>
                    {item.colors.map(color => {
                      const selected = color.id === currentColor.id
                      const background = color.secondarySwatch
                        ? `linear-gradient(180deg, ${color.swatch} 55%, ${color.secondarySwatch} 55%)`
                        : color.swatch
                      return (
                        <button
                          key={color.id}
                          type="button"
                          aria-label={`${item.name[locale]} — ${color.label[locale]}`}
                          aria-pressed={selected}
                          title={color.label[locale]}
                          className={[styles.swatch, selected ? styles.swatchActive : ''].join(' ')}
                          style={{ background }}
                          onClick={() =>
                            setSelectedColors(prev => ({ ...prev, [item.id]: color.id }))
                          }
                        />
                      )
                    })}
                  </div>
                  <span className={styles.colorName}>{currentColor.label[locale]}</span>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <p className={styles.footnote}>{copy.footnote}</p>

      <Dialog.Root
        open={dialogOpen}
        onOpenChange={open => {
          setDialogOpen(open)
          if (!open) setQuoteConfig(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content className={styles.dialogContent}>
            <Dialog.Title className="sr-only">
              {quoteConfig ? copy.quoteTitle : copy.modalTitle}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {copy.footnote}
            </Dialog.Description>
            <Dialog.Close asChild>
              <button type="button" className={styles.closeBtn} aria-label={copy.closeModal}>
                <X size={18} aria-hidden="true" />
              </button>
            </Dialog.Close>

            {quoteConfig ? (
              <div className={styles.quoteStep}>
                <div className={styles.quoteStepBar}>
                  <button
                    type="button"
                    className={styles.backBtn}
                    onClick={() => setQuoteConfig(null)}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    <span>{copy.backToStudio}</span>
                  </button>
                  <span className={styles.quoteSummaryPill}>{quoteSummary}</span>
                </div>
                <QuoteRequestForm
                  key={`${quoteConfig.itemId}-${quoteConfig.colorId}-${quoteConfig.placementId}-${quoteConfig.methodId}`}
                  compact
                  eyebrow={copy.quoteEyebrow}
                  title={copy.quoteTitle}
                  source={HOME_LOGO_INQUIRY_SOURCE}
                  initialMessage={buildPpeLogoInquiryMessage(quoteConfig, locale)}
                />
              </div>
            ) : (
              <LazyPpeLogoStudio
                key={`${activeItem}-${activeColor}`}
                locale={locale}
                initialItemId={activeItem}
                initialColorId={activeColor}
                variant="modal"
                onRequestQuote={handleRequestQuote}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
