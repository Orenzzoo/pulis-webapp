import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PCOPERF } from '../src/pages/admin/data/forms/pcoperf.js'
import { DOC_TYPES } from '../src/records/mockRecords.js'
import { blankValues } from '../src/pages/admin/utils/forms.js'
import { formItems, searchItems } from '../src/utils/search.js'

// formTemplates.js also loads the Deed of Sale, which reads local prefills through Vite's
// import.meta.glob and so cannot load under node:test. PCOPERF is tested directly.
const FIELD_TYPES = ['text', 'textarea', 'date', 'datetime-local', 'select', 'table', 'section', 'scorecard', 'checks', 'summary']

test('PCOPERF uses only field types FormField renders, with a known document type', () => {
  assert.ok(DOC_TYPES.some((d) => d.id === PCOPERF.docType))
  for (const f of PCOPERF.fields) assert.ok(FIELD_TYPES.includes(f.type), `${f.key ?? f.label}: ${f.type}`)
})

test('PCOPERF summary fields compute from the form values, and validation copes with a blank form', () => {
  const values = blankValues(PCOPERF, '2026-01-01')
  const summaries = PCOPERF.fields.filter((f) => f.type === 'summary')
  assert.ok(summaries.length > 0)
  for (const f of summaries) assert.ok(Array.isArray(f.rows(values)))
  assert.equal(typeof (PCOPERF.validate?.(values) ?? {}), 'object')
})

test('the Admin search opens a form in the Forms tab', () => {
  const items = formItems([PCOPERF], '/admin/documents')
  const [found] = searchItems(items, 'pcoperf')
  assert.equal(found.to, `/admin/documents?view=forms&form=${PCOPERF.id}`)
})
