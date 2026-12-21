'use client'

import { useLocale } from 'next-intl'
import { useMemo, useSyncExternalStore } from 'react'
import { Link } from '@/i18n/navigation'
import { normalizeAppLocale, type Locale } from '@/i18n/routing'
import {
  PPE_LOGO_INQUIRY_SOURCE,
  PPE_LOGO_INQUIRY_STORAGE_PREFIX,
  isPpeLogoInquiryDraftId,
  parsePpeLogoInquiry,
} from '@/lib/ppe-logo-preview/inquiry'
import { BRANDING_METHODS, getPpeLogoItem } from '@/lib/ppe-logo-preview/presets'
import { QuoteRequestForm } from '@/modules/home-new/components/QuoteRequestForm'

function subscribeToStorage(callback: () => void) {
  window.addEventListener('storage', callback)
  return () => window.removeEventListener('storage', callback)
}

function serverSnapshot(): undefined {
  return undefined
}

const COPY = {
  en: {
    loading: 'Loading your PPE logo concept…',
    readyAria: 'Your PPE logo preview concept',
    readyTitle: 'Your PPE logo concept is ready to quote',
    readyBody:
      'Your selected item, color, placement, and branding method are prefilled in the editable message below. Add quantities, sizes, or delivery destination before sending.',
    returnLink: 'Return to PPE Logo Preview Studio',
    missingTitle: 'Your saved logo preview draft could not be restored',
    missingBody:
      'The draft may have expired, been opened in another browser tab, or been cleared by browser storage settings. Drafts stay available for two hours in the tab where you created them.',
    missingAction:
      'Reopen the logo preview tool to rebuild it, or describe your custom PPE branding requirements directly in the form below.',
    reopenLink: 'Reopen PPE Logo Preview Studio',
  },
  fr: {
    loading: 'Chargement de votre aperçu logo EPI…',
    readyAria: 'Votre aperçu de marquage EPI',
    readyTitle: 'Votre aperçu logo EPI est prêt pour le devis',
    readyBody:
      'Le produit, la couleur, l’emplacement et la technique sélectionnés sont préremplis ci-dessous. Ajoutez vos quantités, tailles ou destination de livraison avant d’envoyer.',
    returnLink: 'Retourner au studio logo EPI',
    missingTitle: 'Impossible de restaurer votre aperçu enregistré',
    missingBody:
      'Le brouillon a peut-être expiré, été ouvert dans un autre onglet ou bloqué par les paramètres de stockage du navigateur (durée de conservation : 2 heures dans le même onglet).',
    missingAction:
      'Rouvrez l’outil d’aperçu pour recréer votre configuration ou décrivez directement votre besoin de marquage OEM ci-dessous.',
    reopenLink: 'Rouvrir le studio logo EPI',
  },
  es: {
    loading: 'Cargando tu vista previa de logotipo en EPP…',
    readyAria: 'Tu vista previa de marcaje de EPP',
    readyTitle: 'Tu vista previa de logotipo en EPP está lista para cotizar',
    readyBody:
      'El artículo, color, ubicación y técnica seleccionados ya están precargados abajo. Agrega cantidades, tallas o país de entrega antes de enviar.',
    returnLink: 'Volver al Estudio de Logotipos EPP',
    missingTitle: 'No se pudo restaurar tu borrador guardado',
    missingBody:
      'Es posible que el borrador haya caducado, se haya abierto en otra pestaña o haya sido borrado por la configuración del navegador (permanece disponible 2 horas en la misma pestaña).',
    missingAction:
      'Vuelve a abrir la herramienta de vista previa para recrear tu diseño o describe tus requisitos de marcaje OEM directamente abajo.',
    reopenLink: 'Reabrir el Estudio de Logotipos EPP',
  },
} as const

export function PpeLogoPreviewInquiry({ draftId }: { draftId: string }) {
  const locale: Locale = normalizeAppLocale(useLocale())
  const copy = COPY[locale]

  const readSnapshot = useMemo(() => () => {
    if (!isPpeLogoInquiryDraftId(draftId)) return null
    try {
      return window.sessionStorage.getItem(`${PPE_LOGO_INQUIRY_STORAGE_PREFIX}${draftId}`)
    } catch {
      return null
    }
  }, [draftId])

  const stored = useSyncExternalStore(subscribeToStorage, readSnapshot, serverSnapshot)
  const draft = useMemo(() => parsePpeLogoInquiry(stored ?? null, draftId), [stored, draftId])

  if (stored === undefined) {
    return <p role="status" className="rounded-xl border bg-background p-5 text-sm">{copy.loading}</p>
  }

  const summary = draft
    ? (() => {
        const item = getPpeLogoItem(draft.config.itemId)
        const color = item.colors.find(c => c.id === draft.config.colorId) ?? item.colors[0]
        const placement = item.placements.find(p => p.id === draft.config.placementId) ?? item.placements[0]
        const method = BRANDING_METHODS[draft.config.methodId]
        return `${item.name[locale]} · ${color.label[locale]} · ${placement.label[locale]} · ${method.label[locale]}`
      })()
    : null

  return (
    <div className="space-y-5">
      {draft ? (
        <aside aria-label={copy.readyAria} className="rounded-xl border bg-secondary/30 p-5 text-sm">
          <h2 className="font-semibold">{copy.readyTitle}</h2>
          {summary ? <p className="mt-1.5 font-medium text-foreground">{summary}</p> : null}
          <p className="mt-2 leading-relaxed text-muted-foreground">{copy.readyBody}</p>
          <Link href="/tools/ppe-logo-preview" className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
            {copy.returnLink}
          </Link>
        </aside>
      ) : (
        <aside role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
          <h2 className="font-semibold">{copy.missingTitle}</h2>
          <p className="mt-2 leading-relaxed">{copy.missingBody}</p>
          <p className="mt-2 leading-relaxed">{copy.missingAction}</p>
          <Link href="/tools/ppe-logo-preview" className="mt-2 inline-flex min-h-11 items-center font-semibold underline">
            {copy.reopenLink}
          </Link>
        </aside>
      )}
      {draft ? (
        <QuoteRequestForm key={draft.id} source={PPE_LOGO_INQUIRY_SOURCE} initialMessage={draft.message} />
      ) : (
        <QuoteRequestForm key={`missing-${draftId}`} source={PPE_LOGO_INQUIRY_SOURCE} />
      )}
    </div>
  )
}
