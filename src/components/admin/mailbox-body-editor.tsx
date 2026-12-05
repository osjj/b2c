'use client'

import { useImperativeHandle, useRef } from 'react'
import { FileText, Signature } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { MAIL_BRAND_NAME, MAIL_SIGNATURE_HTML } from '@/lib/mailbox/signature'
import { MailboxReplyEditor, type ReplyEditorHandle, type ReplyEditorProps } from './mailbox-reply-editor'

export type MailboxBodyEditorHandle = ReplyEditorHandle

const quickSnippets = [
  {
    label: '报价处理中',
    html: '<p>Thank you for your inquiry.</p><p>We have received your request and are reviewing the specifications and attached details. Our sales team will send you a formal quotation with MOQ, pricing, and lead time as soon as possible.</p>',
  },
  {
    label: '确认采购需求',
    html: `<p>Thank you for reaching out to ${MAIL_BRAND_NAME}.</p><p>To prepare an accurate quotation, could you please confirm:</p><ol><li>Product items or standards/certifications required</li><li>Estimated quantity and size breakdown</li><li>Destination country / port and target delivery timeline</li></ol>`,
  },
  {
    label: '附产品目录',
    html: '<p>Please find our latest PPE product catalogue here for your reference: <a href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf">https://shop.laifappe.com/LAIFA_PPE_catalog.pdf</a></p><p>Let us know which items interest you and we will share factory pricing and sample options.</p>',
  },
  {
    label: '样品与交期',
    html: '<p>We can arrange pre-production samples for quality verification before bulk production. Please share your shipping address and courier account (or let us quote express freight), and we will confirm the exact sample dispatch date.</p>',
  },
] as const

export function MailboxBodyEditor({ ref, ...props }: ReplyEditorProps) {
  const editor = useRef<ReplyEditorHandle>(null)
  useImperativeHandle(ref, () => ({
    focus: () => editor.current?.focus(),
    closeLink: () => editor.current?.closeLink() ?? false,
    insertHtml: (html, mode) => editor.current?.insertHtml(html, mode),
  }), [])

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label id={`${props.id}-label`} htmlFor={props.id} onClick={() => editor.current?.focus()}>{props.label}</Label>
        <Button type="button" variant="ghost" size="sm" disabled={props.readOnly}
          className="h-7 px-2 text-xs text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:text-blue-300 dark:hover:bg-blue-950/50"
          onClick={() => editor.current?.insertHtml(MAIL_SIGNATURE_HTML, 'append')}>
          <Signature className="size-3.5" aria-hidden="true" />插入签名
        </Button>
      </div>
      <div role="group" aria-label="快捷话术" className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><FileText className="size-3 text-blue-500" aria-hidden="true" />快捷话术</span>
        {quickSnippets.map(snippet => (
          <Button key={snippet.label} type="button" variant="outline" size="sm" disabled={props.readOnly}
            className="h-7 border-blue-200/80 bg-blue-50/40 px-2 text-xs text-blue-800 hover:border-blue-300 hover:bg-blue-100/70 dark:border-blue-900 dark:bg-blue-950/35 dark:text-blue-200"
            onClick={() => editor.current?.insertHtml(snippet.html, 'cursor')}>
            {snippet.label}
          </Button>
        ))}
      </div>
      <MailboxReplyEditor {...props} ref={editor} />
    </div>
  )
}
