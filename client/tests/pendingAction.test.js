import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clearLockError, lockErrorFor, lockFor, runLocked, subscribeLocks } from '../src/utils/actionLocks.js'
import { formFor, RETRY_TEXT, succeeded } from '../src/utils/pendingAction.js'

const later = () => {
  let resolve
  let reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

test('a lock belongs to the record, so a reopened panel or dialog still sees it running', async () => {
  const slow = later()
  let calls = 0
  const first = runLocked('request:REQ-1', 'existing', () => { calls += 1; return slow.promise })
  // The inspector closed and opened again: a fresh reader of the same record is still locked.
  assert.equal(lockFor('request:REQ-1'), 'existing')
  // Every action on that record is refused while it runs (release twice, decline mid-release)...
  assert.deepEqual(await runLocked('request:REQ-1', 'existing', () => { calls += 1 }), { ok: false, skipped: true })
  assert.deepEqual(await runLocked('request:REQ-1', 'decline', () => { calls += 1 }), { ok: false, skipped: true })
  // ...but another record is free.
  assert.deepEqual(await runLocked('request:REQ-2', 'decline', () => {}), { ok: true })
  slow.resolve()
  assert.deepEqual(await first, { ok: true })
  assert.equal(calls, 1)
  assert.equal(lockFor('request:REQ-1'), null)
})

test('each action Codex listed is one lock per document across its panels and the sign-off dialog', async () => {
  const signing = later()
  const sign = runLocked('document:DOC-7', 'sign', () => signing.promise)
  for (const name of ['approve', 'return', 'resend', 'printed', 'acknowledge', 'sign']) {
    assert.equal((await runLocked('document:DOC-7', name, () => assert.fail(name))).skipped, true, name)
  }
  signing.resolve()
  await sign
})

test('saving a filled form is locked per form, across closing and reopening its window', async () => {
  const upload = later()
  const save = runLocked('form:incident-report', 'save', () => upload.promise)
  assert.equal(lockFor('form:incident-report'), 'save')
  assert.equal((await runLocked('form:incident-report', 'save', () => assert.fail('saved twice'))).skipped, true)
  upload.resolve()
  assert.deepEqual(await save, { ok: true })
})

test('a thrown failure is kept for the record until the next try or a Cancel, and never throws', async () => {
  const seen = []
  const stop = subscribeLocks(() => seen.push(lockFor('request:REQ-3')))
  const failed = await runLocked('request:REQ-3', 'decline', () => Promise.reject(new Error('Network down')))
  assert.deepEqual(failed, { ok: false, error: 'Network down' })
  assert.equal(lockErrorFor('request:REQ-3'), 'Network down') // a reopened panel still says why
  assert.equal(lockFor('request:REQ-3'), null) // and can try again
  assert.equal((await runLocked('request:REQ-3', 'decline', () => { throw 'boom' })).error, RETRY_TEXT)
  assert.deepEqual(await runLocked('request:REQ-3', 'decline', () => {}), { ok: true })
  assert.equal(lockErrorFor('request:REQ-3'), '')
  await runLocked('request:REQ-3', 'decline', () => Promise.reject(new Error('again')))
  clearLockError('request:REQ-3')
  assert.equal(lockErrorFor('request:REQ-3'), '')
  stop()
  assert.deepEqual(seen.slice(0, 2), ['decline', null])
})

test('a failure the provider reports in its notice and resolves is not a success', () => {
  // The live provider's run() catches, sets its notice and resolves: nothing changed.
  assert.equal(succeeded({ ok: true, start: 4 }, 4), false)
  // The record moved on (its history grew): success, focus may move.
  assert.equal(succeeded({ ok: true, start: 4 }, 5), true)
  assert.equal(succeeded({ ok: false, start: 4 }, 5), false)
  assert.equal(succeeded(null, 5), false)
  // No record to compare (saving a form): resolving is success.
  assert.equal(succeeded({ ok: true, start: undefined }, undefined), true)
})

test('a record form stays open until the record changes, and never reopens by itself', () => {
  const opened = { mode: 'decline', version: 3 }
  assert.equal(formFor(null, 3), null)
  assert.equal(formFor(opened, 3), 'decline') // still open: failed, or not done yet
  assert.equal(formFor(opened, 4), null) // the decline went through (history grew)
  assert.equal(formFor(opened, 6), null) // the document came back later: stays closed
})
