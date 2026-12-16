// develop's username lock inside the Concept B account dialog: shown read-only and never sent on a
// self-service save. Fictional values only.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createSsrServer } from './support/ssrServer.js'
import { buildSelfProfilePatch } from '../src/session/profileMap.js'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
before(async () => { vite = await createSsrServer(root) })
after(() => vite?.close())

const account = {
  id: 'U-900', username: 'sample.staff', rank: 'PCpl', firstName: 'Sample', lastName: 'Staff',
  email: '', mobile: '', department: 'Sample Dept', role: 'PCR',
}

async function renderProfile(workspace) {
  const { SessionContext } = await vite.ssrLoadModule('/src/session/context.js')
  const { default: AccountProfileForm } = await vite.ssrLoadModule('/src/components/AccountProfileForm.jsx')
  return renderToStaticMarkup(h(SessionContext.Provider, { value: { account, isLiveAuth: false } },
    h(AccountProfileForm, { account, onSave() {}, onClose() {}, workspace })))
}

test('the account dialog shows the username read-only, with who can change it', async () => {
  for (const workspace of [false, true]) {
    const html = await renderProfile(workspace)
    assert.match(html, /<input[^>]*readOnly=""[^>]*name="username" value="sample\.staff"/)
    assert.match(html, /Only an Admin can change your username\./)
    assert.doesNotMatch(html, /<input[^>]*disabled[^>]*name="username"/)
  }
})

test('a self-service profile save never sends the username', () => {
  const patch = buildSelfProfilePatch({ firstName: 'Sample', username: 'other.name', mobile: '09170000000' })
  assert.deepEqual(patch, { first_name: 'Sample', mobile: '09170000000' })
})
