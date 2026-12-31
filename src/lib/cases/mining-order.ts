import type { CaseView } from './types'

export const miningOrderSlug = 'south-africa-mining-ppe-procurement-2026'
export const miningOrderPath = `/cases/${miningOrderSlug}`

const helmets = '/categories/head-protection/safety-helmets'
const rainBoots = '/categories/foot-protection/safety-rain-boots'

export const miningOrderPlacements = {
  wholesale: {
    path: '/wholesale-ppe',
    lines: ['/categories/hand-protection/cut-resistant-gloves', helmets, rainBoots],
  },
  oem: {
    path: '/oem-custom-ppe',
    lines: [helmets, '/categories/body-protection'],
  },
  footwear: {
    path: rainBoots,
    lines: [rainBoots, '/categories/foot-protection/safety-shoes'],
  },
}

export type MiningOrderPlacement = keyof typeof miningOrderPlacements

// Category paths stay the same across translations, even when editors reorder the lines.
export function miningOrderLines(placement: MiningOrderPlacement, items: CaseView['procurement']) {
  const paths = miningOrderPlacements[placement].lines
  const lines = paths.flatMap(path => items.filter(item => item.href === path))
  return paths.every(path => lines.some(item => item.href === path)) ? lines : []
}
