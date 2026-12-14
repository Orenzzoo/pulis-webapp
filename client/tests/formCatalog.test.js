import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FORM_CATALOG, FORM_CATEGORIES, loadFormTemplate } from '../src/pages/admin/data/formCatalog.js'

test('form catalog entries have valid categories and unique IDs', () => {
  const ids = new Set(FORM_CATALOG.map((f) => f.id))
  assert.equal(ids.size, FORM_CATALOG.length)
  for (const entry of FORM_CATALOG) {
    assert.ok(FORM_CATEGORIES.includes(entry.category), `${entry.id} has unknown category ${entry.category}`)
    assert.ok(entry.name && entry.description && entry.docType && entry.fieldCount > 0)
  }
})

test('lazy form loader matches catalog metadata for every form', async () => {
  for (const entry of FORM_CATALOG) {
    const full = await loadFormTemplate(entry.id)
    assert.equal(full.id, entry.id)
    assert.equal(full.name, entry.name)
    assert.equal(full.description, entry.description)
    assert.equal(full.category, entry.category)
    assert.equal(full.docType, entry.docType)
    assert.equal(full.fields.filter((f) => f.type !== 'section').length, entry.fieldCount)
    // The workspace template thumbnails show these without loading the form.
    const sections = full.fields.filter((f) => f.type === 'section').slice(0, 3).map((f) => f.label)
    assert.deepEqual(entry.sections ?? [], sections, `${entry.id} sections`)
  }
  await assert.rejects(() => loadFormTemplate('does-not-exist'))
})
