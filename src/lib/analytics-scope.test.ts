import assert from 'node:assert/strict'
import test from 'node:test'
import { isAnalyticsExcludedLocation } from './analytics-scope'

const origin = 'https://www.laifappe.com'

test('exclude the admin area and its login callback including encoded links', () => {
  for (const path of [
    '/admin',
    '/admin/',
    '/admin/quotes?sort=recent',
    '/login?callbackUrl=/admin',
    '/login/?callbackUrl=%2Fadmin%2Fquotes',
    '/login?callbackUrl=https%3A%2F%2Fwww.laifappe.com%2Fadmin',
  ]) {
    assert.equal(isAnalyticsExcludedLocation(new URL(path, origin)), true, path)
  }
})

test('keep public pages, ordinary login and unrelated callbacks measurable', () => {
  for (const path of [
    '/',
    '/administrator',
    '/administration/contacts',
    '/products/safety-shoes',
    '/login',
    '/login?callbackUrl=/account',
    '/login?callbackUrl=%2Fadministrator',
    '/login?callbackUrl=https://other.example/admin',
    '/login?callbackUrl=http%3A%2F%2F',
    '/tools/size-guide?source=/admin',
  ]) {
    assert.equal(isAnalyticsExcludedLocation(new URL(path, origin)), false, path)
  }
})

test('Localized login tracks shoppers but excludes the same-origin admin callback on both URL variants', () => {
  for (const path of ['/fr/login', '/fr/login/', '/es/login', '/es/login/']) {
    assert.equal(isAnalyticsExcludedLocation(new URL(path, origin)), false)
    assert.equal(isAnalyticsExcludedLocation(new URL(path + '?callbackUrl=%2Fadmin%2Forders', origin)), true)
    assert.equal(isAnalyticsExcludedLocation(new URL(path + '?callbackUrl=https%3A%2F%2Fexample.net%2Fadmin', origin)), false)
  }
})
