import type { ProductSpecification } from '@/lib/product-specification-visibility'

export const WHITE_FRP_HELMET_SKU = 'HP-GD-001-WHT'
export const FRP_HELMET_INQUIRY_SOURCE = 'frp-helmet-spec-request'
export const FRP_HELMET_INQUIRY_MESSAGE = [
  `Please quote the white FRP safety helmet, SKU ${WHITE_FRP_HELMET_SKU}.`,
  'Quantity: [helmets]. Delivery destination and required arrival date: [details].',
  'Please quote the unit price and dispatch lead time for this quantity, and estimate transit time to my destination. If custom marking is requested, please confirm its minimum order quantity.',
].join('\n')

export function getFrpHelmetProcurementSpecs(minimum: number | null): ProductSpecification[] {
  return [
    ...(minimum === null ? [] : [{
      name: 'Standard order minimum',
      value: `${minimum} ${minimum === 1 ? 'helmet' : 'helmets'}`,
    }]),
    { name: 'Custom marking', value: 'Request the minimum quantity for your logo and marking requirements.' },
  ]
}
