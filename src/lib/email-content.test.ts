import assert from 'node:assert/strict'
import test from 'node:test'
import { COMPANY_NAME } from './company'
import { htmlToText } from './email-content'
import { MAIL_BRAND_NAME, MAIL_SIGNATURE_HTML } from './mailbox/signature'

test('manual email text contains separate signature identity lines and contact rows', () => {
  assert.deepEqual(htmlToText(MAIL_SIGNATURE_HTML).split('\n'), [
    'Best regards,',
    MAIL_BRAND_NAME,
    COMPANY_NAME.toUpperCase(),
    'Professional B2B Safety Equipment Supplier',
    'Email sales@laifappe.com',
    'WhatsApp +86 180 2930 9938',
    'Website laifappe.com',
  ])
})

test('table indentation, adjacent inline formatting, and explicit line breaks remain readable', () => {
  const html = '<p>For <b>you</b> &amp; your team</p><table>\n' +
    '  <tr>\n    <th>Item</th>\n    <th>Qty</th>\n  </tr>\n' +
    '  <tr><td>Gloves</td><td>25</td></tr></table>' +
    '<p>First<br><br>Last</p><ul><li>Sample</li></ul>'
  assert.equal(htmlToText(html), 'For you & your team\nItem Qty\nGloves 25\nFirst\n\nLast\n- Sample')
})
