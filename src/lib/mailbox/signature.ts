import { COMPANY_NAME } from '@/lib/company'

export const MAIL_BRAND_NAME = 'YUELAIFA PPE'

// Original blue and grey shield from the supplied company signature (56 x 61 PNG).
const base64 = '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'

export const MAIL_SIGNATURE_LOGO = {
  src: `data:image/png;base64,${base64}`,
  base64,
  alt: MAIL_BRAND_NAME,
  width: 52,
  height: 57,
  cid: 'yuelaifa-signature.png',
} as const

export const MAIL_SIGNATURE_LOGO_ATTRIBUTES = {
  src: MAIL_SIGNATURE_LOGO.src,
  alt: MAIL_SIGNATURE_LOGO.alt,
  width: String(MAIL_SIGNATURE_LOGO.width),
  height: String(MAIL_SIGNATURE_LOGO.height),
  align: 'left',
  style: 'display:block;float:left;margin:0 12px 4px 0;border:0;',
} as const

const contactPaper = '#f1f5f8'
const signatureParts = {
  letterhead: ['table', {
    role: 'presentation', width: '100%', cellpadding: '0', cellspacing: '0', border: '0', bgcolor: '#ffffff',
    style: 'width:100%;max-width:470px;table-layout:fixed;border-collapse:collapse;background-color:#ffffff;color:#19364d;font-family:Arial,Helvetica,sans-serif;white-space:normal;text-align:left;',
  }],
  body: ['tbody', {}],
  row: ['tr', {}],
  emblem: ['td', {
    width: '82', valign: 'middle', style: 'width:82px;vertical-align:middle;padding:13px 0 13px 12px;border-top:3px solid #139b9e;',
  }],
  identity: ['td', {
    valign: 'middle', style: 'padding:12px 12px 13px 4px;border-top:3px solid #183e61;vertical-align:middle;',
  }],
  brand: ['span', {
    style: 'font-family:Arial,Helvetica,sans-serif;font-size:23px;line-height:27px;font-weight:700;color:#104d81;',
  }],
  company: ['div', {
    style: 'max-width:310px;padding-top:4px;font-size:13px;line-height:18px;font-weight:700;color:#19364d;',
  }],
  descriptor: ['div', {
    style: 'padding-top:3px;font-size:12px;line-height:17px;color:#4c6272;',
  }],
  label: ['td', {
    width: '82', valign: 'top', bgcolor: contactPaper,
    style: `width:82px;padding:4px 4px 4px 12px;background-color:${contactPaper};font-size:12px;line-height:18px;font-weight:700;color:#476276;vertical-align:top;`,
  }],
  value: ['td', {
    valign: 'top', bgcolor: contactPaper,
    style: `padding:4px 12px 4px 4px;background-color:${contactPaper};font-size:13px;line-height:18px;vertical-align:top;overflow-wrap:anywhere;`,
  }],
  link: ['a', { style: 'color:#124f80;text-decoration:underline;' }],
} satisfies Record<string, [string, Record<string, string>]>

type SignaturePart = keyof typeof signatureParts

// The editor and reply sanitizer rebuild these specific styles after editing or pasting.
export function signaturePartAttributes(tag: string, part: string | null | undefined): Record<string, string> | undefined {
  if (!part || !Object.hasOwn(signatureParts, part)) return
  const [expectedTag, attributes] = signatureParts[part as SignaturePart]
  if (tag === expectedTag) return { 'data-mail-signature-part': part, ...attributes }
}

function attributesHtml(attributes: Record<string, string>) {
  return Object.entries(attributes).map(([name, value]) => `${name}="${value}"`).join(' ')
}

function signatureElement(part: SignaturePart, content: string, href?: string) {
  const [tag, attributes] = signatureParts[part]
  const htmlAttributes = attributesHtml({ 'data-mail-signature-part': part, ...attributes, ...(href ? { href } : {}) })
  return `<${tag} ${htmlAttributes}>${content}</${tag}>`
}

function contactRow(label: string, value: string, href: string) {
  return signatureElement('row', signatureElement('label', label) + signatureElement('value', signatureElement('link', value, href)))
}

const identityRow = signatureElement('row',
  signatureElement('emblem', `<img ${attributesHtml(MAIL_SIGNATURE_LOGO_ATTRIBUTES)}>`) +
  signatureElement('identity',
    signatureElement('brand', MAIL_BRAND_NAME) +
    signatureElement('company', COMPANY_NAME.toUpperCase()) +
    signatureElement('descriptor', 'Professional B2B Safety Equipment Supplier'),
  ),
)

export const MAIL_SIGNATURE_HTML = [
  '<p>Best regards,</p>',
  signatureElement('letterhead', signatureElement('body', [
    identityRow,
    contactRow('Email', 'sales@laifappe.com', 'mailto:sales@laifappe.com'),
    contactRow('WhatsApp', '+86 180 2930 9938', 'https://wa.me/8618029309938'),
    contactRow('Website', 'laifappe.com', 'https://laifappe.com/'),
  ].join(''))),
].join('')

// Drafts and previews keep a self-contained image. Email clients receive a MIME part.
export function inlineSignatureLogo(html: string) {
  return html.replaceAll(`<img src="${MAIL_SIGNATURE_LOGO.src}"`, `<img src="cid:${MAIL_SIGNATURE_LOGO.cid}"`)
}
