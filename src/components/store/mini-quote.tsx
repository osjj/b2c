'use client'
import { commerceErrorKey } from '@/lib/currency/commerce-errors'
import { useTranslations } from 'next-intl'

import { useRef, useState } from 'react'
import { Link } from '@/i18n/navigation'
import Image from 'next/image'
import { FileText, X, Send, Loader2, Check } from 'lucide-react'
import { useQuote } from '@/hooks/use-quote'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { createQuote } from '@/actions/quotes'
import { trackBusinessEvent } from '@/lib/analytics-events'
import { cn } from '@/lib/utils'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { formatStoredMoney, type CommerceSelection } from '@/lib/currency/commerce'
import type { QuoteItem } from '@/hooks/use-quote'
import styles from './mini-quote.module.css'

interface MiniQuoteProps {
  hideWhenEmpty?: boolean
  triggerClassName?: string
  triggerLabel?: string
  triggerLabelClassName?: string
}

type MiniQuoteFormData = {
  name: string
  email: string
  contact: string
  companyName: string
  remark: string
  expectedPrice: string
  fileUrl: string
  fileName: string
}

type QuoteEmailResponse = {
  success: boolean
  reason?: string
}

const QUOTE_LIST_EMAIL_MESSAGE_MAX_LENGTH = 6000
const QUOTE_LIST_EMAIL_MESSAGE_TRUNCATION_NOTE = '\n\n[Message truncated; quote is saved in admin.]'

function belowMinimum(item: QuoteItem): item is QuoteItem & { minimumQuantity: number } {
  return item.minimumQuantity !== undefined && item.quantity < item.minimumQuantity
}

function QuoteThumbnail({ src }: { src: string }) {
  const t = useTranslations('Commerce')

  const [failed, setFailed] = useState(false)

  return (
    <div className={styles.thumbnail} aria-hidden="true">
      {src && !failed ? (
        <Image src={src} alt="" fill sizes="72px" unoptimized onError={() => setFailed(true)} />
      ) : (
        <span>{t('noImage')}</span>
      )}
    </div>
  )
}

function normalizeFormData(formData: MiniQuoteFormData): MiniQuoteFormData {
  return {
    name: formData.name.trim(),
    email: formData.email.trim(),
    contact: formData.contact.trim(),
    companyName: formData.companyName.trim(),
    remark: formData.remark.trim(),
    expectedPrice: formData.expectedPrice.trim(),
    fileUrl: formData.fileUrl.trim(),
    fileName: formData.fileName.trim(),
  }
}

function isQuoteEmailResponse(value: unknown): value is QuoteEmailResponse {
  if (!value || typeof value !== 'object') {
    return false
  }

  const payload = value as Record<string, unknown>
  return typeof payload.success === 'boolean'
}

function getQuoteTrackingContext() {
  return {
    entryPage: window.location.href,
    referrer: document.referrer,
  }
}

function buildQuoteListEmailMessage({
  selection,
  expectedPrice,
  formData,
  items,
  quoteNumber,
  totalItems,
}: {
  selection: CommerceSelection
  expectedPrice?: number
  formData: MiniQuoteFormData
  items: QuoteItem[]
  quoteNumber: string
  totalItems: number
}) {
  const formatPrice = (amount: number) => formatStoredMoney(amount, selection.locale, selection.currency)
  const itemLines = items.map((item, index) =>
    [
      `${index + 1}. ${item.name}`,
      `   SKU: ${item.sku || '-'}`,
      `   Quantity: ${item.quantity}${item.isPair ? (item.quantity === 1 ? ' pair' : ' pairs') : ''}`,
      `   Unit Price: ${formatPrice(item.price)}`,
      item.tierLabel ? `   Tier: ${item.tierLabel}` : null,
    ]
      .filter(Boolean)
      .join('\n')
  )

  const message = [
    'Quote List Request',
    '',
    `Quote Number: ${quoteNumber || '-'}`,
    `Total Quantity: ${totalItems}`,
    `Company Name: ${formData.companyName || '-'}`,
    `Contact: ${formData.contact || '-'}`,
    `Expected Total Price: ${expectedPrice === undefined ? '-' : formatPrice(expectedPrice)}`,
    formData.fileUrl ? `Uploaded File: ${formData.fileName || 'File'} (${formData.fileUrl})` : null,
    '',
    'Items:',
    ...itemLines,
    '',
    'Remark:',
    formData.remark || '-',
  ]
    .filter((line): line is string => line !== null)
    .join('\n')

  if (message.length <= QUOTE_LIST_EMAIL_MESSAGE_MAX_LENGTH) {
    return message
  }

  return `${message.slice(
    0,
    QUOTE_LIST_EMAIL_MESSAGE_MAX_LENGTH - QUOTE_LIST_EMAIL_MESSAGE_TRUNCATION_NOTE.length
  )}${QUOTE_LIST_EMAIL_MESSAGE_TRUNCATION_NOTE}`
}

async function sendQuoteListEmail({
  selection,
  expectedPrice,
  formData,
  items,
  quoteNumber,
  submissionId,
  trackingContext,
  totalItems,
}: {
  selection: CommerceSelection
  expectedPrice?: number
  formData: MiniQuoteFormData
  items: QuoteItem[]
  quoteNumber: string
  submissionId: string
  trackingContext: ReturnType<typeof getQuoteTrackingContext>
  totalItems: number
}): Promise<QuoteEmailResponse> {
  const response = await fetch('/api/quote-email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...selection, quoteNumber, companyName: formData.companyName,
      email: formData.email,
      ...trackingContext,
      submissionId,
      message: buildQuoteListEmailMessage({
        selection, expectedPrice,
        formData,
        items,
        quoteNumber,
        totalItems,
      }),
      name: formData.name,
      phone: formData.contact,
      source: 'Quote List',
    }),
  })
  const payload: unknown = await response.json().catch(() => null)

  if (!isQuoteEmailResponse(payload)) {
    return {
      success: false,
      reason: 'We could not read the email server response.',
    }
  }

  if (!response.ok || !payload.success) {
    return {
      success: false,
      reason: payload.reason || 'We could not send the quote email.',
    }
  }

  return payload
}

export function MiniQuote({
  hideWhenEmpty = false,
  triggerClassName,
  triggerLabel,
  triggerLabelClassName,
}: MiniQuoteProps = {}) {
  const t = useTranslations('Commerce')

  const { locale, currency } = useCurrency()
  const pending = useRef<{ fingerprint: string; id: string } | null>(null)
  const { items, isHydrated, isOpen, openQuote, closeQuote, removeItem, updateQuantity, totalItems, clearQuote } = useQuote()
  const [formRequested, setShowForm] = useState(false)
  const needsCorrection = items.some(belowMinimum)
  const showForm = formRequested && !needsCorrection && isHydrated
  const displayQuantity = (item: QuoteItem, count = item.quantity) =>
    item.isPair ? t('quotePairQuantity', { count }) : String(count)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submitting = useRef(false)
  const savedQuote = useRef<{
    fingerprint: string
    pricedItems: QuoteItem[]
    quoteNumber: string
    submissionId: string
    trackingContext: ReturnType<typeof getQuoteTrackingContext>
  } | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [quoteNumber, setQuoteNumber] = useState('')
  const [errors, setErrors] = useState<Partial<Record<string, string[]>>>({})
  const [formData, setFormData] = useState<MiniQuoteFormData>({
    name: '',
    email: '',
    contact: '',
    companyName: '',
    remark: '',
    expectedPrice: '',
    fileUrl: '',
    fileName: '',
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name] || errors.form) {
      setErrors((prev) => ({ ...prev, [name]: undefined, form: undefined }))
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const uploadFormData = new FormData()
      uploadFormData.append('file', file)

      const res = await fetch('/api/quotes/upload', {
        method: 'POST',
        body: uploadFormData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || t('uploadFailed'))
      }

      const data = await res.json()
      setFormData((prev) => ({
        ...prev,
        fileUrl: data.url,
        fileName: data.fileName,
      }))
    } catch {
      setErrors((prev) => ({
        ...prev,
        form: [t('uploadFailed')],
      }))
    } finally {
      setIsUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isHydrated || !items.length || needsCorrection || submitting.current) return

    submitting.current = true
    setIsSubmitting(true)
    setErrors({})

    try {
      const normalizedFormData = normalizeFormData(formData)
      const expectedPrice = normalizedFormData.expectedPrice
        ? Number.parseFloat(normalizedFormData.expectedPrice)
        : undefined

      if (expectedPrice !== undefined && !Number.isFinite(expectedPrice)) {
        setErrors({ expectedPrice: [t('invalidExpectedPrice')] })
        return
      }

      const quote = {
        ...normalizedFormData, locale, currency,
        expectedPrice,
        items: items.map((item) => ({
          productId: item.productId, variantId: item.variantId,
          name: item.name,
          sku: item.sku,
          price: item.price,
          image: item.image,
          quantity: item.quantity,
        })),
      }

      const fingerprint = JSON.stringify({ quote, items })
      if (savedQuote.current?.fingerprint !== fingerprint) {
        if (pending.current?.fingerprint !== fingerprint) pending.current = { fingerprint, id: crypto.randomUUID() }
        const submissionId = pending.current.id
        const trackingContext = getQuoteTrackingContext()
        const result = await createQuote({ ...quote, submissionId })
        if (!result.success || !result.quoteNumber) {
          setErrors(result.errors ? Object.fromEntries(Object.entries(result.errors).map(([key, messages]) => [key, messages.map(message => t(commerceErrorKey(message))) ])) : { form: [t(commerceErrorKey(result.error))] })
          return
        }

        savedQuote.current = { fingerprint, pricedItems: result.receipt?.items ?? items, quoteNumber: result.quoteNumber, submissionId, trackingContext }
        trackBusinessEvent({
          event: 'quote_submit',
          form_id: 'quote_list',
          has_file: Boolean(normalizedFormData.fileUrl),
          item_count: totalItems,
          quote_type: 'quote_list',
        })
      }

      const receipt = savedQuote.current
      const emailResult = await sendQuoteListEmail({
        selection: { locale, currency }, expectedPrice,
        formData: normalizedFormData,
        items: receipt.pricedItems,
        quoteNumber: receipt.quoteNumber,
        submissionId: receipt.submissionId,
        trackingContext: receipt.trackingContext,
        totalItems,
      })
      if (!emailResult.success) {
        setErrors({ form: [t('savedEmailFailed', { number: receipt.quoteNumber })] })
        return
      }

      savedQuote.current = null
      pending.current = null
      setSubmitSuccess(true)
      setQuoteNumber(receipt.quoteNumber)
      clearQuote()
      setFormData({
        name: '',
        email: '',
        contact: '',
        companyName: '',
        remark: '',
        expectedPrice: '',
        fileUrl: '',
        fileName: '',
      })
    } catch {
      setErrors({
        form: [t('failedToSubmitQuoteRequest')],
      })
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  const resetAndClose = () => {
    setShowForm(false)
    setSubmitSuccess(false)
    setQuoteNumber('')
    setErrors({})
    closeQuote()
  }

  if (hideWhenEmpty && !isOpen && (!isHydrated || totalItems === 0)) {
    return null
  }

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? openQuote() : resetAndClose())}>
      <SheetTrigger asChild>
        <Button
          aria-label={t('quoteListCount', { count: totalItems })}
          className={cn(
            'relative h-11 w-11 sm:h-9 sm:w-9',
            triggerLabel && 'w-auto px-4 sm:w-auto',
            !triggerClassName && styles.trigger,
            triggerClassName
          )}
          size={triggerLabel ? 'default' : 'icon'}
          type="button"
          variant="ghost"
        >
          <FileText className={cn('h-6 w-6 sm:h-5 sm:w-5', triggerLabel && 'h-4 w-4 sm:h-4 sm:w-4')} />
          {triggerLabel && <span className={triggerLabelClassName}>{triggerLabel}</span>}
          {totalItems > 0 && (
            <span aria-hidden="true" className={styles.count}>
              {totalItems > 99 ? '99+' : totalItems}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className={styles.drawer}>
        <SheetHeader className={styles.header}>
          <p className={styles.kicker}>{t('ppeProcurement')}</p>
          <SheetTitle className={styles.title} aria-live="polite">
            {submitSuccess ? t('quoteSubmitted') : showForm ? t('requestQuote') : t('quoteListTitle', { count: totalItems })}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {submitSuccess
              ? t('yourQuoteRequestHasBeenSent')
              : showForm
                ? t('addYourContactDetailsAndAnyRequirementsFor')
                : t('reviewTheProductsSelectedForYourQuoteRequest')}
          </SheetDescription>
        </SheetHeader>

        {submitSuccess ? (
          <div className={styles.centered}>
            <div className={styles.stateMark} aria-hidden="true">
              <Check size={30} />
            </div>
            <h3>{t('quoteRequestSubmitted')}</h3>
            <p>{t('yourQuoteNumberIs')}</p>
            <p className={styles.quoteNumber}>{quoteNumber}</p>
            <p>{t('weWillContactYouShortlyByEmail')}</p>
            <Button className={styles.primary} onClick={resetAndClose}>{t('continueShopping')}</Button>
          </div>
        ) : !isHydrated ? (
          <div className={styles.centered} role="status">{t('loading')}</div>
        ) : showForm ? (
          <form onSubmit={handleSubmit} className={styles.stage}>
            <div className={styles.scrollArea}>
              <div className={styles.fields}>
                <div>
                  <Label htmlFor="name">{t('named145')}</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder={t('yourName')}
                    required
                  />
                  {errors.name && <p className={styles.fieldError}>{errors.name[0]}</p>}
                </div>

                <div>
                  <Label htmlFor="email">{t('email604e')}</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder={t('yourEmailCom')}
                    required
                  />
                  {errors.email && <p className={styles.fieldError}>{errors.email[0]}</p>}
                </div>

                <div>
                  <Label htmlFor="contact">{t('phoneWhatsappWechatOptional')}</Label>
                  <Input
                    id="contact"
                    name="contact"
                    value={formData.contact}
                    onChange={handleInputChange}
                    placeholder={t('optionalPhoneWhatsappOrWechatId')}
                  />
                  {errors.contact && <p className={styles.fieldError}>{errors.contact[0]}</p>}
                </div>

                <div>
                  <Label htmlFor="companyName">{t('companyName')}</Label>
                  <Input
                    id="companyName"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleInputChange}
                    placeholder={t('yourCompanyNameOptional')}
                  />
                </div>

                <div>
                  <Label htmlFor="remark">{t('remark')}</Label>
                  <Textarea
                    id="remark"
                    name="remark"
                    value={formData.remark}
                    onChange={handleInputChange}
                    placeholder={t('specialRequirementsOrNotesOptional')}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="expectedPrice">{t('expectedPriceCurrency', {currency})}</Label>
                  <Input
                    id="expectedPrice"
                    name="expectedPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.expectedPrice}
                    onChange={handleInputChange}
                    placeholder={t('yourExpectedTotalPrice')}
                  />
                  <p className={styles.hint}> {t('providingAnExpectedPriceHelpsUsOfferYou')} </p>
                  {errors.expectedPrice && <p className={styles.fieldError}>{errors.expectedPrice[0]}</p>}
                </div>

                <div>
                  <Label htmlFor="file">{t('uploadFile')}</Label>
                  <div>
                    <Input
                      id="file"
                      type="file"
                      onChange={handleFileUpload}
                      accept="image/*,.pdf,.xls,.xlsx,.doc,.docx"
                      disabled={isUploading}
                    />
                    <p className={styles.hint}> {t('logoOrPurchaseListImagesPdfExcelWord')} </p>
                    {isUploading && (
                      <div className={styles.fileStatus} role="status">
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" /> {t('uploading')} </div>
                    )}
                    {formData.fileName && !isUploading && (
                      <div className={styles.fileStatus} role="status">
                        <Check aria-hidden="true" size={16} />
                        {formData.fileName}
                      </div>
                    )}
                  </div>
                </div>

                <div className={styles.review}>
                  <p>{t('items409d')}{items.length})</p>
                  <ul className={styles.reviewList}>
                    {items.map((item) => (
                      <li key={`${item.productId}-${item.variantId || ''}`}>
                        <span>{item.name}</span>
                        <span>{t('x')}{displayQuantity(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className={styles.footer}>
              {errors.form?.[0] && (
                <p className={styles.formError} role="alert">
                  {errors.form[0]}
                </p>
              )}
              <div className={styles.actions}>
                <Button type="button" variant="outline" className={styles.secondary} onClick={() => setShowForm(false)}> {t('back')} </Button>
                <Button type="submit" className={styles.primary} disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" /> {t('submitting')} </>
                  ) : (
                    <>
                      <Send aria-hidden="true" size={16} /> {t('submitQuote')} </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        ) : items.length === 0 ? (
          <div className={styles.centered}>
            <div className={styles.stateMark} aria-hidden="true">
              <FileText size={30} />
            </div>
            <p>{t('yourQuoteListIsEmpty')}</p>
            <Button asChild className={styles.secondary} variant="outline" onClick={closeQuote}>
              <Link href="/products">{t('browseProducts')}</Link>
            </Button>
          </div>
        ) : (
          <div className={styles.stage}>
            <div className={styles.scrollArea}>
              <ul className={styles.items}>
                {items.map((item) => (
                  <li
                    key={`${item.productId}-${item.variantId || ''}`}
                    className={styles.item}
                  >
                    <QuoteThumbnail key={item.image} src={item.image} />
                    <div className={styles.itemDetails}>
                      <p className={styles.itemName}>{item.name}</p>
                      {item.sku && <p>{t('sku')} {item.sku}</p>}
                      <p>{t('qty')} <strong>{displayQuantity(item)}</strong></p>
                      {belowMinimum(item) && (
                        <>
                          <p className={styles.fieldError} role="alert">
                            {t('quoteMinimumRequired', { quantity: displayQuantity(item, item.minimumQuantity) })}
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            className={styles.secondary}
                            onClick={() => updateQuantity(item.productId, item.minimumQuantity, item.variantId)}
                          >
                            {t('quoteUseMinimum')}
                          </Button>
                        </>
                      )}
                      {item.tierLabel && (
                        <p>({item.tierLabel})</p>
                      )}
                    </div>
                    <Button
                      aria-label={t('removeItem', {name: item.name})}
                      variant="ghost"
                      size="icon"
                      className={styles.remove}
                      type="button"
                      onClick={() => removeItem(item.productId, item.variantId)}
                    >
                      <X aria-hidden="true" size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.footer}>
              <p className={styles.total}>
                {items.every(item => item.isPair)
                  ? t('quotePairQuantity', { count: totalItems })
                  : <>{totalItems} {t('itemSSelectedForQuote')}</>}
              </p>
              <Button className={styles.primary} disabled={needsCorrection} onClick={() => setShowForm(true)}>
                <Send aria-hidden="true" size={16} /> {t('requestQuote')} </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
