import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  contrastWithWhite, darker, forDark, hexToHsl, hslToHex, hsToWheel, isHex, wheelToHs,
} from '../src/theme/color.js'

test('hex and HSL round-trip', () => {
  for (const hex of ['#1747a6', '#0f766e', '#be123c', '#000000', '#ffffff']) {
    assert.equal(hslToHex(hexToHsl(hex)), hex)
  }
  assert.equal(isHex('#1747a6'), true)
  assert.equal(isHex('1747a6'), false)
  assert.equal(isHex('#12345'), false)
})

test('wheel: top is red, right is yellow-green, centre is grey', () => {
  assert.deepEqual(wheelToHs(0, -100, 100), { h: 0, s: 100 })
  assert.equal(Math.round(wheelToHs(100, 0, 100).h), 90)
  assert.equal(wheelToHs(0, 0, 100).s, 0)
  assert.equal(wheelToHs(500, 0, 100).s, 100) // clamps outside the circle
  const p = hsToWheel(90, 50, 100)
  assert.equal(Math.round(p.x), 50)
  assert.ok(Math.abs(p.y) < 1e-9)
})

test('contrast and shades', () => {
  assert.ok(contrastWithWhite('#1747a6') > 4.5) // PNP blue passes
  assert.ok(contrastWithWhite('#f2c230') < 4.5) // gold does not
  assert.ok(hexToHsl(darker('#1747a6')).l < hexToHsl('#1747a6').l)
  assert.ok(hexToHsl(forDark('#1747a6')).l >= 65)
})
