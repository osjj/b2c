import 'server-only'
import { Prisma } from '@prisma/client'
import { readCurrentCurrencySettings } from './settings'
import type { CommerceSelection } from './commerce'

export async function readCommerceSnapshot(selection: CommerceSelection) {
  const settings = await readCurrentCurrencySettings()
  const rate = new Prisma.Decimal(settings.rates[selection.currency]).toDecimalPlaces(8)
  if (rate.lte(0) || rate.gte('10000000000')) throw new Error('Unsupported exchange rate')
  return { ...selection, exchangeRate: rate.toFixed(8) }
}
