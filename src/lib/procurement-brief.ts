const procurementBriefs = {
  footwear: {
    source: 'construction-footwear-guide',
    checks: [
      'Specify your project’s ASTM F2413 or EN ISO 20345 marking.',
      'Check toe, puncture and slip protection against model test reports. Confirm sizes and widths.',
    ],
    products: [
      { label: 'Steel-toe shoes', href: '/products/breathable-low-cut-safety-shoes-with-steel-toe' },
      { label: 'Waterproof boots', href: '/products/s3-anti-static-waterproof-steel-toe-puncture-resistant' },
      { label: 'PVC safety rain boots', href: '/products/pvc-steel-toe-safety-rain-boots-for-mining-and-industrial' },
    ],
    message: 'Please quote construction safety footwear.\nWork areas and underfoot hazards: \nRequired standard, marking and model-specific test documents: \nShoe or boot styles, size ranges and pairs per size: \nDelivery country and required date: ',
  },
  mining: {
    source: 'mining-quarry-solution',
    checks: [
      'List crew tasks and the helmet, glove and boot markings your site requires.',
      'Verify lamp fit, glove cut ratings and boot grip against each model’s documentation.',
    ],
    products: [
      { label: 'Lamp-mount helmet', href: '/products/mining-safety-helmet-headlamp-mount' },
      { label: 'Coated work gloves', href: '/products/hppe-cut-resistant-nitrile-palm-coated-anti-slip-work' },
      { label: 'Steel-toe safety shoes', href: '/products/s3-sr-slip-resistant-steel-toe-antistatic-safety-shoes' },
    ],
    message: 'Please quote PPE for a mining or quarry crew.\nTasks, site conditions and destination: \nHelmet and lamp system, glove rating and boot requirements: \nRequired standards and model-specific test documents: \nQuantities, sizes and required delivery date: ',
  },
}

export type ProcurementBriefKind = keyof typeof procurementBriefs

export function getProcurementBrief(kind: ProcurementBriefKind) {
  return procurementBriefs[kind]
}

export function getProcurementInquiryMessage(source: string) {
  return Object.values(procurementBriefs).find((brief) => brief.source === source)?.message
}
