import assert from 'node:assert/strict'
import test from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactElement } from 'react'
import { OrganizationJsonLd } from './organization-jsonld'
import { ArticleJsonLd } from './article-jsonld'
import { BreadcrumbJsonLd } from './breadcrumb-jsonld'
import { FaqJsonLd } from './faq-jsonld'
import { CategoryJsonLd } from './category-jsonld'

function schema(element: ReactElement) {
  const html = renderToStaticMarkup(element)
  return JSON.parse(html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>')))
}

const origin = 'https://www.laifappe.com'

test('organization advertises all languages and localizes its description and homepage while keeping one logo', () => {
  const en = schema(<OrganizationJsonLd baseUrl={origin} locale="en" />)
  const fr = schema(<OrganizationJsonLd baseUrl={origin} locale="fr" />)
  const es = schema(<OrganizationJsonLd baseUrl={origin} locale="es" />)
  assert.deepEqual(en.contactPoint.availableLanguage, ['English', 'French', 'Spanish'])
  assert.deepEqual(fr.contactPoint.availableLanguage, en.contactPoint.availableLanguage)
  assert.deepEqual(es.contactPoint.availableLanguage, en.contactPoint.availableLanguage)
  assert.equal(en.url, origin)
  assert.equal(fr.url, origin + '/fr')
  assert.equal(es.url, origin + '/es')
  assert.equal(fr.logo, en.logo)
  assert.equal(es.logo, en.logo)
  assert.match(fr.description, /fournisseur d’EPI/)
  assert.match(es.description, /proveedor de EPP/)
})

test('French and Spanish articles keep source dates, localize the default author and resolve assets at the site origin', () => {
  const date = new Date('2026-01-01T00:00:00.000Z')
  const url = origin + '/fr/blog/guide'
  const article = schema(<ArticleJsonLd locale="fr" headline="Guide des EPI" description="Préparer un chantier" url={url} datePublished={date} dateModified={date} image="/guides/photo.webp" />)
  assert.equal(article.inLanguage, 'fr')
  assert.equal(article.mainEntityOfPage['@id'], url)
  assert.equal(article.datePublished, date.toISOString())
  assert.equal(article.author.name, 'Équipe Laifappe')
  assert.deepEqual(article.image, [origin + '/guides/photo.webp'])

  const esUrl = origin + '/es/blog/guide'
  const esArticle = schema(<ArticleJsonLd locale="es" headline="Guía de EPP" description="Preparar una obra" url={esUrl} datePublished={date} dateModified={date} image="/guides/photo.webp" />)
  assert.equal(esArticle.inLanguage, 'es')
  assert.equal(esArticle.author.name, 'Equipo Laifappe')
})

test('French breadcrumbs and FAQ preserve published labels while safely serializing embedded text', () => {
  const url = origin + '/fr'
  const breadcrumbs = schema(<BreadcrumbJsonLd locale="fr" items={[{ name: 'Accueil', url }]} />)
  assert.equal(breadcrumbs.inLanguage, 'fr')
  assert.deepEqual(breadcrumbs.itemListElement[0], { '@type': 'ListItem', position: 1, name: 'Accueil', item: url })
  const answer = 'Exemple </script> à conserver'
  const faq = <FaqJsonLd locale="fr" items={[{ question: 'Comment choisir ?', answer }]} />
  assert.equal(schema(faq).inLanguage, 'fr')
  assert.equal(schema(faq).mainEntity[0].acceptedAnswer.text, answer)
  assert.equal(renderToStaticMarkup(faq).match(/<\/script>/g)?.length, 1)
  assert.equal(renderToStaticMarkup(<FaqJsonLd locale="fr" items={[]} />), '')
})

test('category structured product references use the locale-specific base and localized category copy', () => {
  const base = origin + '/fr'
  const category = { id: '123', slug: 'nouveaux-modeles', name: 'Nouveaux modèles', description: 'Accessoires de travail', image: null, parentId: null, level: 1, sortOrder: 0, isActive: true, metaTitle: null, metaDescription: null, createdAt: new Date(0), updatedAt: new Date(0) }
  const collection = schema(<CategoryJsonLd baseUrl={base} locale="fr" category={category} products={[{ name: 'Modèle A', slug: 'modele-a' }]} />)
  assert.equal(collection.inLanguage, 'fr')
  assert.equal(collection.name, category.name)
  assert.equal(collection.description, category.description)
  assert.equal(collection.mainEntity.itemListElement[0].url, base + '/products/modele-a')
})
