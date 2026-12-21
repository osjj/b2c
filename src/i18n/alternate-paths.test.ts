import assert from "node:assert/strict"
import test from "node:test"
import { getLanguageSwitchHref } from "./alternate-paths"

test("switching a shared M1 route preserves its slug, filters and fragment", () => {
  assert.equal(getLanguageSwitchHref("/products", "fr", undefined, "?page=2", "#list"), "/products?page=2#list")
  assert.equal(getLanguageSwitchHref("/products", "es", undefined, "?page=2", "#list"), "/products?page=2#list")
  const slug = "/categories/ppe/gloves"
  assert.equal(getLanguageSwitchHref(slug, "fr", { en: slug, fr: slug, es: slug }, "?page=2"), slug + "?page=2")
  assert.equal(getLanguageSwitchHref(slug, "es", { en: slug, fr: slug, es: slug }, "?page=2"), slug + "?page=2")
})

test("a supplied translated slug wins and receives its locale prefix only once", () => {
  assert.equal(getLanguageSwitchHref("/blog/guide", "fr", { fr: "/fr/blog/achat" }), "/blog/achat")
  assert.equal(getLanguageSwitchHref("/blog/guide", "es", { es: "/es/blog/guia" }), "/blog/guia")
  assert.equal(getLanguageSwitchHref("/", "en", { en: "/en" }), "/")
})

test("a language switch starts a localized product search on its first page", () => {
  const paths = { en: "/products", fr: "/products" }
  assert.equal(getLanguageSwitchHref("/products", "fr", paths, "?search=glove&page=2&sort=name", "#catalog-products"),
    "/products?search=glove&sort=name#catalog-products")
  assert.equal(getLanguageSwitchHref("/products", "en", paths, "?page=2&search=gants"), "/products?search=gants")
  assert.equal(getLanguageSwitchHref("/products", "fr", paths, "?sort=price-desc&page=2"), "/products?sort=price-desc&page=2")
})

test("an unavailable translation opens a valid listing without detail-specific state", () => {
  assert.equal(getLanguageSwitchHref("/blog/guide", "fr", { en: "/blog/guide" }, "?page=4", "#sizes"), "/blog")
  assert.equal(getLanguageSwitchHref("/blog/guide", "es", { en: "/blog/guide", fr: "/blog/guide", es: null }, "?page=4", "#sizes"), "/blog")
  assert.equal(getLanguageSwitchHref("/products/boot", "fr", { fr: null }), "/products")
  assert.equal(getLanguageSwitchHref("/cases/study", "es", undefined), "/cases")
  assert.equal(getLanguageSwitchHref("/about", "fr", {}), "/")
})
