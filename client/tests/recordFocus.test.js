import assert from 'node:assert/strict'
import { test } from 'node:test'
import { trapTab } from '../src/utils/recordFocus.js'

// Tab stops in the tablet sheet: close, an action, the last link.
const [close, action, last] = ['close', 'action', 'last']
const items = [close, action, last]

test('Tab wraps inside the tablet sheet instead of reaching the list or sidebar behind it', () => {
  assert.equal(trapTab(items, last, false, true), close)
  assert.equal(trapTab(items, close, true, true), last)
  // In between, the browser moves on by itself.
  assert.equal(trapTab(items, close, false, true), null)
  assert.equal(trapTab(items, action, true, true), null)
})

test('from the heading focused on open, Shift+Tab stays in the sheet and Tab goes on as usual', () => {
  assert.equal(trapTab(items, 'heading', true, true), last)
  assert.equal(trapTab(items, 'heading', false, true), null)
})

test('focus that ended up outside the sheet (a deep link, a click) is pulled back in', () => {
  assert.equal(trapTab(items, 'body', false, false), close)
  assert.equal(trapTab(items, 'sidebar-link', true, false), last)
  assert.equal(trapTab([], 'body', false, false), null)
})
