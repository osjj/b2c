'use client'
import { useQuoteCurrency } from '@/components/tools/ai-quote/use-quote-currency'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { FileDown, Sheet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  buildQuotePdfRows,
  buildQuoteSheetRows,
  priceQuote,
} from '@/lib/ai-quote'
import type { QuoteItem } from '@/types/ai-quote'

interface ExportButtonsProps {
  items: QuoteItem[]
}

export function ExportButtons({ items }: ExportButtonsProps) {
  const { labels } = useToolCopy()
  const { options, display } = useQuoteCurrency()
  const date = new Date().toLocaleDateString(options.locale)
  const { total } = priceQuote(items, options)

  const exportPdf = async () => {
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    const doc = new jsPDF({ unit: 'pt', format: 'a4' })

    doc.setFontSize(18)
    doc.text(labels.aiQuoteSheet, 40, 52)
    doc.setFontSize(10)
    doc.text(labels.generatedValue.replace('%1', date), 40, 72)

    autoTable(doc, {
      startY: 92,
      head: [[labels.product, 'SKU', `${labels.unitPrice} (${options.currency})`, labels.qty, `${labels.subtotal} (${options.currency})`]],
      body: [
        ...buildQuotePdfRows(items, options),
        ['', '', '', labels.total, display(total).replace(/[\u00a0\u202f]/g, ' ')],
      ],
      styles: { fontSize: 9, cellPadding: 8 },
      headStyles: { fillColor: [24, 39, 75] },
      bodyStyles: { textColor: [31, 41, 55] },
      alternateRowStyles: { fillColor: [245, 247, 250] },
    })

    doc.save(`ai-quote-${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  const exportExcel = async () => {
    const { utils, writeFile } = await import('xlsx')
    const workbook = utils.book_new()
    const worksheet = utils.aoa_to_sheet(buildQuoteSheetRows(items, date, options))

    worksheet['!cols'] = [
      { wch: 30 },
      { wch: 16 },
      { wch: 12 },
      { wch: 10 },
      { wch: 14 },
      { wch: 36 },
    ]

    utils.book_append_sheet(workbook, worksheet, labels.aiQuote)
    writeFile(workbook, `ai-quote-${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button type="button" size="lg" className="rounded-full px-6" onClick={exportPdf}>
        <FileDown className="h-4 w-4" />{labels.exportPdf}</Button>
      <Button
        type="button"
        size="lg"
        variant="secondary"
        className="rounded-full px-6"
        onClick={exportExcel}
      >
        <Sheet className="h-4 w-4" />{labels.exportExcel}</Button>
    </div>
  )
}
