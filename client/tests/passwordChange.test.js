// A password change runs once at a time, whether or not its dialog stays open. Fictional values
// only; the change itself is a stub standing in for the session's changePassword.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createSsrServer } from './support/ssrServer.js'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
let locks
let change
before(async () => {
  vite = await createSsrServer(root)
  // Same module instances the form uses, so the lock it reads is the one these tests hold.
  locks = await vite.ssrLoadModule('/src/utils/actionLocks.js')
  change = await vite.ssrLoadModule('/src/utils/passwordChange.js')
})
after(() => vite?.close())

const account = { id: 'U-900', username: 'sample.staff' }
const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

async function renderForm(isLiveAuth = false, workspace = false) {
  const { SessionContext } = await vite.ssrLoadModule('/src/session/context.js')
  const { default: AccountPasswordForm } = await vite.ssrLoadModule('/src/components/AccountPasswordForm.jsx')
  return renderToStaticMarkup(h(SessionContext.Provider, { value: { account, isLiveAuth } },
    h(AccountPasswordForm, { onChangePassword() {}, onClose() {}, workspace })))
}

test('a second change waits out the first: pending, then failure, retry and success', async () => {
  const key = change.passwordLockKey(account)
  const calls = []
  const first = deferred()
  const running = change.changePasswordOnce(key, (cur, next) => { calls.push([cur, next]); return first.promise }, 'sample-old-pass', 'sample-new-pass-1')
  assert.equal(locks.lockFor(key), 'password')

  // Closing the dialog (Escape, the close button) or switching tabs drops the form, not the lock.
  const again = await change.changePasswordOnce(key, () => calls.push('overlap'), 'sample-old-pass', 'sample-new-pass-2')
  assert.deepEqual(again, { ok: false, skipped: true })
  assert.match(await renderForm(), /disabled="" aria-busy="true">Updating…/)

  first.reject(new Error('Current password is incorrect.'))
  assert.deepEqual(await running, { ok: false, error: 'Current password is incorrect.' })
  assert.equal(locks.lockFor(key), null)
  assert.equal(locks.lockErrorFor(key), 'Current password is incorrect.')
  assert.match(await renderForm(), /role="alert">Current password is incorrect\./)

  const retry = await change.changePasswordOnce(key, (cur, next) => { calls.push([cur, next]) }, 'sample-old-pass', 'sample-new-pass-1')
  assert.deepEqual(retry, { ok: true })
  assert.equal(locks.lockErrorFor(key), '')
  assert.deepEqual(calls, [['sample-old-pass', 'sample-new-pass-1'], ['sample-old-pass', 'sample-new-pass-1']])
  assert.doesNotMatch(await renderForm(), /Updating…|role="alert"/)
})

test('each account has its own lock', () => {
  assert.notEqual(change.passwordLockKey(account), change.passwordLockKey({ id: 'U-901' }))
  assert.equal(change.passwordLockKey({ username: 'sample.staff' }), 'password:sample.staff')
})

test('the mock says the same thing in Concept B and the Workspace dialog', () => {
  assert.equal(change.passwordSavedText(false), 'Demo password check passed. Sign-in stays the same.')
  assert.equal(change.passwordSavedText(true), 'Password changed.')
})
