import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inWords } from '../src/pages/admin/data/forms/shared.js'

test('peso amounts are written out in words for the deed of sale', () => {
  assert.equal(inWords(15000), 'fifteen thousand')
  assert.equal(inWords(121), 'one hundred twenty-one')
  assert.equal(inWords(2500750), 'two million five hundred thousand seven hundred fifty')
  assert.equal(inWords(0), 'zero')
})
