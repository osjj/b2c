import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import ExcelJS from 'exceljs'

const base = fileURLToPath(new URL('../public/downloads/ppe-bulk-order-form', import.meta.url))
const fields = [
  ['Category', 20, 'Use one row per product, colour and destination.'],
  ['Product / SKU', 25, 'Give the model or description and the unit you buy, such as pairs or pieces.'],
  ['Target Standard (EN/ANSI/CSA)', 23, 'Specify the market, standard, edition and class you need. Request evidence for the exact model.'],
  ['Size Run / Breakdown', 27, 'List each size and quantity. Include the sizing system and check the sum against Order Quantity.'],
  ['Order Quantity', 15, 'Enter a whole number in the unit shown under Product / SKU.'],
  ['Logo / OEM Method', 22, 'Give the method, location and colours. Enter “None” for unbranded items.'],
  ['Packaging Requirement', 26, 'Specify the inner pack, carton count, barcodes and label languages.'],
  ['Target Incoterm (EXW/FOB/CIF/DDP)', 27, 'Choose a trade term. Add the named place or port and the Incoterms edition in Notes.'],
  ['Destination Port', 22, 'Enter the port and country. For door delivery, add the delivery address and postcode in Notes.'],
  ['Target Delivery Date', 19, 'Enter the requested arrival date as YYYY-MM-DD. Leave blank if flexible.'],
  ['Notes', 34, 'List required samples, inspections or documents and any delivery constraints.'],
]
const headers = fields.map(([name]) => name)
const shipping = ['CIF', 'Rotterdam, NL', new Date('2027-06-15')]
const examples = [
  ['Work gloves', 'Nitrile palm gloves (pairs)', 'EN 388', 'M × 240, L × 480, XL × 480', 1200,
    'One-colour cuff print', '12 pairs per bag', ...shipping, 'Example only. Send the test report.'],
  ['Safety shoes', 'Steel toe shoes (pairs)', 'EN ISO 20345 S3', 'EU 41 × 80, EU 42 × 140, EU 43 × 80', 300,
    'Logo on box', 'One pair per box', ...shipping, 'Example only. Confirm the size chart.'],
  ['Safety helmets', 'White hard hats (pieces)', 'EN 397', 'Adjustable × 300', 300,
    'None', '20 pieces per carton', ...shipping, 'Example only. Confirm the fit range.'],
  ['Hi-vis clothing', 'Yellow vests (pieces)', 'EN ISO 20471 Class 2', 'S × 100, M × 200, L × 200, XL × 100', 600,
    'None', 'Individual bags by size', ...shipping, 'Example only. Check each size against the target class.'],
]
const guide = [
  ['Laifappe PPE bulk order form', 'Replace all four examples in Order Details before requesting a quote.'],
  ...fields.map(([name, , instruction]) => [name, instruction]),
]

function addSheet(book, name, widths, rows) {
  const sheet = book.addWorksheet(name, {
    views: [{ state: 'frozen', ySplit: 1, xSplit: name === 'Order Details' ? 2 : 0, showGridLines: false }],
    pageSetup: {
      orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:1',
      margins: { top: 0.25, bottom: 0.25, left: 0.25, right: 0.25, header: 0, footer: 0 },
    },
  })
  sheet.columns = widths.map(width => ({ width }))
  sheet.addRows(rows)
  sheet.eachRow((row, i) => {
    const header = i === 1
    row.height = header ? 38 : 30
    row.eachCell((cell, col) => {
      const numeric = typeof cell.value === 'number' || cell.value instanceof Date
      cell.font = { name: 'Helvetica Neue', size: 10, bold: header, color: { argb: header ? 'FFFFFFFF' : 'FF233B50' } }
      cell.alignment = {
        vertical: 'middle', horizontal: header ? 'center' : numeric ? 'right' : 'left',
        indent: numeric ? 1 : 0, wrapText: true,
      }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: header ? 'FF233B50' : i % 2 ? 'FFFFFFFF' : 'FFEDF4F7' } }
      if (header && col > 1) cell.border = { left: { style: 'thin', color: { argb: 'FFFFFFFF' } } }
    })
  })
  return sheet
}

async function generate() {
  const book = new ExcelJS.Workbook()
  book.creator = 'Laifappe'
  const details = addSheet(book, 'Order Details', fields.map(([, width]) => width), [headers, ...examples])
  details.getColumn('E').numFmt = '#,##0'
  details.getColumn('J').numFmt = 'yyyy-mm-dd'
  details.dataValidations.add('E2:E501', {
    type: 'whole', operator: 'greaterThan', formulae: [0], allowBlank: true,
    showErrorMessage: true, error: 'Enter a positive whole number.',
  })
  details.dataValidations.add('H2:H501', { type: 'list', formulae: ['"EXW,FOB,CIF,DDP"'], allowBlank: true })
  addSheet(book, 'Instructions', [39, 78], guide)
  await book.csv.writeFile(`${base}.csv`, {
    sheetName: details.name, dateFormat: 'YYYY-MM-DD', dateUTC: true, formatterOptions: { writeBOM: true },
  })
  await book.xlsx.writeFile(`${base}.xlsx`)
}

async function verify() {
  const book = new ExcelJS.Workbook()
  await book.xlsx.readFile(`${base}.xlsx`)
  const [details, instructions] = book.worksheets
  const csv = await new ExcelJS.Workbook().csv.readFile(`${base}.csv`, { map: value => value })
  const values = sheet => sheet.getSheetValues().slice(1).map(row => row.slice(1))
  assert.deepEqual(book.worksheets.map(sheet => sheet.name), ['Order Details', 'Instructions'])
  assert.deepEqual(values(instructions), guide)
  assert.deepEqual(values(details), [headers, ...examples])
  assert.deepEqual(values(csv), values(details).map(row => row.map(value =>
    value instanceof Date ? value.toISOString().slice(0, 10) : String(value))))
  for (const sheet of book.worksheets) {
    assert.equal(sheet.views[0].state, 'frozen')
    assert.equal(sheet.views[0].ySplit, 1)
    sheet.getRow(1).eachCell(cell => assert.ok(cell.font.bold && cell.fill.pattern === 'solid'))
    assert.ok(sheet.columns.every(column => column.width >= 15))
  }
  for (const row of examples) {
    const total = row[3].split(', ').reduce((sum, size) => sum + Number(size.split(' × ')[1]), 0)
    assert.equal(total, row[4], row[0])
  }
  console.info(`CSV and XLSX verified: ${headers.length} fields, ${examples.length} examples with matching size totals, instructions, frozen headers and column widths.`)
}

const args = process.argv.slice(2)
if (!args.length) await generate()
else assert.deepEqual(args, ['--verify'], 'Usage: node scripts/generate-ppe-bulk-order-form.mjs [--verify]')
await verify()
