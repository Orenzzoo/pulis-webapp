// develop's hardening (1830666, 1dec895, fa693c2) inside the Concept B components: one password rule
// for every form and the session, and a live file whose signed link didn't load. Fictional values.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createSsrServer } from './support/ssrServer.js'
import { MIN_PASSWORD, newPasswordProblem, validatePasswordChange } from '../src/session/password.js'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
before(async () => { vite = await createSsrServer(root) })
after(() => vite?.close())

test('a new password is checked in one order: length, then sameness, then outer spaces', () => {
  assert.equal(newPasswordProblem('short'), 'short')
  assert.equal(newPasswordProblem('   padded   '), 'short', 'spaces do not count towards the length')
  assert.equal(newPasswordProblem('SamplePass01', 'SamplePass01'), 'same')
  assert.equal(newPasswordProblem(' SamplePass01 ', 'SamplePass01'), 'same')
  assert.equal(newPasswordProblem(' SamplePass02'), 'spaces')
  assert.equal(newPasswordProblem('Sample Pass 02'), null, 'spaces inside are fine')
  assert.equal(newPasswordProblem('x'.repeat(MIN_PASSWORD)), null)
  // The shared validator reports the same problems in its own words.
  assert.equal(validatePasswordChange({ current: 'SamplePass01', next: 'SamplePass02 ', confirm: 'SamplePass02 ' }).next,
    'Password cannot start or end with spaces')
})

test('the Concept B forms and the session say the same thing about outer spaces', async () => {
  const { readFileSync } = await import('node:fs')
  for (const file of ['../src/components/AccountPasswordForm.jsx', '../src/pages/Login.jsx', '../src/session/SessionProvider.jsx']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8')
    assert.match(source, /newPasswordProblem/, file)
    assert.match(source, /spaces: 'Password cannot start or end with spaces\.'/, file)
  }
})

async function renderAttachment(file) {
  const { default: DocumentAttachment } = await vite.ssrLoadModule('/src/components/DocumentAttachment.jsx')
  return renderToStaticMarkup(h(DocumentAttachment, { file }))
}

test('an attachment whose link did not load says so instead of offering dead links', async () => {
  const missing = await renderAttachment({ name: 'sample-memo.pdf', size: 2048, type: 'application/pdf' })
  assert.match(missing, /File link unavailable\. Reload the page to try again\./)
  assert.doesNotMatch(missing, /Download|Open|Preview/)

  const linked = await renderAttachment({ name: 'sample-memo.pdf', size: 2048, type: 'application/pdf', url: 'https://example.test/sample-memo.pdf' })
  assert.match(linked, /href="https:\/\/example\.test\/sample-memo\.pdf"[^>]*download="sample-memo\.pdf"/)
  assert.doesNotMatch(linked, /File link unavailable/)
})
