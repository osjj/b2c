import { ArrowDown, ArrowDownRight, Check } from 'lucide-react'
import type { Locale } from '@/i18n/routing'
import { PPE_LOGO_ITEMS, getSpriteBackgroundPosition, type PpeLogoItemId } from '@/lib/ppe-logo-preview/presets'
import styles from './ppe-logo-picker.module.css'

const COPY = {
  en: { heading: 'Choose a PPE item', edit: 'Open editor', choose: 'Customize', colors: 'Colors' },
  fr: { heading: 'Choisir un EPI', edit: 'Ouvrir l’éditeur', choose: 'Personnaliser', colors: 'Couleurs' },
  es: { heading: 'Elegir un artículo de EPP', edit: 'Abrir editor', choose: 'Personalizar', colors: 'Colores' },
}

type PickerProps = {
  locale: Locale
  active: PpeLogoItemId
  activeColorId: string
  saved: Partial<Record<PpeLogoItemId, { colorId: string }>>
  onSelect: (id: PpeLogoItemId, colorId: string) => void
  onEdit: () => void
}

export function PpeLogoPicker({ locale, active, activeColorId, saved, onSelect, onEdit }: PickerProps) {
  const copy = COPY[locale]
  return (
    <section id="ppe-items" aria-labelledby="ppe-item-heading" className={styles.picker}>
      <div className={styles.heading}>
        <h2 id="ppe-item-heading"><span>01</span>{copy.heading}</h2>
        <button type="button" onClick={onEdit}>{copy.edit} <ArrowDown size={16} aria-hidden="true" /></button>
      </div>
      <div className={styles.grid}>
        {PPE_LOGO_ITEMS.map(item => {
          const color = item.id === active ? activeColorId : saved[item.id]?.colorId
          const current = item.colors.find(option => option.id === color) ?? item.colors[0]
          const name = item.name[locale]
          const selected = item.id === active
          return (
            <article key={item.id} data-ppe-item={item.id} data-selected={selected} className={styles.card}>
              <button type="button" className={styles.product} aria-pressed={selected}
                aria-label={`${copy.choose} ${name} — ${current.label[locale]}`}
                onClick={() => { onSelect(item.id, current.id); onEdit() }}>
                <span className={styles.image}>
                  <span className={styles.sprite} aria-hidden="true" style={{
                    backgroundImage: `url(${item.spriteUrl})`,
                    backgroundPosition: getSpriteBackgroundPosition(current),
                  }} />
                  <span className={styles.indicator} aria-hidden="true">
                    {selected ? <Check size={17} strokeWidth={3} /> : <ArrowDownRight size={17} />}
                  </span>
                </span>
                <span className={styles.name}>{name}</span>
                <span className={styles.moq}>MOQ {item.typicalMoq[locale]}</span>
              </button>
              <div className={styles.variants}>
                <div className={styles.swatches} role="group" aria-label={`${name} — ${copy.colors}`}>
                  {item.colors.map(option => (
                    <button key={option.id} type="button" title={option.label[locale]}
                      aria-pressed={option.id === current.id} aria-label={option.label[locale]}
                      onClick={() => onSelect(item.id, option.id)}>
                      <span style={{ background: option.secondarySwatch
                        ? `linear-gradient(${option.swatch} 55%, ${option.secondarySwatch} 55%)`
                        : option.swatch }} />
                    </button>
                  ))}
                </div>
                <span className={styles.color}>{current.label[locale]}</span>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
