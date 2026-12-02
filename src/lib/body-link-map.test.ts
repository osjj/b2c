import test from 'node:test'
import assert from 'node:assert/strict'
import { createConnectorPath, isBodyLinkedList } from './body-link-map'
import type { SectionListItem } from '@/types/solution'

test('isBodyLinkedList only enables body map for essential categories with valid anchors', () => {
  const helmet: SectionListItem = {
    title: 'Safety Helmets',
    text: 'Protection from falling objects and overhead impact',
  }
  const gloves: SectionListItem = {
    title: 'Work Gloves',
    text: 'Cut, abrasion, and impact resistance for material handling',
  }
  assert.equal(
    isBodyLinkedList('essential-categories', [{ ...helmet, bodyAnchorKey: 'head' }]),
    true
  )

  assert.equal(
    isBodyLinkedList('essential-categories', [{ ...helmet, bodyAnchor: { x: 50, y: 10 } }]),
    true
  )

  assert.equal(
    isBodyLinkedList('essential-categories', [gloves]),
    false
  )

  assert.equal(
    isBodyLinkedList('recommended-ppe', [{ ...helmet, bodyAnchor: { x: 50, y: 10 } }]),
    false
  )
})

test('createConnectorPath builds a straight SVG line path', () => {
  const path = createConnectorPath({ x: 10, y: 20 }, { x: 110, y: 40 })
  assert.equal(path, 'M 10 20 L 110 40')
})
