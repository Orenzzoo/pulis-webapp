// Wording for the loss reports (lossReports.js): the "Excerpt from Police Blotter" the
// Investigation Section issues for a lost passport or phone. Kept apart from the templates so
// the tests can run it without Vite (the templates load gitignored local prefills).
import { longDate } from './shared.js'

// Whole years between date of birth and `on` (both "YYYY-MM-DD"); '' until both are set.
export function ageOn(dob, on) {
  if (!dob || !on) return ''
  const [by, bm, bd] = dob.split('-').map(Number)
  const [y, m, d] = on.split('-').map(Number)
  const age = y - by - (m < bm || (m === bm && d < bd) ? 1 : 0)
  return age >= 0 ? age : ''
}

// "he"/"his" from the Sex dropdown; "he/she" until it is picked.
export function pronouns(sex) {
  if (sex === 'Male') return { he: 'he', his: 'his' }
  if (sex === 'Female') return { he: 'she', his: 'her' }
  return { he: 'he/she', his: 'his/her' }
}

// 25 -> "25th"
const ordinal = (n) => {
  const tens = n % 100
  const suffix = tens > 10 && tens < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${suffix}`
}

// "2026-05-25" -> "25th day of May, 2026", or blanks to write in by hand.
export function dayOf(date) {
  if (!date) return '____ day of ____________, ______'
  const d = new Date(`${date}T00:00:00`)
  return `${ordinal(d.getDate())} day of ${d.toLocaleDateString('en-PH', { month: 'long' })}, ${d.getFullYear()}`
}

const blank = (s) => s || '____________'

// "Juan, 24 years old, male, single, Filipino, born on ..." — the part both reports share.
function who(v, age) {
  return [
    blank(v.name),
    `${age === '' ? '____' : age} years old`,
    (v.sex || '____').toLowerCase(),
    (v.civil || '____').toLowerCase(),
  ].join(', ')
}

export function passportRecord(v) {
  return `FOR RECORD: Lost Passport Number ${blank(v.passportNo)}`
}

export function passportNarrative(v) {
  const { he } = pronouns(v.sex)
  const age = ageOn(v.dob, v.recordedDate)
  const affidavit = v.notary
    ? ` That ${he} executed affidavit of loss notarized by ${v.notary} to attest to the truthfulness of the foregoing statements and for all legal intents it may serve.`
    : ''
  return (
    `On this time and date, ${who(v, age)}, ${(v.citizenship || '____').toLowerCase()}, born on ${blank(longDate(v.dob))}, ` +
    `native of ${blank(v.birthplace)} and presently residing at ${blank(v.address)}. ` +
    `Personally appeared and informed this SJDM CPS and requested to put into record that on ${blank(longDate(v.lostDate))} ` +
    `the said Philippine passport with No. (${blank(v.passportNo)}) was accidentally lost ${blank(v.howLost)} ` +
    `and that ${he} exerted diligent effort to locate and find the same but to no avail.${affidavit}`
  )
}

export function passportClosing(v) {
  const { he, his } = pronouns(v.sex)
  return `Recorded for future reference, as proof, ${he} affixed ${his} signature below.`
}

export function phoneRecord(v) {
  const sim = v.simNo ? ` with ${v.network ? `${v.network} ` : ''}Sim Card Number ${v.simNo}` : ''
  return `FOR RECORD: Loss Cellular Mobile Phone One (1) ${blank(v.phone)}${sim}`
}

export function phoneNarrative(v) {
  const { he, his } = pronouns(v.sex)
  const age = ageOn(v.dob, v.recordedDate)
  const employment = v.employment ? `, ${v.employment}` : ''
  return (
    `On this time and date, one (1) ${who(v, age)}, born on ${blank(longDate(v.dob))} in ${blank(v.birthplace)}${employment}, ` +
    `and presently residing at ${blank(v.address)}. Personally appeared to San Jose Del Monte Police Station ` +
    `(Investigation Section) to report and put into record that said items stated as above was loss under ${his} possession. ` +
    `That, ${he} exerted ${his} best effort to locate it, but the result proved futile and in vain, hence the same is now ` +
    `considered lost. As proof of foregoing facts, ${he} will affix ${his} signature above ${his} printed name below. ` +
    'Recorded for future reference.'
  )
}

export function certification(v) {
  return `This CERTIFICATION was issued this ${dayOf(v.certDate)} here at City of San Jose del Monte, Bulacan.`
}
