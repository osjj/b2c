import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stripWhiteBackgroundPixels } from './canvas-utils'
import {
  buildPpeLogoInquiryMessage,
  parsePpeLogoInquiry,
  serializePpeLogoInquiry,
} from './inquiry'
import { getSpriteBackgroundPosition, PPE_LOGO_ITEMS, QUICK_ROLE_PRESETS } from './presets'

test('all 4 PPE logo presets define 4 unique sprite positions and valid branding methods', () => {
  assert.equal(PPE_LOGO_ITEMS.length, 4)
  for (const item of PPE_LOGO_ITEMS) {
    assert.equal(item.colors.length, 4)
    const positions = new Set(item.colors.map(color => getSpriteBackgroundPosition(color)))
    assert.equal(positions.size, 4, `${item.id} should cover all 4 2x2 sprite quadrants`)
    assert.ok(item.placements.length >= 2)
    assert.ok(item.methods.length >= 2)
  }
})

test('English and French inquiry messages preserve selected PPE item, color, placement, method and artwork', () => {
  const config = {
    itemId: 'safety-helmet' as const,
    colorId: 'yellow',
    placementId: 'front',
    methodId: 'pad-printing' as const,
    artworkType: 'text' as const,
    artworkText: 'ACME BUILD',
    estimatedQuantity: '800',
  }

  const en = buildPpeLogoInquiryMessage(config, 'en')
  assert.match(en, /Safety Helmet/)
  assert.match(en, /Safety Yellow/)
  assert.match(en, /Front crown/)
  assert.match(en, /Pad Printing/)
  assert.match(en, /ACME BUILD/)
  assert.match(en, /800/)

  const fr = buildPpeLogoInquiryMessage(config, 'fr')
  assert.match(fr, /Casque de chantier/)
  assert.match(fr, /Jaune sécurité/)
  assert.match(fr, /Face avant/)
  assert.match(fr, /Tampographie/)
  assert.match(fr, /ACME BUILD/)
})

test('logo inquiry draft round-trips and rejects expired or tampered drafts', () => {
  const id = '11111111-2222-4333-8444-555555555555'
  const now = 1_700_000_000_000
  const raw = serializePpeLogoInquiry(
    {
      itemId: 'hi-vis-vest',
      colorId: 'orange',
      placementId: 'left-chest',
      methodId: 'heat-transfer',
      artworkType: 'image',
      artworkText: '',
      artworkFileName: 'acme-logo.png',
    },
    id,
    'en',
    now,
  )

  const parsed = parsePpeLogoInquiry(raw, id, now + 60_000)
  assert.ok(parsed)
  assert.match(parsed.message, /Hi-Vis Safety Vest/)
  assert.match(parsed.message, /acme-logo\.png/)

  // Wrong ID rejected
  assert.equal(parsePpeLogoInquiry(raw, '99999999-2222-4333-8444-555555555555', now + 60_000), null)
  // Expired (> 2 hours) rejected
  assert.equal(parsePpeLogoInquiry(raw, id, now + 3 * 60 * 60 * 1000), null)
})

test('stripWhiteBackgroundPixels clears near-white backgrounds while preserving brand colors and dark artwork', () => {
  // 4 pixels: pure white, dark navy text, bright orange brand logo, light grey anti-alias edge
  const pixels = new Uint8ClampedArray([
    255, 255, 255, 255,
    17, 24, 39, 255,
    255, 98, 0, 255,
    224, 224, 224, 255,
  ])
  stripWhiteBackgroundPixels(pixels, 238, 28)

  assert.equal(pixels[3], 0, 'pure white should become fully transparent')
  assert.equal(pixels[7], 255, 'dark ink must remain fully opaque')
  assert.equal(pixels[11], 255, 'bright saturated orange must remain fully opaque')
  assert.ok(pixels[15] > 0 && pixels[15] < 255, 'edge pixel should be smoothly feathered')
})

test('hi-vis vest and jacket expose back views and bilingual jobsite role presets', () => {
  const vest = PPE_LOGO_ITEMS.find(item => item.id === 'hi-vis-vest')
  const jacket = PPE_LOGO_ITEMS.find(item => item.id === 'hi-vis-jacket')
  assert.ok(vest?.backSpriteUrl)
  assert.ok(jacket?.backSpriteUrl)
  assert.ok(vest.placements.some(p => p.view === 'back'))
  assert.ok(jacket.placements.some(p => p.view === 'back'))
  assert.ok(QUICK_ROLE_PRESETS.en.includes('SUPERVISOR'))
  assert.ok(QUICK_ROLE_PRESETS.fr.includes('SÉCURITÉ'))
})
