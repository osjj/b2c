import { z } from 'zod'
import { formatMoney } from '@/lib/currency/money'
import { fillToolMessage, getToolCopy } from '@/lib/tool-copy'
import { defineResultInquiry } from '../result-inquiry'
import { calculatePlan, defaultAssumptions, selectPresetItems } from './calculation'
import { EXPOSURES, PPE_ITEMS, ROLES, SHIFTS, type Exposure, type RoleKey, type Shift } from './data'

const item = z.strictObject({
  key: z.string(),
  price: z.number().nonnegative(),
  usage: z.number().nonnegative(),
  pack: z.number().int().positive(),
})

const inputs = z.strictObject({
  role: z.custom<RoleKey>(value => ROLES.some(role => role.key === value)),
  shift: z.custom<Shift>(value => SHIFTS.some(shift => shift.key === value)),
  exposure: z.custom<Exposure>(value => EXPOSURES.some(level => level.key === value)),
  headcount: z.number().int().positive(),
  annual: z.boolean(),
  priceDate: z.iso.date(),
  currency: z.enum(['USD', 'EUR']),
  roundingDecimals: z.number().int().min(0).max(20),
  items: z.array(item).min(1).max(PPE_ITEMS.length),
})

export const calculatorInquiry = defineResultInquiry('ppe-calculator', inputs, (input, locale) => {
  const { headcount, role, shift, exposure, items, annual, currency, roundingDecimals, priceDate } = input
  const assumptions = selectPresetItems(defaultAssumptions(), [])
  for (const { key, price, usage, pack } of items) {
    if (!Object.hasOwn(assumptions, key) || assumptions[key].enabled) return null
    assumptions[key] = { enabled: true, price: String(price), usage: String(usage), pack: String(pack) }
  }
  // Use the same horizon-specific pack rounding as the on-screen plan, including user overrides.
  const plan = calculatePlan(String(headcount), role, shift, exposure, assumptions)
  if (!plan.valid || plan.rows.length !== items.length) return null
  const { labels, text } = getToolCopy(locale)
  const cost = annual ? plan.totals.annualPurchase : plan.totals.monthlyPurchase
  const budget = formatMoney(cost, { locale, currency, rate: 1, roundingDecimals })
  return [
    labels.calculatorInquiryRequest,
    fillToolMessage(labels.calculatorInquiryCrew, headcount, text(plan.roleMeta.label), text(plan.shiftMeta.label), text(plan.exposureMeta.label)),
    annual ? labels.annualPurchase : labels.monthlyPurchase,
    ...plan.rows.map(row => {
      const quantity = annual ? row.annualPurchase : row.monthlyPurchase
      const units = row.unit === 'pairs'
        ? (quantity === 1 ? labels.unitPair : labels.unitPairs)
        : (quantity === 1 ? labels.unitPiece : labels.unitPieces)
      const pack = row.pack > 1 ? fillToolMessage(labels.calculatorInquiryPack, row.pack) : ''
      return `- ${text(row.name)} · ${quantity.toLocaleString(locale)} ${units}${pack}`
    }),
    '',
    fillToolMessage(labels.calculatorInquiryBudget, budget, currency, priceDate),
    labels.calculatorInquiryNote,
  ].join('\n')
})
