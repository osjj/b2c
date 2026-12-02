'use client'

import { useState } from 'react'
import { updateCurrencySettings } from '@/lib/currency/actions'
import type { CurrencySettings } from '@/lib/currency/config'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

export function CurrencySettingsCard({ settings }: { settings: CurrencySettings }) {
  const [value, setValue] = useState(String(settings.rates.EUR))
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const updated = await updateCurrencySettings({ ...settings, rates: { USD: 1, EUR: Number(value) } })
      setValue(String(updated.rates.EUR))
      setMessage('汇率已保存。')
    } catch {
      setMessage('保存失败，请检查汇率并重试。')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader><CardTitle className="font-serif">币种与汇率设置</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={save} className="space-y-4">
          <Label htmlFor="usd-eur-rate">1 USD 可兑换的 EUR 金额</Label>
          <Input id="usd-eur-rate" type="number" step="0.00000001" min="0.00000001"
            required className="max-w-xs" value={value}
            onChange={event => { setValue(event.target.value); setMessage('') }} />
          <p className="text-sm text-muted-foreground">商品基准价为美元。新订单和询盘保存提交时的汇率。</p>
          <Button type="submit" disabled={saving}>{saving ? '保存中…' : '保存汇率'}</Button>
          <p role="status" className="text-sm">{message}</p>
        </form>
      </CardContent>
    </Card>
  )
}
