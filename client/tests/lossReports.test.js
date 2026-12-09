import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ageOn,
  certification,
  dayOf,
  passportClosing,
  passportNarrative,
  phoneNarrative,
  phoneRecord,
  pronouns,
} from '../src/pages/admin/data/forms/lossText.js'

// Made-up reportee; never real names or numbers here.
const base = {
  name: 'DELA CRUZ, JUAN y Santos',
  dob: '2002-02-28',
  recordedDate: '2026-05-25',
  sex: 'Male',
  civil: 'Single',
  citizenship: 'Filipino',
  birthplace: 'Sta. Maria, Bulacan',
  address: '1 Rizal St., City of San Jose del Monte, Bulacan',
  certDate: '2026-05-25',
}

test('age is whole years on the date recorded, and turns over on the birthday', () => {
  assert.equal(ageOn('2002-02-28', '2026-05-25'), 24)
  assert.equal(ageOn('2002-05-26', '2026-05-25'), 23)
  assert.equal(ageOn('2002-05-25', '2026-05-25'), 24)
  assert.equal(ageOn('', '2026-05-25'), '')
})

test('the Sex dropdown picks he/his or she/her, and both until it is picked', () => {
  assert.deepEqual(pronouns('Male'), { he: 'he', his: 'his' })
  assert.deepEqual(pronouns('Female'), { he: 'she', his: 'her' })
  assert.deepEqual(pronouns(''), { he: 'he/she', his: 'his/her' })
  assert.equal(passportClosing({ sex: 'Female' }), 'Recorded for future reference, as proof, she affixed her signature below.')
})

test('dates are spelled out the way the certification reads', () => {
  assert.equal(dayOf('2026-05-25'), '25th day of May, 2026')
  assert.equal(dayOf('2026-09-22'), '22nd day of September, 2026')
  assert.equal(dayOf('2026-09-11'), '11th day of September, 2026')
  assert.match(certification(base), /issued this 25th day of May, 2026 here at City of San Jose del Monte, Bulacan\.$/)
})

test('the passport narrative fills in the reportee and drops the affidavit when there is none', () => {
  const v = { ...base, passportNo: 'P0000000A', lostDate: '2024-10-07', howLost: 'while riding a bus on the way home' }
  const text = passportNarrative(v)
  assert.match(text, /^On this time and date, DELA CRUZ, JUAN y Santos, 24 years old, male, single, filipino, born on February 28, 2002,/)
  assert.match(text, /on October 7, 2024 the said Philippine passport with No\. \(P0000000A\) was accidentally lost while riding a bus/)
  assert.doesNotMatch(text, /affidavit/)
  assert.match(passportNarrative({ ...v, notary: 'Atty. Juan Reyes' }), /That he executed affidavit of loss notarized by Atty\. Juan Reyes/)
})

test('the phone report names the SIM only when there is one', () => {
  assert.equal(phoneRecord({ phone: 'Honor X9c' }), 'FOR RECORD: Loss Cellular Mobile Phone One (1) Honor X9c')
  assert.equal(
    phoneRecord({ phone: 'Honor X9c', network: 'Smart', simNo: '0961 000 0000' }),
    'FOR RECORD: Loss Cellular Mobile Phone One (1) Honor X9c with Smart Sim Card Number 0961 000 0000',
  )
  assert.match(phoneNarrative({ ...base, sex: 'Female', employment: 'employed' }), /in Sta\. Maria, Bulacan, employed, and presently .* under her possession/)
})
