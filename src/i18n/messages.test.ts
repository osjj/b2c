import assert from 'node:assert/strict'
import test from 'node:test'
import english from '@/messages/en'
import french from '@/messages/fr'
import spanish from '@/messages/es'

function validateMessages(en: Record<string, unknown>, fr: Record<string, unknown>, scope = '') {
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort(), scope)
  for (const [key, value] of Object.entries(en)) {
    const name = scope ? scope + '.' + key : key
    const translation = fr[key]
    if (typeof value === 'string') {
      assert.equal(typeof translation, 'string', name)
      const text = String(translation)
      assert.ok(text.trim() || !value.trim(), name)
      const tokens = (s: string) => [...s.matchAll(/\{([a-zA-Z_]\w*)(?:\}|,)|<(\/?[A-Za-z]+)>/g)]
        .map(match => match[1] ?? match[2]).sort()
      assert.deepEqual(tokens(text), tokens(value), name)
    } else {
      assert.ok(value && translation && typeof value === 'object' && typeof translation === 'object', name)
      validateMessages(value as Record<string, unknown>, translation as Record<string, unknown>, name)
    }
  }
}

test('all storefront dictionaries preserve English keys, interpolation arguments and rich-text tags in French and Spanish', () => {
  validateMessages(english, french)
  validateMessages(english, spanish)
})
