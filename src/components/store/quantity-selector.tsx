'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { MAX_QUOTE_QUANTITY } from '@/lib/quote-quantity'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface QuantitySelectorProps {
  label?: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}

export function QuantitySelector({
  label,
  value,
  onChange,
  min = 1,
  max = MAX_QUOTE_QUANTITY,
}: QuantitySelectorProps) {
  const t = useTranslations('Catalog')
  const [draft, setDraft] = useState<string | null>(null)
  const decrease = () => {
    if (value > min) {
      onChange(value - 1)
    }
  }

  const increase = () => {
    if (value < max) {
      onChange(value + 1)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Allow the user to clear the field and type the first digits of a large MOQ.
    const { value: text, valueAsNumber: next } = e.currentTarget
    setDraft(text)
    if (Number.isInteger(next) && next >= min && next <= max) onChange(next)
  }

  const commit = (e: React.FocusEvent<HTMLInputElement>) => {
    const next = e.currentTarget.valueAsNumber
    setDraft(null)
    if (Number.isInteger(next)) onChange(Math.max(min, Math.min(max, next)))
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t('decreaseQuantity')}
        className="h-10 w-10"
        onClick={decrease}
        disabled={value <= min}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <Input
        type="number"
        aria-label={label ?? t('quantity')}
        value={draft ?? value}
        onChange={handleInputChange}
        onBlur={commit}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
        inputMode="numeric"
        step={1}
        className="w-20 text-center h-10"
        min={min}
        max={max}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t('increaseQuantity')}
        className="h-10 w-10"
        onClick={increase}
        disabled={value >= max}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}
