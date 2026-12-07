// PCOPERF 2A Rating Summary Form: Police Commissioned Officer Performance Evaluation Report for
// Police Major to Police Lieutenant Colonel (second level). Built from the station's Excel sheet
// (Dec 2026); the scoring rules are in pcoperfScore.js.
import { longDate, section } from './shared.js'
import {
  fmtScore,
  PCOPERF_PARTS,
  PCOPERF_DEFAULT_RATINGS,
  PCOPERF_TRAITS,
  PERSONAL_QUALITIES_POINTS,
  RATING_SCALE,
  scorePcoperf,
} from './pcoperfScore.js'

export const PCOPERF_RANKS = { 'Police Major': 'PMAJ', 'Police Lieutenant Colonel': 'PLTCOL' }
const HALVES = ['01 January to 30 June', '01 July to 31 December']

// The half-year just finished: rated in July for January to June, in January for July to December.
function lastPeriod(now = new Date()) {
  return now.getMonth() < 6
    ? { half: HALVES[1], year: String(now.getFullYear() - 1) }
    : { half: HALVES[0], year: String(now.getFullYear()) }
}
const DEFAULT_PERIOD = lastPeriod()
const SIGN_DATE = '2027-01-05' // default date accomplished for all three signatories

const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })
const period = (v) => [v.half, v.year].filter(Boolean).join(' ')
const fullName = (v) => [v.firstName, v.middleName, v.lastName].filter(Boolean).join(' ')
const rateeSignName = (v) => [PCOPERF_RANKS[v.rank], fullName(v)].filter(Boolean).join(' ')

export const PCOPERF = {
  id: 'pcoperf-2a',
  name: 'PCOPERF 2A – Performance Evaluation (PMAJ to PLTCOL)',
  description: 'Rating summary for Police Majors and Lieutenant Colonels. Scores, the NPR and the adjectival rating compute as you rate.',
  category: 'Personnel',
  docType: 'personnel_record',
  font: 'sans',
  margin: 36,
  letterhead: false,
  fields: [
    section('Rating period'),
    { key: 'half', label: 'Rating period', type: 'select', options: HALVES, required: true, default: DEFAULT_PERIOD.half },
    text('year', 'Year', { required: true, default: DEFAULT_PERIOD.year }),

    section('Ratee'),
    text('lastName', 'Last name', { required: true }),
    text('firstName', 'First name', { required: true }),
    text('middleName', 'Middle name'),
    { key: 'rank', label: 'Rank', type: 'select', options: Object.keys(PCOPERF_RANKS), required: true },
    text('position', 'Position/Designation', { required: true, placeholder: 'e.g. CCAD PCO' }),
    text('unit', 'Unit assignment/Station/District', { default: 'PRO3, Bulacan Police Provincial Office, CSJDM Police Station' }),
    text('timeInPosition', 'Years and months in current position', { placeholder: 'e.g. 1 year and 2 months', default: '11 months' }),

    section('Parts I and II: rate each indicator from 1 to 5'),
    {
      key: 'ratings',
      label: 'Numerical rating (weighted score = points × rating)',
      type: 'scorecard',
      default: PCOPERF_DEFAULT_RATINGS,
      scale: RATING_SCALE,
      groups: PCOPERF_PARTS.flatMap((part) =>
        part.dimensions.map((dim) => ({
          label: `${part.mark} ${dim.name} (${dim.points} pts)`,
          items: dim.indicators.map(([key, label, points]) => ({ key, label, points })),
        })),
      ),
    },

    section('Part III: Personal qualities'),
    { key: 'traits', label: 'Tick each trait the ratee shows. Rating = traits ÷ 2.', type: 'checks', options: PCOPERF_TRAITS, default: PCOPERF_TRAITS },

    {
      type: 'summary',
      label: 'Totals',
      rows: (v) => {
        const s = scorePcoperf(v.ratings, v.traits)
        return [
          ['Personal qualities', `${fmtScore(s.traitRating)} × 10 = ${fmtScore(s.traitWeighted)}`, `${s.traitCount} of 10 traits`],
          ['Total weighted score', fmtScore(s.tws), 'of 500'],
          ['Numerical rating (NPR)', fmtScore(s.npr), 'TWS ÷ 5'],
          ['Adjectival rating (APR)', s.apr.code, s.missing.length ? `${s.missing.length} not rated yet` : s.apr.label],
        ]
      },
    },

    section("Rater's assessment"),
    { key: 'recommend', label: 'I certify this report represents my best judgment, and I', type: 'select', options: ['I DO', 'I DO NOT'], default: 'I DO' },
    { key: 'grant', label: 'recommend this personnel be granted', type: 'checks', options: ['promotion', 'designation to higher position', 'relief'], columns: 3, default: ['promotion', 'designation to higher position'] },
    { key: 'improvement', label: 'This personnel needs improvement on the following', type: 'textarea', rows: 2 },
    { key: 'incidents', label: 'Significant/Critical incident(s)', type: 'textarea', rows: 2 },

    section('Signatories'),
    text('raterName', 'Rater (rank and name)', { placeholder: 'e.g. PMAJ Juan Dela Cruz' }),
    text('raterTitle', 'Rater designation', { placeholder: 'e.g. Deputy Chief of Police' }),
    { key: 'raterDate', label: 'Rater: date accomplished', type: 'date', required: true, default: SIGN_DATE },
    { key: 'rateeDate', label: 'Ratee: date accomplished', type: 'date', required: true, default: SIGN_DATE },
    text('reviewerName', 'Reviewer (rank and name)', { placeholder: 'e.g. PLTCOL Juan Dela Cruz' }),
    text('reviewerTitle', 'Reviewer designation', { placeholder: 'e.g. Chief of Police' }),
    { key: 'reviewerDate', label: 'Reviewer: date accomplished', type: 'date', required: true, default: SIGN_DATE },
  ],

  title: (v) => `PCOPERF 2A – ${rateeSignName(v)} – ${period(v)}`,

  validate: (v) => {
    const left = scorePcoperf(v.ratings, v.traits).missing.length
    return { ratings: left ? `Rate every indicator (${left} left).` : '' }
  },

  blocks: (v) => {
    const s = scorePcoperf(v.ratings, v.traits)
    const byKey = Object.fromEntries(s.rows.map((r) => [r.key, r]))
    const row = (key, label, points) => {
      const r = byKey[key]
      return { text: label, points: fmtScore(points), rating: r.rating || '', weighted: r.rating ? fmtScore(r.weighted) : '' }
    }
    const traitCell = (i) => [
      { value: PCOPERF_TRAITS[i], w: 3, size: 8 },
      { value: (v.traits ?? []).includes(PCOPERF_TRAITS[i]) ? '/' : '', w: 1, size: 8, center: true, bold: true },
    ]
    const cell = (label, value, w = 1) => ({ label, value, w, size: 9, bold: true })
    const total = (label, value) => [{ value: label, w: 6, size: 8.5, bold: true }, { value, w: 1, size: 9.5, bold: true, center: true }]
    const sign = (label, name, title, role, date) => ({
      label, name, title: role, lines: [title || '', `Date accomplished: ${longDate(date)}`],
    })

    return [
      { type: 'para', size: 8, text: 'PCOPERF 2A (Rating Summary Form)', gap: 2 },
      { type: 'heading', text: 'POLICE COMMISSIONED OFFICER PERFORMANCE EVALUATION REPORT', size: 10.5, gap: 4 },
      { type: 'heading', text: 'FOR POLICE MAJOR TO POLICE LIEUTENANT COLONEL (SECOND LEVEL)', size: 9.5, gap: 6 },
      { type: 'para', size: 9, bold: true, align: 'center', text: `Rating Period: ${period(v)}`, gap: 4 },
      {
        type: 'grid',
        minHeight: 22,
        rows: [
          [cell("1. Ratee's name: Last name", v.lastName), cell('First name', v.firstName), cell('Middle name', v.middleName), cell('2. Rank', v.rank)],
          [cell('3. Position/Designation', v.position, 2), cell('4. Unit assignments/Station/District', v.unit, 2)],
          [cell('5. Years and months in current position', v.timeInPosition, 4)],
        ],
      },
      { type: 'spacer', h: 6 },
      {
        type: 'scoretable',
        size: 7.5,
        headers: ['Parts', 'Dimensions', 'Performance indicators', 'Point allocation', '', 'Numerical rating', '', 'Weighted score'],
        parts: [
          ...PCOPERF_PARTS.map((part) => ({
            label: part.mark === 'I.' ? 'I.' : `${part.mark} ${part.name}`,
            dims: part.dimensions.map((dim) => ({
              label: `${dim.name} (${dim.points} pts)`,
              rows: dim.indicators.map(([key, label, points], i) => row(key, `${String.fromCharCode(97 + i)}. ${label}`, points)),
            })),
          })),
          {
            label: 'III.',
            dims: [{
              label: `Personal Qualities (${PERSONAL_QUALITIES_POINTS} pts)`,
              rows: [{
                text: `Personal traits with check marks: ${s.traitCount} of 10 (traits ÷ 2, see below)`,
                points: fmtScore(PERSONAL_QUALITIES_POINTS),
                rating: fmtScore(s.traitRating),
                weighted: fmtScore(s.traitWeighted),
              }],
            }],
          },
        ],
      },
      {
        type: 'grid',
        minHeight: 15,
        rows: [
          [
            { value: 'Personal Trait', w: 3, size: 8, bold: true, fill: true },
            { value: 'R', w: 1, size: 8, bold: true, fill: true, center: true },
            { value: 'Personal Trait', w: 3, size: 8, bold: true, fill: true },
            { value: 'R', w: 1, size: 8, bold: true, fill: true, center: true },
          ],
          ...[0, 1, 2, 3, 4].map((i) => [...traitCell(i), ...traitCell(i + 5)]),
          [{ value: 'Nr of traits with check marks =>', w: 7, size: 8, bold: true }, { value: String(s.traitCount), w: 1, size: 8, bold: true, center: true }],
        ],
      },
      {
        type: 'grid',
        minHeight: 15,
        rows: [
          total('TOTAL WEIGHTED SCORE (TWS)', fmtScore(s.tws)),
          total('NUMERICAL PERFORMANCE RATING (NPR) = TWS ÷ 5', fmtScore(s.npr)),
          total('EQUIVALENT ADJECTIVAL PERFORMANCE RATING (APR)', `${s.apr.code}`),
        ],
      },
      { type: 'para', size: 7, muted: true, text: `APR: ${s.apr.code} = ${s.apr.label}. O 90–100, VS 80–89.99, S 70–79.99, US 60–69.99, P below 60.`, gap: 6 },
      {
        type: 'checks',
        label: "Rater's Assessment of Ratee: I certify that this report represents my best judgment",
        options: ['I DO', 'I DO NOT'],
        selected: v.recommend,
        gap: 2,
      },
      { type: 'checks', label: 'recommend this personnel be granted', options: ['promotion', 'designation to higher position', 'relief'], selected: v.grant },
      { type: 'textbox', label: 'This personnel needs improvement on the following:', text: v.improvement ?? '', minHeight: 34 },
      { type: 'textbox', label: 'Significant/Critical Incident(s)', text: v.incidents ?? '', minHeight: 34 },
      {
        type: 'signatures',
        space: 30,
        gapX: 16,
        center: true,
        items: [
          sign('Acknowledgement:', v.raterName, v.raterTitle, 'RATER', v.raterDate),
          sign('Conformed:', rateeSignName(v), v.position, 'RATEE', v.rateeDate),
          sign('Attested:', v.reviewerName, v.reviewerTitle, 'REVIEWER', v.reviewerDate),
        ],
      },
      { type: 'heading', text: 'IF REFERRED TO THE GRIEVANCE COMMITTEE', size: 9, gap: 4 },
      { type: 'para', size: 8.5, align: 'center', text: 'I certify that this report was referred to the Grievance Committee for review and evaluation.', gap: 0 },
      { type: 'signature', name: '', title: 'Signature\nHead, Grievance Committee', width: 200, space: 30 },
    ]
  },
}
