import assert from "node:assert/strict"
import test from "node:test"
import { getLanguageSwitchHref } from "./alternate-paths"

test("switching a shared M1 route preserves its slug, filters and fragment", () => {
  assert.equal(getLanguageSwitchHref("/products", "fr", undefined, "?page=2", "#list"), "/products?page=2#list")
  const slug = "/categories/ppe/gloves"
  assert.equal(getLanguageSwitchHref(slug, "fr", { en: slug, fr: slug }, "?page=2"), slug + "?page=2")
})

test("a supplied translated slug wins and receives its locale prefix only once", () => {
  assert.equal(getLanguageSwitchHref("/blog/guide", "fr", { fr: "/fr/blog/achat" }), "/blog/achat")
  assert.equal(getLanguageSwitchHref("/", "en", { en: "/en" }), "/")
})

test("an unavailable translation opens a valid listing without detail-specific state", () => {
  assert.equal(getLanguageSwitchHref("/blog/guide", "fr", { en: "/blog/guide" }, "?page=4", "#sizes"), "/blog")
  assert.equal(getLanguageSwitchHref("/products/boot", "fr", { fr: null }), "/products")
  assert.equal(getLanguageSwitchHref("/cases/study", "fr", undefined), "/cases")
  assert.equal(getLanguageSwitchHref("/about", "fr", {}), "/")
})
