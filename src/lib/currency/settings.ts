import 'server-only'
import { unstable_cache } from 'next/cache'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { defaultCurrencySettings, type CurrencySettings } from './config'

export const currencySettingsKey = 'currency_settings'
export const currencySettingsTag = 'currency-settings'
export const currencySettingsSchema = z.strictObject({
  baseCurrency: z.literal('USD'),
  rates: z.strictObject({ USD: z.literal(1), EUR: z.number().min(0.00000001).lt(1e10).refine(rate => Number(rate.toFixed(8)) === rate, "Rate must fit eight decimal places") }),
  roundingDecimals: z.number().int().min(0).max(20),
})

export async function readCurrentCurrencySettings(): Promise<CurrencySettings> {
  const row = await prisma.setting.findUnique({
    where: { key: currencySettingsKey },
    select: { value: true },
  })
  return row ? currencySettingsSchema.parse(row.value) : defaultCurrencySettings
}

const readCurrencySettings = unstable_cache(readCurrentCurrencySettings, [currencySettingsKey], { tags: [currencySettingsTag] })

export async function getCurrencySettings(): Promise<CurrencySettings> {
  try {
    return await readCurrencySettings()
  } catch {
    // Keep transient database failures out of the tagged settings cache.
    console.error('[currency] Unable to read valid currency settings, using default rates.')
    return defaultCurrencySettings
  }
}
