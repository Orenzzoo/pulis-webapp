// Document paths: a document travels through departments in the order the sender chose.
// Each stop approves (it moves on) or returns it to the sender with a reason (sender fixes it and
// resends, starting again from the first stop). After the last approval it goes back to the
// sender as "Ready to print". A path replaces Admin's usual review for that document.
//
// doc.route = { round, stops: [{ dept, state, by, at, note }] }
//   state: 'waiting' | 'current' | 'approved' | 'returned'
// doc.status while routed: 'on_route' → 'returned' | 'ready' → 'printed'

// The Chief's office as it appears on a path (records re-exports it as CHIEF_OFFICE).
export const CHIEF_STOP = 'Office of the Chief'

export function stopLabel(dept) {
  return dept === CHIEF_STOP ? 'Chief of Police' : dept
}

export function makeRoute(depts) {
  return {
    round: 1,
    stops: depts.map((dept, i) => ({ dept, state: i === 0 ? 'current' : 'waiting', by: '', at: '', note: '' })),
  }
}

export function currentStop(doc) {
  return doc.route?.stops.find((s) => s.state === 'current') ?? null
}

export function isWaitingFor(doc, dept) {
  return doc.status === 'on_route' && currentStop(doc)?.dept === dept
}

export function waitingFor(documents, dept) {
  return documents.filter((d) => isWaitingFor(d, dept))
}

// "Step 2 of 3 · at HRAU Dept" for lists
export function routeProgress(doc) {
  if (!doc.route) return ''
  const stops = doc.route.stops
  const done = stops.filter((s) => s.state === 'approved').length
  const at = currentStop(doc)
  if (doc.status === 'on_route' && at) return `Step ${done + 1} of ${stops.length} · at ${stopLabel(at.dept)}`
  if (doc.status === 'returned') return `Returned by ${stopLabel(stops.find((s) => s.state === 'returned')?.dept ?? '')}`
  return `All ${stops.length} approved`
}

function withHistory(doc, action, by, at) {
  return { ...doc, updatedAt: at, history: [...doc.history, { at, by, action }] }
}

function setStops(doc, fn) {
  return { ...doc, route: { ...doc.route, stops: doc.route.stops.map(fn) } }
}

// Approve at `dept`, the current stop. The next stop becomes current, or the path is done.
export function approveStop(doc, dept, by, at) {
  const here = currentStop(doc)
  if (doc.status !== 'on_route' || here?.dept !== dept) return doc
  const i = doc.route.stops.indexOf(here)
  const isLast = i === doc.route.stops.length - 1
  let next = setStops(doc, (s, j) => {
    if (j === i) return { ...s, state: 'approved', by, at }
    if (j === i + 1) return { ...s, state: 'current' }
    return s
  })
  next = withHistory(next, dept === CHIEF_STOP ? 'Signed off by the Chief of Police' : `Approved for ${stopLabel(dept)}`, by, at)
  if (isLast) next = withHistory({ ...next, status: 'ready' }, 'All approved, back to sender to print', by, at)
  return next
}

export function returnToSender(doc, dept, by, at, reason) {
  const here = currentStop(doc)
  if (doc.status !== 'on_route' || here?.dept !== dept) return doc
  const next = setStops(doc, (s) => (s === here ? { ...s, state: 'returned', by, at, note: reason } : s))
  return withHistory({ ...next, status: 'returned', declineReason: reason }, `Returned by ${stopLabel(dept)}: ${reason}`, by, at)
}

// Sender fixed it: the path starts again from the first stop.
export function resend(doc, by, at) {
  if (doc.status !== 'returned') return doc
  const next = {
    ...doc,
    status: 'on_route',
    declineReason: '',
    route: { round: doc.route.round + 1, stops: makeRoute(doc.route.stops.map((s) => s.dept)).stops },
  }
  return withHistory(next, 'Resent from the first stop', by, at)
}

export function markPrinted(doc, by, at) {
  if (doc.status !== 'ready') return doc
  return withHistory({ ...doc, status: 'printed' }, 'Printed', by, at)
}

// Short names for the tracker: "Operations Dept" -> "Operations", the Chief's office -> "Chief".
export function shortStop(dept) {
  return dept === CHIEF_STOP ? 'Chief' : dept.replace(/ Dept$/, '')
}

const STEP_STATE = { approved: 'done', current: 'current', returned: 'returned', waiting: 'todo' }
const STEP_SUB = { approved: 'Approved', current: 'Reviewing', returned: 'Returned', waiting: 'Waiting' }
// The Chief signs rather than approves.
const CHIEF_SUB = { approved: 'Signed', current: 'For signature', returned: 'Returned', waiting: 'Signs last' }

// Steps for the horizontal tracker: sent → each stop → back to the sender to print.
export function routeSteps(doc) {
  const done = doc.status === 'ready' || doc.status === 'printed'
  return [
    { kind: 'start', label: shortStop(doc.department), sub: 'Sent', state: 'done' },
    ...doc.route.stops.map((s) => ({
      kind: 'stop',
      label: shortStop(s.dept),
      sub: (s.dept === CHIEF_STOP ? CHIEF_SUB : STEP_SUB)[s.state],
      state: STEP_STATE[s.state],
    })),
    { kind: 'end', label: 'Print', sub: doc.status === 'printed' ? 'Printed' : done ? 'Ready' : 'Back to sender', state: done ? 'done' : 'todo' },
  ]
}

// The same tracker while the sender is still choosing the path in the upload form.
export function previewSteps(sender, depts) {
  return [
    { kind: 'start', label: shortStop(sender), sub: 'You send it', state: 'done' },
    ...depts.map((d) => ({ kind: 'stop', label: shortStop(d), sub: d === CHIEF_STOP ? 'Signs' : 'Approves', state: 'todo' })),
    { kind: 'end', label: 'Print', sub: 'Back to you', state: 'todo' },
  ]
}
