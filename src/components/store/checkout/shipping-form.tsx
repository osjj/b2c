'use client'
import { commerceErrorKey } from '@/lib/currency/commerce-errors'
import { useTranslations } from 'next-intl'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ShippingFormProps {
  errors?: Record<string, string[]>
  defaultValues?: {
    name?: string
    phone?: string
    province?: string
    city?: string
    district?: string
    street?: string
    zipCode?: string
  }
}

export function ShippingForm({ errors, defaultValues }: ShippingFormProps) {
  const t = useTranslations('Commerce')

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shippingName">{t('recipientName')}</Label>
          <Input
            id="shippingName"
            name="shippingName"
            defaultValue={defaultValues?.name}
            required
          />
          {errors?.name && (
            <p className="text-sm text-red-500">{t(commerceErrorKey(errors.name[0]))}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="shippingPhone">{t('phone')}</Label>
          <Input
            id="shippingPhone"
            name="shippingPhone"
            type="tel"
            defaultValue={defaultValues?.phone}
            required
          />
          {errors?.shippingPhone && (
            <p className="text-sm text-red-500">{t(commerceErrorKey(errors.shippingPhone[0]))}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="province">{t('province')}</Label>
          <Input
            id="province"
            name="province"
            defaultValue={defaultValues?.province}
            required
          />
          {errors?.province && (
            <p className="text-sm text-red-500">{t(commerceErrorKey(errors.province[0]))}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">{t('city')}</Label>
          <Input
            id="city"
            name="city"
            defaultValue={defaultValues?.city}
            required
          />
          {errors?.city && (
            <p className="text-sm text-red-500">{t(commerceErrorKey(errors.city[0]))}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="district">{t('district')}</Label>
          <Input
            id="district"
            name="district"
            defaultValue={defaultValues?.district}
            required
          />
          {errors?.district && (
            <p className="text-sm text-red-500">{t(commerceErrorKey(errors.district[0]))}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="street">{t('streetAddress')}</Label>
        <Input
          id="street"
          name="street"
          placeholder={t('streetBuildingApartmentEtc')}
          defaultValue={defaultValues?.street}
          required
        />
        {errors?.street && (
          <p className="text-sm text-red-500">{t(commerceErrorKey(errors.street[0]))}</p>
        )}
      </div>

      <div className="space-y-2 max-w-xs">
        <Label htmlFor="zipCode">{t('zipCode')}</Label>
        <Input
          id="zipCode"
          name="zipCode"
          defaultValue={defaultValues?.zipCode}
        />
      </div>
    </div>
  )
}
