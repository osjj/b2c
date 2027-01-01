import assert from 'node:assert/strict'
import test from 'node:test'
import { extractFaqFromContent } from './blog-faq'

test('extracts FAQ items formatted as inline bold question plus answer paragraph', () => {
  const items = extractFaqFromContent({
    blocks: [
      { type: 'header', data: { level: 2, text: 'Quick Answer' } },
      { type: 'paragraph', data: { text: 'Intro paragraph.' } },
      { type: 'header', data: { level: 2, text: 'Frequently Asked Questions' } },
      {
        type: 'paragraph',
        data: {
          text: '<strong>Does OSHA require construction PPE to fit each worker?</strong> Yes. Under <strong>29 CFR 1926.95(c)</strong>, effective January 13, 2025, PPE must properly fit each affected employee.',
        },
      },
      {
        type: 'paragraph',
        data: {
          text: '<strong>Where should a contractor start?</strong> Start with the <a href="/solutions/construction-site-ppe-solution">construction PPE solution</a>.',
        },
      },
      { type: 'delimiter', data: {} },
      { type: 'header', data: { level: 2, text: 'Next Steps' } },
      { type: 'paragraph', data: { text: '<strong>Not a FAQ?</strong> Ignored after delimiter.' } },
    ],
  })

  assert.deepEqual(items, [
    {
      question: 'Does OSHA require construction PPE to fit each worker?',
      answer:
        'Yes. Under 29 CFR 1926.95(c), effective January 13, 2025, PPE must properly fit each affected employee.',
    },
    {
      question: 'Where should a contractor start?',
      answer: 'Start with the construction PPE solution.',
    },
  ])
})

test('extracts FAQ items formatted as H3 questions with paragraph and list answers', () => {
  const items = extractFaqFromContent({
    blocks: [
      { type: 'header', data: { level: 2, text: 'FAQ' } },
      { type: 'header', data: { level: 3, text: 'What does proper fit cover?' } },
      { type: 'paragraph', data: { text: 'It covers all required construction PPE.' } },
      { type: 'list', data: { style: 'unordered', items: ['Harnesses', 'Footwear &amp; gloves'] } },
      { type: 'header', data: { level: 2, text: 'Summary' } },
      { type: 'paragraph', data: { text: 'Not part of FAQ.' } },
    ],
  })

  assert.deepEqual(items, [
    {
      question: 'What does proper fit cover?',
      answer: 'It covers all required construction PPE. Harnesses; Footwear & gloves',
    },
  ])
})

test('returns empty array when no FAQ section is present', () => {
  assert.deepEqual(
    extractFaqFromContent({
      blocks: [
        { type: 'header', data: { level: 2, text: 'Overview' } },
        { type: 'paragraph', data: { text: 'Just body copy.' } },
      ],
    }),
    [],
  )
})

test('French FAQ headings accept accented, decomposed and abbreviated forms', () => {
  for (const heading of ['Questions fréquentes', 'QUESTIONS FRE\u0301QUENTES', 'Foire aux questions', 'FAQ : commandes']) {
    const faq = extractFaqFromContent({ blocks: [
      { type: 'header', data: { level: 2, text: heading } },
      { type: 'paragraph', data: { text: '<b>Quelle taille choisir ?</b> Mesurez votre pied.' } },
    ] })
    assert.deepEqual(faq, [{ question: 'Quelle taille choisir ?', answer: 'Mesurez votre pied.' }])
  }
})

test('extracts Spanish FAQ sections with or without a topic in the heading', () => {
  for (const heading of ['Preguntas frecuentes', 'Preguntas frecuentes sobre el EPP', 'PREGUNTAS FRECUENTES']) {
    const items = extractFaqFromContent({
      blocks: [
        { type: 'header', data: { level: 2, text: heading } },
        { type: 'paragraph', data: { text: '<strong>¿Qué talla elijo?</strong> Consulta la guía de tallas.' } },
      ],
    })
    assert.deepEqual(items, [{ question: '¿Qué talla elijo?', answer: 'Consulta la guía de tallas.' }], heading)
  }
})

test('ignores Spanish headings that only mention preguntas frecuentes', () => {
  const items = extractFaqFromContent({
    blocks: [
      { type: 'header', data: { level: 2, text: 'Cómo responder a preguntas frecuentes' } },
      { type: 'header', data: { level: 3, text: '¿Por dónde empezar?' } },
      { type: 'paragraph', data: { text: 'Revisa la ficha técnica.' } },
    ],
  })
  assert.deepEqual(items, [])
})
