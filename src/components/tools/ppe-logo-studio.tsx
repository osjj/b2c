'use client'

import * as Dialog from '@radix-ui/react-dialog'
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, Download, Maximize2, Move, RotateCcw, ShieldAlert, Upload, Wand2, X } from 'lucide-react'
import type { Locale } from '@/i18n/routing'
import { pushDataLayerEvent } from '@/lib/analytics-events'
import {
  BRANDING_METHODS,
  PPE_LOGO_ITEMS,
  QUICK_ROLE_PRESETS,
  getPpeLogoItem,
  getSpriteBackgroundPosition,
  type ArtworkTextColor,
  type BrandingMethodId,
  type PpeLogoItemId,
  type PpeViewSide,
} from '@/lib/ppe-logo-preview/presets'
import type { PpeLogoDesignConfig } from '@/lib/ppe-logo-preview/inquiry'
import { removeWhiteBackgroundFromUrl, renderSpecCardPng } from '@/lib/ppe-logo-preview/canvas-utils'
import { PpeLogoPicker } from './ppe-logo-picker'
import styles from './ppe-logo-studio.module.css'

interface LogoBoxState {
  x: number
  y: number
  width: number
  height: number
}

interface ProductDesign {
  colorId: string
  placementId: string
  methodId: BrandingMethodId
  box: LogoBoxState
}

interface DragState {
  mode: 'move' | 'nw' | 'ne' | 'sw' | 'se'
  startClientX: number
  startClientY: number
  startBox: LogoBoxState
  stageWidth: number
  stageHeight: number
}

export interface PpeLogoStudioProps {
  locale: Locale
  initialItemId?: PpeLogoItemId
  initialColorId?: string
  variant?: 'page' | 'modal'
  onRequestQuote: (config: PpeLogoDesignConfig) => void
}

const MAX_LOGO_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
const INK_COLORS: Array<{ value: ArtworkTextColor; label: Record<Locale, string> }> = [
  { value: '#111827', label: { en: 'Dark ink', fr: 'Encre foncée', es: 'Tinta oscura' } },
  { value: '#FFFFFF', label: { en: 'White ink', fr: 'Encre blanche', es: 'Tinta blanca' } },
  { value: '#1D4ED8', label: { en: 'Safety blue', fr: 'Bleu sécurité', es: 'Azul seguridad' } },
]

const COPY = {
  en: {
    studioTitle: 'PPE Logo Studio',
    customize: 'Customize your logo',
    changeItem: 'Change item',
    adjust: 'Use the arrow keys to move the logo and + or − to resize it.',
    exportFailed: 'The PNG could not be created. Check your artwork and try again.',
    typicalMoq: 'Typical MOQ',
    dragHint: 'Drag the logo to move. Drag any corner to resize.',
    frontView: 'Front',
    backView: 'Back',
    viewGroupAria: 'Product view',
    zoomPreview: 'Zoom preview',
    closeZoom: 'Close zoomed preview',
    resetPosition: 'Reset',
    ppeItem: 'PPE Item',
    color: 'Color',
    placement: 'Logo Placement',
    method: 'Branding Method',
    yourArtwork: 'Your Artwork',
    textPlaceholder: 'Company text (max 16)',
    uploadLogo: 'Choose logo',
    quickRoles: 'Quick presets:',
    inkColor: 'Text color',
    removeWhiteBg: 'Remove white bg',
    removeWhiteBgActive: 'White bg removed',
    cleaningBg: 'Cleaning…',
    localOnlyNote: 'PNG, JPG, WebP or SVG — processed locally in your browser, never uploaded.',
    fileTooLarge: 'Please choose an image under 5 MB.',
    unsupportedType: 'Please upload a PNG, JPG, WebP, or SVG logo.',
    estimatedQty: 'Estimated Quantity (optional)',
    qtyPlaceholder: 'e.g. 500 pcs',
    requestQuote: 'Request OEM Quote',
    downloadSpecCard: 'Download Approval Spec Sheet (PNG)',
    downloading: 'Preparing Spec Sheet…',
    disclaimer: 'Design concepts only. Confirm model availability, exact colors, and certified placement with our OEM team.',
    clearLogo: 'Remove uploaded logo',
    resizeHandle: 'Resize logo',
  },
  fr: {
    studioTitle: 'Studio Logo EPI',
    customize: 'Personnaliser le logo',
    changeItem: 'Changer d’EPI',
    adjust: 'Utilisez les flèches pour déplacer le logo et + ou − pour le redimensionner.',
    exportFailed: 'Impossible de créer le PNG. Vérifiez votre visuel et réessayez.',
    typicalMoq: 'MOQ indicatif',
    dragHint: 'Glissez le logo pour le déplacer. Tirez un coin pour redimensionner.',
    frontView: 'Avant',
    backView: 'Arrière',
    viewGroupAria: 'Vue du produit',
    zoomPreview: 'Agrandir',
    closeZoom: 'Fermer l’aperçu agrandi',
    resetPosition: 'Réinitialiser',
    ppeItem: 'Produit EPI',
    color: 'Couleur',
    placement: 'Emplacement du logo',
    method: 'Technique de marquage',
    yourArtwork: 'Votre visuel',
    textPlaceholder: 'Texte entreprise (16 max)',
    uploadLogo: 'Importer un logo',
    quickRoles: 'Exemples chantier :',
    inkColor: 'Couleur du texte',
    removeWhiteBg: 'Supprimer fond blanc',
    removeWhiteBgActive: 'Fond blanc retiré',
    cleaningBg: 'Traitement…',
    localOnlyNote: 'PNG, JPG, WebP ou SVG — traité en local dans votre navigateur, jamais envoyé sur serveur.',
    fileTooLarge: 'Veuillez choisir une image de moins de 5 Mo.',
    unsupportedType: 'Format accepté : PNG, JPG, WebP ou SVG.',
    estimatedQty: 'Quantité estimée (optionnel)',
    qtyPlaceholder: 'ex. 500 pièces',
    requestQuote: 'Demander un devis OEM',
    downloadSpecCard: 'Télécharger la fiche d’approbation (PNG)',
    downloading: 'Création de la fiche…',
    disclaimer: 'Aperçu conceptuel uniquement. Confirmez la disponibilité, les teintes et le placement certifié avec notre équipe OEM.',
    clearLogo: 'Retirer le logo importé',
    resizeHandle: 'Redimensionner le logo',
  },
  es: {
    studioTitle: 'Estudio de Logotipos EPP',
    customize: 'Personaliza tu logotipo',
    changeItem: 'Cambiar artículo',
    adjust: 'Usa las flechas para mover el logotipo y + o − para cambiar su tamaño.',
    exportFailed: 'No se pudo generar el PNG. Revisa tu arte e inténtalo de nuevo.',
    typicalMoq: 'MOQ habitual',
    dragHint: 'Arrastra el logotipo para moverlo. Arrastra cualquier esquina para redimensionar.',
    frontView: 'Frente',
    backView: 'Espalda',
    viewGroupAria: 'Vista del producto',
    zoomPreview: 'Ampliar vista previa',
    closeZoom: 'Cerrar vista ampliada',
    resetPosition: 'Restablecer',
    ppeItem: 'Artículo EPP',
    color: 'Color',
    placement: 'Ubicación del logotipo',
    method: 'Técnica de marcaje',
    yourArtwork: 'Tu logotipo o texto',
    textPlaceholder: 'Texto de empresa (máx. 16)',
    uploadLogo: 'Subir logotipo',
    quickRoles: 'Ejemplos rápidos:',
    inkColor: 'Color del texto',
    removeWhiteBg: 'Quitar fondo blanco',
    removeWhiteBgActive: 'Fondo blanco eliminado',
    cleaningBg: 'Procesando…',
    localOnlyNote: 'PNG, JPG, WebP o SVG — procesado localmente en tu navegador, nunca se sube al servidor.',
    fileTooLarge: 'Elige una imagen menor a 5 MB.',
    unsupportedType: 'Formatos admitidos: PNG, JPG, WebP o SVG.',
    estimatedQty: 'Cantidad estimada (opcional)',
    qtyPlaceholder: 'ej. 500 unidades',
    requestQuote: 'Solicitar cotización OEM',
    downloadSpecCard: 'Descargar ficha de aprobación (PNG)',
    downloading: 'Preparando ficha…',
    disclaimer: 'Vista previa conceptual únicamente. Confirma disponibilidad, colores exactos y ubicación certificada con nuestro equipo OEM.',
    clearLogo: 'Quitar logotipo cargado',
    resizeHandle: 'Redimensionar logotipo',
  },
} as const

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function PpeLogoStudio({
  locale,
  initialItemId,
  initialColorId,
  variant = 'page',
  onRequestQuote,
}: PpeLogoStudioProps) {
  const copy = COPY[locale]
  const rolePresets = QUICK_ROLE_PRESETS[locale]
  const idPrefix = useId()
  const page = variant === 'page'
  const editorRef = useRef<HTMLDivElement>(null)
  const artworkRevision = useRef(0)
  const [saved, setSaved] = useState<Partial<Record<PpeLogoItemId, ProductDesign>>>({})
  const [downloadError, setDownloadError] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const artworkBoxRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<DragState | null>(null)

  const defaultItem = getPpeLogoItem(initialItemId)
  const defaultColor = defaultItem.colors.find(c => c.id === initialColorId) ?? defaultItem.colors[0]

  const [itemId, setItemId] = useState<PpeLogoItemId>(defaultItem.id)
  const [colorId, setColorId] = useState<string>(defaultColor.id)
  const [placementId, setPlacementId] = useState<string>(defaultItem.placements[0].id)
  const [methodId, setMethodId] = useState<BrandingMethodId>(defaultItem.methods[0])
  const [box, setBox] = useState<LogoBoxState>(defaultItem.placements[0].defaultBox)
  const [isDragging, setIsDragging] = useState(false)
  const [isLogoSelected, setIsLogoSelected] = useState(true)
  const [zoomOpen, setZoomOpen] = useState(false)

  const [artworkText, setArtworkText] = useState(
    page && locale === 'fr' ? 'VOTRE LOGO' : page && locale === 'es' ? 'TU LOGO' : 'YOUR LOGO',
  )
  const [inkColor, setInkColor] = useState<ArtworkTextColor>(defaultColor.recommendedTextColor)
  const [inkTouched, setInkTouched] = useState(false)

  const [rawLogoUrl, setRawLogoUrl] = useState<string | null>(null)
  const [cleanedLogoUrl, setCleanedLogoUrl] = useState<string | null>(null)
  const [removeWhiteBg, setRemoveWhiteBg] = useState(false)
  const [isCleaningBg, setIsCleaningBg] = useState(false)
  const [logoFileName, setLogoFileName] = useState<string>('')
  const [uploadError, setUploadError] = useState<string>('')
  const [estimatedQuantity, setEstimatedQuantity] = useState<string>('')
  const [isExporting, setIsExporting] = useState(false)

  const activeItem = useMemo(() => getPpeLogoItem(itemId), [itemId])
  const activeColor = useMemo(
    () => activeItem.colors.find(c => c.id === colorId) ?? activeItem.colors[0],
    [activeItem, colorId],
  )
  const activePlacement = useMemo(
    () => activeItem.placements.find(p => p.id === placementId) ?? activeItem.placements[0],
    [activeItem, placementId],
  )
  const activeMethod = BRANDING_METHODS[methodId] ?? BRANDING_METHODS[activeItem.methods[0]]
  const hasBackView = Boolean(activeItem.backSpriteUrl)
  const viewSide: PpeViewSide = hasBackView && activePlacement.view === 'back' ? 'back' : 'front'
  const activeSpriteUrl = viewSide === 'back' && activeItem.backSpriteUrl ? activeItem.backSpriteUrl : activeItem.spriteUrl
  const activeLogoUrl = removeWhiteBg && cleanedLogoUrl ? cleanedLogoUrl : rawLogoUrl
  const isLightSurface = activeColor.recommendedTextColor === '#111827'

  useEffect(() => {
    return () => {
      if (rawLogoUrl) URL.revokeObjectURL(rawLogoUrl)
    }
  }, [rawLogoUrl])

  useEffect(() => {
    if (!isLogoSelected) return
    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (artworkBoxRef.current && target && artworkBoxRef.current.contains(target)) {
        return
      }
      setIsLogoSelected(false)
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [isLogoSelected])

  // Keep placement and color with each item, and reuse the artwork across the whole set.
  function handleSelectItem(nextId: PpeLogoItemId, requestedColor?: string) {
    if (page && nextId === itemId) {
      if (requestedColor) handleSelectColor(requestedColor)
      return
    }
    const item = getPpeLogoItem(nextId)
    const prior = page ? saved[nextId] : undefined
    if (page) setSaved(prev => ({ ...prev, [itemId]: { colorId, placementId, methodId, box } }))
    const color = item.colors.find(c => c.id === (requestedColor ?? prior?.colorId)) ?? item.colors[0]
    setItemId(item.id)
    setColorId(color.id)
    setPlacementId(prior?.placementId ?? item.placements[0].id)
    setMethodId(prior?.methodId ?? item.methods[0])
    setBox(prior?.box ?? item.placements[0].defaultBox)
    if (!inkTouched) setInkColor(color.recommendedTextColor)
  }

  function openEditor() {
    editorRef.current?.focus({ preventScroll: true })
    editorRef.current?.scrollIntoView({ block: 'start' })
  }

  const handleSelectColor = useCallback((nextColorId: string) => {
    setColorId(nextColorId)
    const nextColor = activeItem.colors.find(c => c.id === nextColorId)
    if (nextColor && !inkTouched) {
      setInkColor(nextColor.recommendedTextColor)
    }
  }, [activeItem, inkTouched])

  const handleSelectPlacement = useCallback((nextPlacementId: string) => {
    setPlacementId(nextPlacementId)
    const zone = activeItem.placements.find(p => p.id === nextPlacementId)
    if (zone) setBox(zone.defaultBox)
  }, [activeItem])

  const handleSwitchViewSide = useCallback((nextView: PpeViewSide) => {
    if (page && nextView === viewSide) return
    const matchingZone = activeItem.placements.find(p => p.view === nextView)
    if (matchingZone) {
      setPlacementId(matchingZone.id)
      setBox(matchingZone.defaultBox)
    }
  }, [activeItem, page, viewSide])

  const handleFileChange = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!ACCEPTED_TYPES.has(file.type)) {
      setUploadError(copy.unsupportedType)
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setUploadError(copy.fileTooLarge)
      return
    }
    setUploadError('')
    const nextUrl = URL.createObjectURL(file)
    const request = ++artworkRevision.current
    setIsCleaningBg(false)
    setRawLogoUrl(nextUrl)
    setCleanedLogoUrl(null)
    setLogoFileName(file.name)

    // Auto-remove solid white background for JPEG uploads; keep toggleable for all formats
    const isJpeg = file.type === 'image/jpeg'
    setRemoveWhiteBg(isJpeg)
    if (isJpeg) {
      setIsCleaningBg(true)
      try {
        const cleaned = await removeWhiteBackgroundFromUrl(nextUrl)
        if (request === artworkRevision.current) setCleanedLogoUrl(cleaned)
      } catch {
        if (request === artworkRevision.current) setRemoveWhiteBg(false)
      } finally {
        if (request === artworkRevision.current) setIsCleaningBg(false)
      }
    }

    pushDataLayerEvent({
      event: 'logo_preview_upload_local',
      ppe_item: itemId,
      surface: variant,
    })
  }, [copy.fileTooLarge, copy.unsupportedType, itemId, variant])

  const handleToggleRemoveWhiteBg = useCallback(async () => {
    if (!rawLogoUrl) return
    if (removeWhiteBg) {
      setRemoveWhiteBg(false)
      return
    }
    if (cleanedLogoUrl) {
      setRemoveWhiteBg(true)
      return
    }
    const request = ++artworkRevision.current
    setIsCleaningBg(true)
    try {
      const cleaned = await removeWhiteBackgroundFromUrl(rawLogoUrl)
      if (request !== artworkRevision.current) return
      setCleanedLogoUrl(cleaned)
      setRemoveWhiteBg(true)
    } catch {
      if (request === artworkRevision.current) setRemoveWhiteBg(false)
    } finally {
      if (request === artworkRevision.current) setIsCleaningBg(false)
    }
  }, [cleanedLogoUrl, rawLogoUrl, removeWhiteBg])

  const clearUploadedLogo = useCallback(() => {
    artworkRevision.current++
    setIsCleaningBg(false)
    setRawLogoUrl(null)
    setCleanedLogoUrl(null)
    setRemoveWhiteBg(false)
    setLogoFileName('')
    setUploadError('')
  }, [])

  const handleSelectRolePreset = useCallback((presetText: string) => {
    if (rawLogoUrl) clearUploadedLogo()
    setArtworkText(presetText)
  }, [clearUploadedLogo, rawLogoUrl])

  const startPointerInteraction = useCallback(
    (mode: DragState['mode']) => (event: ReactPointerEvent<HTMLElement>) => {
      event.preventDefault()
      event.stopPropagation()
      const rect = stageRef.current?.getBoundingClientRect()
      if (!rect || rect.width <= 0 || rect.height <= 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      setIsLogoSelected(true)
      dragRef.current = {
        mode,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startBox: box,
        stageWidth: rect.width,
        stageHeight: rect.height,
      }
      setIsDragging(true)
    },
    [box],
  )

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dxPct = ((event.clientX - drag.startClientX) / drag.stageWidth) * 100
    const dyPct = ((event.clientY - drag.startClientY) / drag.stageHeight) * 100
    const { minX, maxX, minY, maxY } = activePlacement.bounds

    if (drag.mode === 'move') {
      const halfW = drag.startBox.width / 2
      const halfH = drag.startBox.height / 2
      const nextX = clamp(drag.startBox.x + dxPct, minX + halfW, maxX - halfW)
      const nextY = clamp(drag.startBox.y + dyPct, minY + halfH, maxY - halfH)
      setBox({ ...drag.startBox, x: nextX, y: nextY })
      return
    }

    const dirX = drag.mode === 'ne' || drag.mode === 'se' ? 1 : -1
    const dirY = drag.mode === 'sw' || drag.mode === 'se' ? 1 : -1
    const maxWidth = Math.min(38, (maxX - minX) * 0.95)
    const maxHeight = Math.min(28, (maxY - minY) * 0.95)
    const nextWidth = clamp(drag.startBox.width + dirX * dxPct * 1.5, 7, maxWidth)
    const nextHeight = clamp(drag.startBox.height + dirY * dyPct * 1.5, 5, maxHeight)
    const halfW = nextWidth / 2
    const halfH = nextHeight / 2
    setBox({
      x: clamp(drag.startBox.x, minX + halfW, maxX - halfW),
      y: clamp(drag.startBox.y, minY + halfH, maxY - halfH),
      width: nextWidth,
      height: nextHeight,
    })
  }, [activePlacement.bounds])

  const endPointerInteraction = useCallback(() => {
    dragRef.current = null
    setIsDragging(false)
  }, [])

  function handleLogoKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '-', '+', '='].includes(key)) return
    event.preventDefault()
    setIsLogoSelected(true)
    const { minX, maxX, minY, maxY } = activePlacement.bounds
    const amount = event.shiftKey ? 2 : 0.5
    const scale = key === '-' ? 0.95 : key === '+' || key === '=' ? 1.05 : 1
    const width = clamp(box.width * scale, 7, Math.min(38, (maxX - minX) * 0.95))
    const height = clamp(box.height * scale, 5, Math.min(28, (maxY - minY) * 0.95))
    const x = box.x + (key === 'ArrowRight' ? amount : key === 'ArrowLeft' ? -amount : 0)
    const y = box.y + (key === 'ArrowDown' ? amount : key === 'ArrowUp' ? -amount : 0)
    setBox({
      width, height,
      x: clamp(x, minX + width / 2, maxX - width / 2),
      y: clamp(y, minY + height / 2, maxY - height / 2),
    })
  }

  const handleDownloadSpecCard = useCallback(async () => {
    setDownloadError(false)
    setIsExporting(true)
    try {
      const dataUrl = await renderSpecCardPng({
        locale,
        item: activeItem,
        color: activeColor,
        placement: activePlacement,
        method: activeMethod,
        viewSide,
        box,
        artworkImageUrl: activeLogoUrl,
        artworkText,
        artworkFileName: logoFileName,
        inkColor,
        whiteBgRemoved: Boolean(removeWhiteBg && cleanedLogoUrl),
        estimatedQuantity,
      })
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = `laifappe-${activeItem.id}-${activeColor.id}-${viewSide}-spec-sheet.png`
      link.click()
      pushDataLayerEvent({
        event: 'logo_preview_download_png',
        ppe_item: activeItem.id,
        view_side: viewSide,
        surface: variant,
      })
    } catch {
      setDownloadError(true)
    } finally {
      setIsExporting(false)
    }
  }, [
    activeColor,
    activeItem,
    activeLogoUrl,
    activeMethod,
    activePlacement,
    artworkText,
    box,
    cleanedLogoUrl,
    estimatedQuantity,
    inkColor,
    locale,
    logoFileName,
    removeWhiteBg,
    variant,
    viewSide,
  ])

  const handleQuoteClick = useCallback(() => {
    const config: PpeLogoDesignConfig = {
      itemId: activeItem.id,
      colorId: activeColor.id,
      placementId: activePlacement.id,
      methodId: activeMethod.id,
      artworkType: activeLogoUrl ? 'image' : 'text',
      artworkText: activeLogoUrl ? '' : artworkText.trim(),
      artworkFileName: activeLogoUrl ? logoFileName : undefined,
      estimatedQuantity: estimatedQuantity.trim() || undefined,
    }
    pushDataLayerEvent({
      event: 'logo_preview_quote_click',
      ppe_item: activeItem.id,
      branding_method: activeMethod.id,
      view_side: viewSide,
      surface: variant,
    })
    onRequestQuote(config)
  }, [
    activeColor.id,
    activeItem.id,
    activeLogoUrl,
    activeMethod.id,
    activePlacement.id,
    artworkText,
    estimatedQuantity,
    logoFileName,
    onRequestQuote,
    variant,
    viewSide,
  ])

  const textFontSize = useMemo(() => {
    const chars = Math.max(artworkText.trim().length, 4)
    const px = clamp((box.width * 2.2) / Math.pow(chars, 0.58), 8, 26)
    return `${px.toFixed(1)}px`
  }, [artworkText, box.width])

  const zoomTextFontSize = useMemo(() => {
    const chars = Math.max(artworkText.trim().length, 4)
    const px = clamp((box.width * 3.1) / Math.pow(chars, 0.58), 11, 38)
    return `${px.toFixed(1)}px`
  }, [artworkText, box.width])

  const artworkFinishClass = useMemo(() => {
    if (activeMethod.id === 'embroidery') {
      return activeLogoUrl ? styles.finishEmbroideryImg : styles.finishEmbroideryText
    }
    if (isLightSurface && (activeLogoUrl || inkColor !== '#FFFFFF')) {
      return styles.finishMultiply
    }
    if (activeMethod.id === 'pad-printing') {
      return styles.finishPadPrint
    }
    return styles.finishPrint
  }, [activeLogoUrl, activeMethod.id, inkColor, isLightSurface])

  const productStyle = {
    backgroundImage: `url(${activeSpriteUrl})`,
    backgroundPosition: getSpriteBackgroundPosition(activeColor),
  }
  const boxStyle = {
    left: `${box.x}%`, top: `${box.y}%`, width: `${box.width}%`, height: `${box.height}%`,
  }

  function artwork(zoom: boolean) {
    if (activeLogoUrl) {
      // The artwork stays in the browser as a local blob or a canvas data URL.
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={activeLogoUrl} alt={logoFileName || copy.yourArtwork} className={`${styles.artworkImg} ${artworkFinishClass}`} />
    }
    const label = artworkText.trim() || 'LOGO'
    const textShadow = activeMethod.id === 'embroidery'
      ? undefined
      : inkColor === '#FFFFFF' ? '0 1px 2px rgba(0,0,0,0.35)' : 'none'
    if (page) {
      // Use the same relative dimensions in the editor, the pinned mobile preview and zoom.
      const length = Array.from(label).length * 14
      const width = Math.max(42, length) + 3
      return (
        <svg className={`${styles.fittedText} ${artworkFinishClass}`} viewBox={`0 0 ${width} 28`}
          role="img" aria-label={label} fill={inkColor} style={{ textShadow }}>
          <text x={width / 2} y="21" fontSize="20" fontWeight="800" textAnchor="middle"
            textLength={length} lengthAdjust="spacingAndGlyphs">{label}</text>
        </svg>
      )
    }
    return (
      <span className={`${styles.artworkText} ${artworkFinishClass}`}
        style={{ color: inkColor, fontSize: zoom ? zoomTextFontSize : textFontSize, textShadow }}>
        {label}
      </span>
    )
  }

  const artworkFields = (
    <div className={styles.fieldGroup}>
      <label className={styles.fieldLabel} htmlFor={`${idPrefix}-artwork-text`}>
        {copy.yourArtwork}
      </label>
      <div className={styles.artworkRow}>
        <input
          id={`${idPrefix}-artwork-text`}
          type="text"
          maxLength={16}
          value={artworkText}
          onChange={event => {
            setArtworkText(event.target.value)
            if (rawLogoUrl) clearUploadedLogo()
          }}
          placeholder={copy.textPlaceholder}
          className={styles.textInput}
        />
        <button
          type="button"
          className={styles.uploadBtn}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={15} aria-hidden="true" />
          <span>{copy.uploadLogo}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          aria-label={copy.uploadLogo}
          onChange={handleFileChange}
        />
      </div>

      <div className={styles.rolePresetsRow} role="group" aria-label={copy.quickRoles}>
        <span className={styles.rolePresetsLabel}>{copy.quickRoles}</span>
        {rolePresets.map(role => {
          const active = !activeLogoUrl && artworkText.trim().toUpperCase() === role.toUpperCase()
          return (
            <button
              key={role}
              type="button"
              aria-pressed={active}
              className={[styles.roleChip, active ? styles.roleChipActive : ''].join(' ')}
              onClick={() => handleSelectRolePreset(role)}
            >
              {role}
            </button>
          )
        })}
      </div>

      <div className={styles.artworkMetaRow}>
        {rawLogoUrl ? (
          <div className={styles.uploadedControls}>
            <span className={styles.uploadedPill}>
              <span className={styles.uploadedName}>{logoFileName}</span>
              <button
                type="button"
                className={styles.clearLogoBtn}
                aria-label={copy.clearLogo}
                onClick={clearUploadedLogo}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
            <button
              type="button"
              aria-pressed={removeWhiteBg}
              disabled={isCleaningBg}
              className={[
                styles.removeBgBtn,
                removeWhiteBg ? styles.removeBgBtnActive : '',
              ].join(' ')}
              onClick={handleToggleRemoveWhiteBg}
            >
              <Wand2 size={13} aria-hidden="true" />
              <span>
                {isCleaningBg
                  ? copy.cleaningBg
                  : removeWhiteBg
                    ? copy.removeWhiteBgActive
                    : copy.removeWhiteBg}
              </span>
            </button>
          </div>
        ) : (
          <div className={styles.inkSwatches} role="group" aria-label={copy.inkColor}>
            <span>{copy.inkColor}:</span>
            {INK_COLORS.map(option => (
              <button
                key={option.value}
                type="button"
                aria-label={option.label[locale]}
                aria-pressed={inkColor === option.value}
                className={[
                  styles.inkDot,
                  inkColor === option.value ? styles.inkDotActive : '',
                ].join(' ')}
                style={{ backgroundColor: option.value }}
                onClick={() => {
                  setInkColor(option.value)
                  setInkTouched(true)
                }}
              />
            ))}
          </div>
        )}
      </div>
      {uploadError ? <p className={styles.errorText} role="alert">{uploadError}</p> : null}
      <p className={styles.methodSummary}>{copy.localOnlyNote}</p>
    </div>
  )

  return (
    <>
      {page && <PpeLogoPicker locale={locale} active={itemId} activeColorId={colorId} saved={saved}
        onSelect={handleSelectItem} onEdit={openEditor} />}
      <div ref={editorRef} id={page ? 'ppe-logo-editor' : undefined} tabIndex={page ? -1 : undefined}
        className={`${styles.studio} ${page ? styles.studioPage : styles.studioModal}`}>
        <div className={styles.stageColumn}>
          {page && <div className={styles.previewHeading}>
            <div aria-live="polite" aria-atomic="true">
              <h2>{activeItem.name[locale]}</h2>
              <span>{activeColor.label[locale]} · {activePlacement.label[locale]}</span>
            </div>
            <a href="#ppe-items"><ArrowUp size={15} aria-hidden="true" />{copy.changeItem}</a>
          </div>}
          <div className={styles.stageHeader}>
            <p className={styles.stageHint}>
              <Move size={14} aria-hidden="true" />
              <span>{copy.dragHint}</span>
              {page && <span id={`${idPrefix}-adjust`} className="sr-only">{copy.adjust}</span>}
            </p>
            <div className={styles.stageHeaderActions}>
              {hasBackView ? (
                <div className={styles.viewToggle} role="group" aria-label={copy.viewGroupAria}>
                  <button
                    type="button"
                    aria-pressed={viewSide === 'front'}
                    className={[
                      styles.viewToggleBtn,
                      viewSide === 'front' ? styles.viewToggleBtnActive : '',
                    ].join(' ')}
                    onClick={() => handleSwitchViewSide('front')}
                  >
                    {copy.frontView}
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewSide === 'back'}
                    className={[
                      styles.viewToggleBtn,
                      viewSide === 'back' ? styles.viewToggleBtnActive : '',
                    ].join(' ')}
                    onClick={() => handleSwitchViewSide('back')}
                  >
                    {copy.backView}
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                className={styles.resetBtn}
                onClick={() => setBox(activePlacement.defaultBox)}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>{copy.resetPosition}</span>
              </button>
              <button
                type="button"
                className={styles.zoomBtn}
                onClick={() => {
                  setIsLogoSelected(false)
                  setZoomOpen(true)
                }}
              >
                <Maximize2 size={13} aria-hidden="true" />
                <span>{copy.zoomPreview}</span>
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            className={styles.canvasWrap}
            role={page ? 'group' : 'img'}
            aria-label={`${activeItem.name[locale]} — ${activeColor.label[locale]} (${viewSide === 'back' ? copy.backView : copy.frontView})`}
            style={productStyle}
          >
            <div
              className={styles.safeGuide}
              aria-hidden="true"
              style={{
                left: `${activePlacement.bounds.minX}%`,
                top: `${activePlacement.bounds.minY}%`,
                width: `${activePlacement.bounds.maxX - activePlacement.bounds.minX}%`,
                height: `${activePlacement.bounds.maxY - activePlacement.bounds.minY}%`,
                opacity: isDragging ? 1 : 0,
              }}
            />

            <div
              ref={artworkBoxRef}
              className={[
                styles.artworkBox,
                isLogoSelected ? styles.artworkBoxSelected : '',
                isDragging ? styles.artworkBoxActive : '',
              ].join(' ')}
              role="group"
              aria-label={copy.yourArtwork}
              tabIndex={page ? 0 : undefined}
              onKeyDown={page ? handleLogoKey : undefined}
              aria-describedby={page ? `${idPrefix}-adjust` : undefined}
              style={boxStyle}
              onPointerDown={startPointerInteraction('move')}
              onPointerMove={handlePointerMove}
              onPointerUp={endPointerInteraction}
              onPointerCancel={endPointerInteraction}
            >
              {artwork(false)}

              {isLogoSelected
                ? (['nw', 'ne', 'sw', 'se'] as const).map(corner => (
                    <button
                      key={corner}
                      type="button"
                      aria-label={copy.resizeHandle}
                      tabIndex={page ? -1 : undefined}
                      className={[
                        styles.handle,
                        corner === 'nw' ? styles.handleNW : '',
                        corner === 'ne' ? styles.handleNE : '',
                        corner === 'sw' ? styles.handleSW : '',
                        corner === 'se' ? styles.handleSE : '',
                      ].join(' ')}
                      onPointerDown={startPointerInteraction(corner)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={endPointerInteraction}
                      onPointerCancel={endPointerInteraction}
                    />
                  ))
                : null}
            </div>
          </div>

          <div className={styles.stageFooter}>
            <div className={styles.complianceBox}>
              <ShieldAlert size={15} className={styles.complianceIcon} aria-hidden="true" />
              <span>{activeItem.complianceNote[locale]}</span>
            </div>
            <p className={styles.disclaimer}>{copy.disclaimer}</p>
          </div>
        </div>

        <div className={styles.controlsColumn}>
          <div className={page ? styles.editorBar : styles.modalBar}>
            <div className={styles.controlsHeading}>
              <h2>{page ? <><span>02</span>{copy.customize}</> : copy.studioTitle}</h2>
              <span className={styles.moqBadge}>
                {copy.typicalMoq}: {activeItem.typicalMoq[locale]}
              </span>
            </div>
            {page && (
              <button type="button" className={styles.miniPreview} style={productStyle}
                aria-label={`${copy.zoomPreview} · ${activeItem.name[locale]}`} onClick={() => setZoomOpen(true)}>
                <span className={styles.artworkBoxClean} style={boxStyle}>{artwork(false)}</span>
                <Maximize2 aria-hidden="true" size={16} />
              </button>
            )}
          </div>

          {page ? artworkFields : (
            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>{copy.ppeItem}</span>
              <div className={styles.itemGrid} role="group" aria-label={copy.ppeItem}>
                {PPE_LOGO_ITEMS.map(item => {
                  const selected = item.id === activeItem.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      className={[styles.pillButton, selected ? styles.pillButtonActive : ''].join(' ')}
                      onClick={() => handleSelectItem(item.id)}
                    >
                      {item.shortName[locale]}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className={styles.fieldGroup}>
            <div className={styles.fieldLabelRow}>
              <span className={styles.fieldLabel}>{copy.color}</span>
              <output className={styles.fieldValue}>{activeColor.label[locale]}</output>
            </div>
            <div className={styles.swatchRow} role="group" aria-label={copy.color}>
              {activeItem.colors.map(color => {
                const selected = color.id === activeColor.id
                const background = color.secondarySwatch
                  ? `linear-gradient(180deg, ${color.swatch} 55%, ${color.secondarySwatch} 55%)`
                  : color.swatch
                return (
                  <button
                    key={color.id}
                    type="button"
                    aria-label={color.label[locale]}
                    aria-pressed={selected}
                    title={color.label[locale]}
                    className={[styles.swatchBtn, selected ? styles.swatchBtnActive : ''].join(' ')}
                    style={{ background }}
                    onClick={() => handleSelectColor(color.id)}
                  />
                )
              })}
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <span className={styles.fieldLabel}>{copy.placement}</span>
            <div className={styles.pillRow} role="group" aria-label={copy.placement}>
              {activeItem.placements.map(zone => {
                const selected = zone.id === activePlacement.id
                return (
                  <button
                    key={zone.id}
                    type="button"
                    aria-pressed={selected}
                    className={[styles.pillButton, selected ? styles.pillButtonActive : ''].join(' ')}
                    onClick={() => handleSelectPlacement(zone.id)}
                  >
                    {zone.label[locale]}
                  </button>
                )
              })}
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <span className={styles.fieldLabel}>{copy.method}</span>
            <div className={styles.pillRow} role="group" aria-label={copy.method}>
              {activeItem.methods.map(id => {
                const method = BRANDING_METHODS[id]
                const selected = id === activeMethod.id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    className={[styles.pillButton, selected ? styles.pillButtonActive : ''].join(' ')}
                    onClick={() => setMethodId(id)}
                  >
                    {method.label[locale]}
                  </button>
                )
              })}
            </div>
            <p className={styles.methodSummary}>{activeMethod.summary[locale]}</p>
          </div>

          {!page && artworkFields}

          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor={`${idPrefix}-qty`}>
              {copy.estimatedQty}
            </label>
            <input
              id={`${idPrefix}-qty`}
              type="text"
              maxLength={32}
              value={estimatedQuantity}
              onChange={event => setEstimatedQuantity(event.target.value)}
              placeholder={copy.qtyPlaceholder}
              className={styles.textInput}
            />
          </div>

          <div className={styles.actionsRow}>
            {downloadError && <p role="alert" className={styles.errorText}>{copy.exportFailed}</p>}
            <button type="button" className={styles.primaryCta} onClick={handleQuoteClick}>
              <span>{copy.requestQuote}</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.secondaryCta}
              disabled={isExporting || isCleaningBg}
              onClick={handleDownloadSpecCard}
            >
              <Download size={15} aria-hidden="true" />
              <span>{isExporting ? copy.downloading : copy.downloadSpecCard}</span>
            </button>
          </div>
        </div>

        <Dialog.Root open={zoomOpen} onOpenChange={setZoomOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className={styles.lightboxOverlay} />
            <Dialog.Content className={styles.lightboxContent}>
              <div className={styles.lightboxTopBar}>
                <div>
                  <Dialog.Title className={styles.lightboxTitle}>
                    {activeItem.name[locale]} — {activeColor.label[locale]}
                  </Dialog.Title>
                  <Dialog.Description className={styles.lightboxMeta}>
                    {viewSide === 'back' ? copy.backView : copy.frontView} · {activePlacement.label[locale]} · {activeMethod.label[locale]}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className={styles.lightboxCloseBtn}
                    aria-label={copy.closeZoom}
                  >
                    <X size={17} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>

              <div className={styles.lightboxStageWrap}>
                <div
                  className={styles.lightboxCanvas}
                  role="img"
                  aria-label={`${activeItem.name[locale]} — ${activeColor.label[locale]}`}
                  style={productStyle}
                >
                  <div
                    className={styles.artworkBoxClean}
                    style={boxStyle}
                  >
                    {artwork(true)}
                  </div>
                </div>
              </div>

              <div className={styles.lightboxFooter}>
                <p className={styles.lightboxNote}>{copy.disclaimer}</p>
                <button
                  type="button"
                  className={styles.lightboxDownloadBtn}
                  disabled={isExporting || isCleaningBg}
                  onClick={handleDownloadSpecCard}
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{isExporting ? copy.downloading : copy.downloadSpecCard}</span>
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </>
  )
}
