// PCOPERF 2A scoring, copied from the station's Excel rating summary (Dec 2026):
//   weighted score = point allocation x numerical rating (1-5)
//   Personal Qualities rating = traits ticked / 2   (10 traits = 5)
//   TWS = sum of weighted scores (max 500), NPR = TWS / 5 (max 100), APR from the NPR table.

// Parts > dimensions > indicators, with each indicator's point allocation. Points total 90 here
// plus 10 for Personal Qualities = 100.
export const PCOPERF_PARTS = [
  {
    mark: 'I.',
    name: 'Output',
    dimensions: [
      {
        name: 'Output',
        points: 20,
        indicators: [
          ['quality', 'Quality of work', 7],
          ['timeliness', 'Timeliness of work', 7],
          ['quantity', 'Quantity of work', 6],
        ],
      },
    ],
  },
  {
    mark: 'II.',
    name: 'Core Competencies',
    dimensions: [
      {
        name: 'Job Knowledge',
        points: 25,
        indicators: [
          ['decision', 'Decision-making', 3],
          ['planning', 'Planning', 3],
          ['instructions', 'Implementation of Instructions', 3],
          ['creativity', 'Creativity/Resourcefulness', 2],
          ['analytical', 'Analytical Ability', 3],
          ['problemSolving', 'Problem Solving/Troubleshooting', 3],
          ['communication', 'Oral and Written Communication', 3],
          ['policing', 'Community Oriented Policing', 3],
          ['lawEnforcement', 'Law Enforcement and Maintenance of Law and Order', 2],
        ],
      },
      {
        name: 'Supervisory Control',
        points: 25,
        indicators: [
          ['control', 'Control of Activities', 4],
          ['cost', 'Cost Control', 3],
          ['records', 'Records Mgmt and Submission of Reports', 4],
          ['compliance', 'Compliance with and Implementation of Policies/SOPs', 4],
          ['priority', 'Sense of Priority', 4],
          ['client', 'Client Satisfaction/Orientation', 3],
          ['involvement', 'Involvement/Presence in Activities', 3],
        ],
      },
      {
        name: 'People Management',
        points: 10,
        indicators: [
          ['motivation', 'Motivation', 2],
          ['workgroup', 'Workgroup Management', 2],
          ['delegation', 'Work Organization/Delegation', 2],
          ['interpersonal', 'Interpersonal Relations', 2],
          ['development', 'Promoting Personnel Development', 1],
          ['training', 'Training of Subordinates', 1],
        ],
      },
      {
        name: 'Organizational Responsiveness',
        points: 10,
        indicators: [
          ['housekeeping', 'Housekeeping and Safety/Security Consciousness', 3],
          ['preservation', 'Preservation of Unit Properties/Interests', 3],
          ['coordination', 'Coordination', 4],
        ],
      },
    ],
  },
]

export const PERSONAL_QUALITIES_POINTS = 10

// Two columns on the paper form: left five, right five.
export const PCOPERF_TRAITS = [
  'Moral Upright', 'Honest', 'Loyal to the Organization', 'Initiates Positive Action(s)', 'Dedication to Service',
  'Fair and Just', 'Civic Minded', 'Well groomed', 'Responsible', 'Courteous/Tactful',
]

export const RATING_SCALE = ['1', '2', '3', '4', '5']

// Lowest NPR for each adjectival rating, best first (confirmed by the station, Dec 2026).
export const APR_TABLE = [
  { min: 90, code: 'O', label: 'Outstanding' },
  { min: 80, code: 'VS', label: 'Very Satisfactory' },
  { min: 70, code: 'S', label: 'Satisfactory' },
  { min: 60, code: 'US', label: 'Unsatisfactory' },
  { min: 0, code: 'P', label: 'Poor' },
]

// Every indicator as a flat list: { key, label, points, dimension, part }.
export const PCOPERF_INDICATORS = PCOPERF_PARTS.flatMap((part) =>
  part.dimensions.flatMap((dim) =>
    dim.indicators.map(([key, label, points]) => ({ key, label, points, dimension: dim.name, part: part.mark })),
  ),
)

export function aprFor(npr) {
  return APR_TABLE.find((a) => npr >= a.min)
}

// Round away float noise (4.5 x 10 = 45, 449 / 5 = 89.8) without hiding real decimals.
const tidy = (n) => Math.round(n * 100) / 100

// `ratings`: { [indicatorKey]: '1'..'5' }; `traits`: the ticked trait names.
// Unrated indicators score 0 and are listed in `missing`.
export function scorePcoperf(ratings = {}, traits = []) {
  const rows = PCOPERF_INDICATORS.map((ind) => {
    const rating = Number(ratings[ind.key]) || 0
    return { ...ind, rating, weighted: tidy(ind.points * rating) }
  })
  const traitCount = PCOPERF_TRAITS.filter((t) => traits.includes(t)).length
  const traitRating = traitCount / 2
  const traitWeighted = tidy(PERSONAL_QUALITIES_POINTS * traitRating)
  const tws = tidy(rows.reduce((s, r) => s + r.weighted, 0) + traitWeighted)
  const npr = tidy(tws / 5)
  return {
    rows,
    traitCount,
    traitRating,
    traitWeighted,
    tws,
    npr,
    apr: aprFor(npr),
    missing: rows.filter((r) => !r.rating).map((r) => r.key),
  }
}

// 89.8 -> "89.8", 90 -> "90"
export const fmtScore = (n) => String(tidy(n))

// The station's current rating sheet, top to bottom (cells AE13 to AE40). The form starts with
// these values so it matches the sheet as is; each one can still be changed.
const SHEET_RATINGS = [4, 4, 4, 4, 5, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 5, 4, 3, 4, 5, 5, 4]
export const PCOPERF_DEFAULT_RATINGS = Object.fromEntries(
  PCOPERF_INDICATORS.map((ind, i) => [ind.key, String(SHEET_RATINGS[i])]),
)
