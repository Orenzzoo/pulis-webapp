import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  aprFor,
  PCOPERF_DEFAULT_RATINGS,
  PCOPERF_INDICATORS,
  PCOPERF_PARTS,
  PCOPERF_TRAITS,
  PERSONAL_QUALITIES_POINTS,
  scorePcoperf,
} from '../src/pages/admin/data/forms/pcoperfScore.js'

const sampleRatings = () => ({ ...PCOPERF_DEFAULT_RATINGS })

test('point allocations match the sheet and add up to 100', () => {
  assert.equal(PCOPERF_INDICATORS.length, 28)
  for (const part of PCOPERF_PARTS) {
    for (const dim of part.dimensions) {
      assert.equal(dim.indicators.reduce((s, [, , p]) => s + p, 0), dim.points, dim.name)
    }
  }
  const total = PCOPERF_INDICATORS.reduce((s, i) => s + i.points, 0) + PERSONAL_QUALITIES_POINTS
  assert.equal(total, 100)
})

test('the sample sheet scores the same as in Excel: TWS 449, NPR 89.8, VS', () => {
  const s = scorePcoperf(sampleRatings(), PCOPERF_TRAITS)
  assert.equal(s.rows[0].weighted, 28) // AJ13 = AE13 * Z13 = 4 x 7
  assert.equal(s.traitCount, 10) // X47 = COUNTIF(...)
  assert.equal(s.traitRating, 5)
  assert.equal(s.traitWeighted, 50) // AJ41
  assert.equal(s.tws, 449) // AJ48 = SUM(AJ13:AJ47)
  assert.equal(s.npr, 89.8) // AJ49 = AJ48 / 5
  assert.equal(s.apr.code, 'VS')
  assert.deepEqual(s.missing, [])
})

test('changing a rating or a trait moves every total', () => {
  const ratings = sampleRatings()
  ratings.quality = '5' // 7 points x 5 instead of x 4
  const s = scorePcoperf(ratings, PCOPERF_TRAITS.slice(0, 9)) // 9 traits -> 4.5 -> 45
  assert.equal(s.rows[0].weighted, 35)
  assert.equal(s.traitRating, 4.5)
  assert.equal(s.traitWeighted, 45)
  assert.equal(s.tws, 449 + 7 - 5)
  assert.equal(s.npr, 90.2)
  assert.equal(s.apr.code, 'O')
})

test('top marks reach 500 / 100; unrated indicators count as zero and are listed', () => {
  const all5 = Object.fromEntries(PCOPERF_INDICATORS.map((i) => [i.key, '5']))
  const best = scorePcoperf(all5, PCOPERF_TRAITS)
  assert.equal(best.tws, 500)
  assert.equal(best.npr, 100)

  const empty = scorePcoperf({}, [])
  assert.equal(empty.tws, 0)
  assert.equal(empty.missing.length, 28)
  assert.equal(empty.apr.code, 'P')
})

test('APR boundaries', () => {
  assert.equal(aprFor(90).code, 'O')
  assert.equal(aprFor(89.99).code, 'VS')
  assert.equal(aprFor(80).code, 'VS')
  assert.equal(aprFor(79.99).code, 'S')
  assert.equal(aprFor(60).code, 'US')
  assert.equal(aprFor(59.99).code, 'P')
})
