'use server'

import { updateTag } from 'next/cache'
import { requireAdmin } from '@/lib/auth-utils'
import { prisma } from '@/lib/prisma'
import { currencySettingsKey, currencySettingsSchema, currencySettingsTag } from './settings'

export async function updateCurrencySettings(input: unknown) {
  await requireAdmin()
  const settings = currencySettingsSchema.parse(input)
  await prisma.setting.upsert({
    where: { key: currencySettingsKey },
    create: { key: currencySettingsKey, value: settings },
    update: { value: settings },
  })
  updateTag(currencySettingsTag)
  return settings
}
