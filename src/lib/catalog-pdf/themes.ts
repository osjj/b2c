import type { CatalogThemePreset } from './types'

export interface CatalogThemePresetMeta {
  id: CatalogThemePreset
  name: string
  tagline: string
  description: string
  primaryColor: string
  accentColor: string
  paperColor: string
  surfaceMode: 'dark-cover' | 'warm-editorial' | 'light-swiss'
}

export const CATALOG_THEME_PRESETS: readonly CatalogThemePresetMeta[] = [
  {
    id: 'industrial_navy',
    name: '深海工业蓝',
    tagline: 'Industrial Executive',
    description: '深海军蓝封面 + 工业青强调色，稳重专业的大厂外贸画册气质',
    primaryColor: '#132A3A',
    accentColor: '#0E918C',
    paperColor: '#F5F8FA',
    surfaceMode: 'dark-cover',
  },
  {
    id: 'editorial_orange',
    name: '品牌暖纸橙',
    tagline: 'Brand Industrial Editorial',
    description: '对齐官网主视觉：炭黑 + 警示橙 + 工业暖纸底色，硬核杂志感',
    primaryColor: '#1B1714',
    accentColor: '#C83A06',
    paperColor: '#F6F2EA',
    surfaceMode: 'warm-editorial',
  },
  {
    id: 'minimal_swiss',
    name: '极简工程白',
    tagline: 'Swiss Technical Precision',
    description: '高对比白底建筑感封面 + 精密工程蓝 + 细线技术规格表',
    primaryColor: '#111827',
    accentColor: '#1D4ED8',
    paperColor: '#F8FAFC',
    surfaceMode: 'light-swiss',
  },
] as const

export function getCatalogThemeMeta(preset: CatalogThemePreset): CatalogThemePresetMeta {
  return CATALOG_THEME_PRESETS.find((item) => item.id === preset) ?? CATALOG_THEME_PRESETS[0]
}

interface Rgb {
  r: number
  g: number
  b: number
}

function parseHex(hex: string, fallback: Rgb): Rgb {
  const clean = hex.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

function toHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function mixRgb(a: Rgb, b: Rgb, ratio: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * ratio,
    g: a.g + (b.g - a.g) * ratio,
    b: a.b + (b.b - a.b) * ratio,
  }
}

export interface DerivedPaletteTokens {
  primary: string
  primaryDeep: string
  primaryMid: string
  primarySoft: string
  primaryRgb: string
  accent: string
  accentBright: string
  accentDeep: string
  accentTint: string
  accentBorder: string
  accentRgb: string
  pageBg: string
  cardBg: string
  stageBg: string
  paper: string
  paperAlt: string
  ink: string
  inkSecondary: string
  muted: string
  border: string
  borderStrong: string
}

export function deriveCatalogPalette(
  preset: CatalogThemePreset,
  primaryHex: string,
  accentHex: string,
): DerivedPaletteTokens {
  const meta = getCatalogThemeMeta(preset)
  const white: Rgb = { r: 255, g: 255, b: 255 }
  const black: Rgb = { r: 8, g: 12, b: 18 }

  const primaryRgb = parseHex(primaryHex || meta.primaryColor, { r: 19, g: 42, b: 58 })
  const accentRgb = parseHex(accentHex || meta.accentColor, { r: 14, g: 145, b: 140 })

  const primary = toHex(primaryRgb)
  const primaryDeep = toHex(mixRgb(primaryRgb, black, 0.36))
  const primaryMid = toHex(mixRgb(primaryRgb, white, 0.14))
  const primarySoft = toHex(mixRgb(primaryRgb, white, 0.92))

  const accent = toHex(accentRgb)
  const accentBright = toHex(mixRgb(accentRgb, white, 0.42))
  const accentDeep = toHex(mixRgb(accentRgb, black, 0.22))
  const accentTint = toHex(mixRgb(accentRgb, white, 0.89))
  const accentBorder = toHex(mixRgb(accentRgb, white, 0.68))

  if (preset === 'editorial_orange') {
    return {
      primary,
      primaryDeep,
      primaryMid,
      primarySoft,
      primaryRgb: `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`,
      accent,
      accentBright,
      accentDeep,
      accentTint,
      accentBorder,
      accentRgb: `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`,
      pageBg: '#F6F2EA',
      cardBg: '#FFFFFF',
      stageBg: '#FAF8F4',
      paper: '#EDE6DA',
      paperAlt: '#F3EEE4',
      ink: '#1A1613',
      inkSecondary: '#3A322B',
      muted: '#6B6056',
      border: '#DDD4C6',
      borderStrong: '#BFB4A4',
    }
  }

  if (preset === 'minimal_swiss') {
    return {
      primary,
      primaryDeep,
      primaryMid,
      primarySoft,
      primaryRgb: `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`,
      accent,
      accentBright,
      accentDeep,
      accentTint,
      accentBorder,
      accentRgb: `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`,
      pageBg: '#FFFFFF',
      cardBg: '#FFFFFF',
      stageBg: '#F8FAFC',
      paper: '#F4F6F8',
      paperAlt: '#F9FAFB',
      ink: '#0F172A',
      inkSecondary: '#334155',
      muted: '#64748B',
      border: '#E2E8F0',
      borderStrong: '#CBD5E1',
    }
  }

  // industrial_navy (default)
  return {
    primary,
    primaryDeep,
    primaryMid,
    primarySoft,
    primaryRgb: `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`,
    accent,
    accentBright,
    accentDeep,
    accentTint,
    accentBorder,
    accentRgb: `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`,
    pageBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    stageBg: '#F6F9FB',
    paper: '#F1F5F8',
    paperAlt: '#F7FAFC',
    ink: '#13222E',
    inkSecondary: '#2C4152',
    muted: '#586E80',
    border: '#DCE5EC',
    borderStrong: '#BDD0DC',
  }
}
