"use client"
import { useLocale, useTranslations } from 'next-intl'
import { useCurrency } from '@/components/currency/CurrencyProvider'

import * as Dialog from "@radix-ui/react-dialog"
import type { ChangeEvent, FormEvent, KeyboardEvent, ReactElement, ReactNode } from "react"
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { trackBusinessEvent } from "@/lib/analytics-events"
import {
  clearRecentAttributionSource,
  readRecentAttributionSource,
} from "@/lib/seo-links"
import styles from "./home-new.module.css"
import { useAnimatedDialog } from "./useAnimatedDialog"
import { pointerPressHandlers } from "./pointerPress"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const COUNTRY_CODES = [
  { code: "+86", country: "China", regions: "CN" },
  { code: "+1", country: "United States / Canada", regions: "US CA" },
  { code: "+44", country: "United Kingdom", regions: "UK" },
  { code: "+355", country: "Albania", regions: "AL" },
  { code: "+213", country: "Algeria", regions: "DZ" },
  { code: "+93", country: "Afghanistan", regions: "AF" },
  { code: "+54", country: "Argentina", regions: "AR" },
  { code: "+971", country: "United Arab Emirates", regions: "AE" },
  { code: "+297", country: "Aruba", regions: "AW" },
  { code: "+968", country: "Oman", regions: "OM" },
  { code: "+994", country: "Azerbaijan", regions: "AZ" },
  { code: "+247", country: "Ascension Island", regions: "AC" },
  { code: "+20", country: "Egypt", regions: "EG" },
  { code: "+61", country: "Australia", regions: "AU" },
  { code: "+43", country: "Austria", regions: "AT" },
  { code: "+973", country: "Bahrain", regions: "BH" },
  { code: "+880", country: "Bangladesh", regions: "BD" },
  { code: "+32", country: "Belgium", regions: "BE" },
  { code: "+55", country: "Brazil", regions: "BR" },
  { code: "+359", country: "Bulgaria", regions: "BG" },
  { code: "+855", country: "Cambodia", regions: "KH" },
  { code: "+56", country: "Chile", regions: "CL" },
  { code: "+57", country: "Colombia", regions: "CO" },
  { code: "+385", country: "Croatia", regions: "HR" },
  { code: "+420", country: "Czech Republic", regions: "CZ" },
  { code: "+45", country: "Denmark", regions: "DK" },
  { code: "+593", country: "Ecuador", regions: "EC" },
  { code: "+372", country: "Estonia", regions: "EE" },
  { code: "+358", country: "Finland", regions: "FI" },
  { code: "+33", country: "France", regions: "FX" },
  { code: "+49", country: "Germany", regions: "DE" },
  { code: "+30", country: "Greece", regions: "GR" },
  { code: "+852", country: "Hong Kong", regions: "HK" },
  { code: "+36", country: "Hungary", regions: "HU" },
  { code: "+91", country: "India", regions: "IN" },
  { code: "+62", country: "Indonesia", regions: "ID" },
  { code: "+353", country: "Ireland", regions: "IE" },
  { code: "+972", country: "Israel", regions: "IL" },
  { code: "+39", country: "Italy", regions: "IT" },
  { code: "+81", country: "Japan", regions: "JP" },
  { code: "+962", country: "Jordan", regions: "JO" },
  { code: "+7", country: "Kazakhstan / Russia", regions: "KZ RU" },
  { code: "+254", country: "Kenya", regions: "KE" },
  { code: "+965", country: "Kuwait", regions: "KW" },
  { code: "+856", country: "Laos", regions: "LA" },
  { code: "+371", country: "Latvia", regions: "LV" },
  { code: "+961", country: "Lebanon", regions: "LB" },
  { code: "+370", country: "Lithuania", regions: "LT" },
  { code: "+352", country: "Luxembourg", regions: "LU" },
  { code: "+853", country: "Macau", regions: "MO" },
  { code: "+60", country: "Malaysia", regions: "MY" },
  { code: "+52", country: "Mexico", regions: "MX" },
  { code: "+212", country: "Morocco", regions: "MA" },
  { code: "+31", country: "Netherlands", regions: "NL" },
  { code: "+64", country: "New Zealand", regions: "NZ" },
  { code: "+234", country: "Nigeria", regions: "NG" },
  { code: "+47", country: "Norway", regions: "NO" },
  { code: "+92", country: "Pakistan", regions: "PK" },
  { code: "+507", country: "Panama", regions: "PA" },
  { code: "+51", country: "Peru", regions: "PE" },
  { code: "+63", country: "Philippines", regions: "PH" },
  { code: "+48", country: "Poland", regions: "PL" },
  { code: "+351", country: "Portugal", regions: "PT" },
  { code: "+974", country: "Qatar", regions: "QA" },
  { code: "+40", country: "Romania", regions: "RO" },
  { code: "+966", country: "Saudi Arabia", regions: "SA" },
  { code: "+65", country: "Singapore", regions: "SG" },
  { code: "+421", country: "Slovakia", regions: "SK" },
  { code: "+386", country: "Slovenia", regions: "SI" },
  { code: "+27", country: "South Africa", regions: "ZA" },
  { code: "+82", country: "South Korea", regions: "KR" },
  { code: "+34", country: "Spain", regions: "ES" },
  { code: "+94", country: "Sri Lanka", regions: "LK" },
  { code: "+46", country: "Sweden", regions: "SE" },
  { code: "+41", country: "Switzerland", regions: "CH" },
  { code: "+886", country: "Taiwan", regions: "TW" },
  { code: "+66", country: "Thailand", regions: "TH" },
  { code: "+90", country: "Turkey", regions: "TR" },
  { code: "+380", country: "Ukraine", regions: "UA" },
  { code: "+598", country: "Uruguay", regions: "UY" },
  { code: "+998", country: "Uzbekistan", regions: "UZ" },
  { code: "+84", country: "Vietnam", regions: "VN" },
  { code: "+216", country: "Tunisia", regions: "TN" },
  { code: "+221", country: "Senegal", regions: "SN" },
  { code: "+225", country: "Côte d’Ivoire", regions: "CI" },
  { code: "+237", country: "Cameroon", regions: "CM" },
  { code: "+243", country: "Democratic Republic of the Congo", regions: "CD" },
] as const

type QuoteRequestFormValues = {
  email: string
  phoneCode: string
  phone: string
  name: string
  companyName: string
  message: string
}

type QuoteRequestFormErrors = Partial<Record<"email" | "message" | "form", string>>

type QuoteRequestFormProps = {
  className?: string
  compact?: boolean
  eyebrow?: string
  initialMessage?: string
  messageMaxLength?: 1000 | 6000
  source?: string
  title?: ReactNode
}

type QuoteDrawerProps = {
  source?: string
  trigger: ReactElement
}

type QuoteEmailResponse = {
  success: boolean
  inquiryId?: string
  code?: string
  reason?: string
  errors?: Partial<Record<keyof QuoteRequestFormValues, string[]>>
}

const initialValues: QuoteRequestFormValues = {
  email: "",
  phoneCode: "",
  phone: "",
  name: "",
  companyName: "",
  message: "",
}

function getQuoteTrackingContext() {
  return {
    entryPage: window.location.href,
    referrer: document.referrer,
  }
}

export function getQuoteCountryCodes(locale: 'en' | 'fr' | 'es') {
  const names = new Intl.DisplayNames([locale], { type: 'region' })
  const priorityByLocale: Partial<Record<'fr' | 'es', string[]>> = {
    fr: ['+33', '+32', '+41', '+1', '+212', '+213', '+216', '+221', '+225', '+237', '+243'],
    es: ['+52', '+56', '+51', '+57', '+54', '+34', '+1', '+593', '+507', '+502', '+591', '+598', '+595'],
  }
  const codes = COUNTRY_CODES.map(item => ({
    code: item.code,
    country: locale !== 'en' ? item.regions.split(' ').map(region => names.of(region)).join(' / ') : item.country,
  }))
  const priority = locale !== 'en' ? priorityByLocale[locale] : undefined
  if (priority) {
    const rank = (code: string) => priority.includes(code) ? priority.indexOf(code) : priority.length
    codes.sort((left, right) => rank(left.code) - rank(right.code))
  }
  return codes
}

function CountryCodeCombobox({
  id,
  onChange,
  value,
}: {
  id: string
  onChange: (value: string) => void
  value: string
}) {
  const t = useTranslations('Commerce')

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const locale = useLocale()
  const filteredCodes = useMemo(() => {
    const codes = getQuoteCountryCodes(locale)
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return codes

    return codes.filter((item) => {
      const searchable = `${item.code} ${item.country}`.toLowerCase()
      return searchable.includes(normalizedQuery)
    })
  }, [query, locale])

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [])

  useEffect(() => {
    if (open) {
      window.requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      setOpen(false)
    }
  }

  return (
    <div className={styles.phoneCodePicker} onKeyDown={handleKeyDown} ref={rootRef}>
      <input name="phoneCode" type="hidden" value={value} />
      <button
        aria-controls={`${id}-listbox`}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={styles.phoneCodeButton}
        id={id}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span>{value || t('code')}</span>
        <span className={styles.phoneCodeChevron} aria-hidden="true" />
      </button>
      {open ? (
        <div className={styles.phoneCodeDropdown}>
          <input
            aria-label={t('searchCountryCode')}
            className={styles.phoneCodeSearch}
            onChange={(event) => setQuery(event.target.value)}
            placeholder=""
            ref={inputRef}
            type="search"
            value={query}
          />
          <div className={styles.phoneCodeList} id={`${id}-listbox`} role="listbox">
            {filteredCodes.length > 0 ? (
              filteredCodes.map((item) => (
                <button
                  aria-selected={item.code === value}
                  className={styles.phoneCodeOption}
                  key={`${item.code}-${item.country}`}
                  onClick={() => {
                    onChange(item.code)
                    setQuery("")
                    setOpen(false)
                  }}
                  role="option"
                  type="button"
                >
                  <strong>{item.code}</strong>
                  <span>({item.country})</span>
                </button>
              ))
            ) : (
              <div className={styles.phoneCodeEmpty}>{t('noCountryCodeFound')}</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function QuoteDrawer({ source = "Quote drawer", trigger }: QuoteDrawerProps) {
  const t = useTranslations('Commerce')

  const { open, requestOpen, onTriggerClick, panelRef, overlayRef } = useAnimatedDialog("drawer")
  return (
    <Dialog.Root open={open} onOpenChange={requestOpen}>
      <Dialog.Trigger {...pointerPressHandlers} asChild onClick={onTriggerClick}>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay ref={overlayRef} className={styles.quoteDrawerOverlay} />
        <Dialog.Content ref={panelRef} className={styles.quoteDrawerPanel}>
          <Dialog.Title className={styles.srOnly}>{t('getAFreeQuote')}</Dialog.Title>
          <Dialog.Description className={styles.srOnly}> {t('ourRepresentativeWillContactYouSoon')} </Dialog.Description>
          <Dialog.Close {...pointerPressHandlers} className={styles.quoteDrawerClose} aria-label={t('closeQuoteForm')}> {t('times')} </Dialog.Close>
          <div className={styles.quoteDrawerScroll}>
            <QuoteRequestForm source={source} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function QuoteRequestForm({
  className = "",
  compact = false,
  eyebrow,
  initialMessage = "",
  messageMaxLength = 1000,
  source = "FAST RFQ",
  title,
}: QuoteRequestFormProps) {
  const t = useTranslations('Commerce')

  const { locale, currency } = useCurrency()
  const idPrefix = useId()
  const [values, setValues] = useState<QuoteRequestFormValues>(() => ({
    ...initialValues,
    message: initialMessage.slice(0, messageMaxLength),
  }))
  const [errors, setErrors] = useState<QuoteRequestFormErrors>({})
  const [status, setStatus] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const pendingSubmission = useRef<{ id: string; fingerprint: string } | null>(null)
  const submissionInProgress = useRef(false)

  const formClassName = [
    styles.quoteRequestForm,
    compact ? styles.quoteRequestFormCompact : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")

  function updateValue(field: keyof QuoteRequestFormValues) {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((current) => ({
        ...current,
        [field]: event.target.value,
      }))
      setErrors((current) => ({ ...current, [field]: undefined, form: undefined }))
      setStatus(null)
    }
  }

  function updatePhoneCode(phoneCode: string) {
    setValues((current) => ({
      ...current,
      phoneCode,
    }))
    setErrors((current) => ({ ...current, form: undefined }))
    setStatus(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submissionInProgress.current) return

    const trimmedEmail = values.email.trim()
    const trimmedMessage = values.message.trim()
    const nextErrors: QuoteRequestFormErrors = {}

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = t('invalidEmail')
    }

    if (!trimmedMessage) {
      nextErrors.message = t('requiredMessage')
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    submissionInProgress.current = true
    setIsSubmitting(true)
    setErrors({})
    setStatus(null)
    const submissionSource =
      source === "Quote page" ? readRecentAttributionSource() ?? source : source

    try {
      const submission = {
        ...values, locale, currency,
        email: trimmedEmail,
        phoneCode: values.phoneCode.trim(),
        phone: values.phone.trim(),
        name: values.name.trim(),
        companyName: values.companyName.trim(),
        ...getQuoteTrackingContext(),
        message: trimmedMessage,
        source: submissionSource,
      }
      const fingerprint = JSON.stringify(submission)
      if (pendingSubmission.current?.fingerprint !== fingerprint) {
        pendingSubmission.current = { id: crypto.randomUUID(), fingerprint }
      }
      const submissionId = pendingSubmission.current.id
      const response = await fetch("/api/quote-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...submission,
          submissionId,
        }),
      })
      const payload = (await response.json().catch(() => null)) as QuoteEmailResponse | null

      if (!response.ok || payload?.success !== true) {
        setErrors({
          email: payload?.errors?.email?.length ? t('invalidEmail') : undefined,
          message: payload?.errors?.message?.length ? t('requiredMessage') : undefined,
          form: t('unconfirmedInquiry'),
        })
        return
      }

      setValues(initialValues)
      pendingSubmission.current = null
      setStatus(t('receivedInquiry'))
      trackBusinessEvent({
        event: "rfq_form_submit",
        form_id: "quote_request_form",
        quote_type: "fast_rfq",
        inquiry_id: payload.inquiryId || submissionId,
        cta_source: submissionSource,
      })
      clearRecentAttributionSource()
    } catch {
      setErrors({
        form: t('unconfirmedInquiry'),
      })
    } finally {
      submissionInProgress.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <form className={formClassName} onSubmit={handleSubmit} noValidate>
      <div className={styles.quoteRequestHeader}>
        <div className={styles.quoteRequestEyebrow}>{eyebrow ?? t('instantQuote')}</div>
        <h2>{title ?? <>{t('tellUsWhatYouNeed')}<br />{t('weRespondWithin24Hours')}</>}</h2>
      </div>

      <div className={styles.quoteField}>
        <label className={styles.quoteLabel} htmlFor={`${idPrefix}-email`}> {t('email')} </label>
        <input
          aria-describedby={errors.email ? `${idPrefix}-email-error` : undefined}
          aria-invalid={Boolean(errors.email)}
          className={styles.quoteInput}
          id={`${idPrefix}-email`}
          maxLength={100}
          name="email"
          onChange={updateValue("email")}
          placeholder={t('youCompanyCom')}
          type="email"
          value={values.email}
        />
        <span className={styles.quoteCounter}>{values.email.length}/100</span>
        {errors.email ? (
          <p className={styles.fieldError} id={`${idPrefix}-email-error`} role="alert">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div className={styles.quoteField}>
        <label className={styles.quoteLabel} htmlFor={`${idPrefix}-phone`}> {t('mobileWhatsapp')} </label>
        <div className={styles.phoneInputGroup}>
          <CountryCodeCombobox id={`${idPrefix}-phone-code`} onChange={updatePhoneCode} value={values.phoneCode} />
          <input
            className={styles.quoteInput}
            id={`${idPrefix}-phone`}
            maxLength={100}
            name="phone"
            onChange={updateValue("phone")}
            placeholder={t('pleaseEnterYourMobilePhone')}
            type="tel"
            value={values.phone}
          />
          <span className={styles.quoteCounter}>{values.phone.length}/100</span>
        </div>
      </div>

      <div className={styles.quoteField}>
        <label className={styles.quoteLabel} htmlFor={`${idPrefix}-name`}> {t('name')} </label>
        <input
          className={styles.quoteInput}
          id={`${idPrefix}-name`}
          maxLength={100}
          name="name"
          onChange={updateValue("name")}
          placeholder={t('pleaseEnterYourName')}
          value={values.name}
        />
        <span className={styles.quoteCounter}>{values.name.length}/100</span>
      </div>

      <div className={styles.quoteField}>
        <label className={styles.quoteLabel} htmlFor={`${idPrefix}-companyName`}> {t('companyName')} </label>
        <input
          className={styles.quoteInput}
          id={`${idPrefix}-companyName`}
          maxLength={200}
          name="companyName"
          onChange={updateValue("companyName")}
          placeholder={t('pleaseEnterYourCompanyName')}
          value={values.companyName}
        />
        <span className={styles.quoteCounter}>{values.companyName.length}/200</span>
      </div>

      <div className={styles.quoteField}>
        <label className={styles.quoteLabel} htmlFor={`${idPrefix}-message`}> {t('message')} </label>
        <textarea
          aria-describedby={errors.message ? `${idPrefix}-message-error` : undefined}
          aria-invalid={Boolean(errors.message)}
          className={styles.quoteTextarea}
          id={`${idPrefix}-message`}
          maxLength={messageMaxLength}
          name="message"
          onChange={updateValue("message")}
          placeholder={t('whichProductsAreYouInterestedInAndWhat')}
          value={values.message}
        />
        <span className={`${styles.quoteCounter} ${styles.quoteTextareaCounter}`}>
          {values.message.length}/{messageMaxLength}
        </span>
        {errors.message ? (
          <p className={styles.fieldError} id={`${idPrefix}-message-error`} role="alert">
            {errors.message}
          </p>
        ) : null}
      </div>

      {errors.form ? (
        <p className={styles.formError} role="alert">
          {errors.form}
        </p>
      ) : null}
      <div role="status" aria-live="polite" aria-atomic="true">
        {status ? <p className={styles.formSuccess}>{status}</p> : null}
      </div>

      <button {...pointerPressHandlers} className={styles.quoteSubmit} disabled={isSubmitting} type="submit">
        {isSubmitting ? t('submitting') : t('submitRequest')}
        <span aria-hidden="true">{t('rarr')}</span>
      </button>
      <p className={styles.quoteResponseNote}>{t('10003WeRespondWithinOneBusinessDay')}</p>
    </form>
  )
}
