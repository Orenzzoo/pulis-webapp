// Render tests for the Admin Home and the Chief's "Needs attention" table. The JSX is loaded
// through Vite's SSR loader and rendered to HTML, so these check what a person actually sees
// (text, links, pills), not source strings. The browser is pretended to be in Los Angeles: what
// renders must still follow the station's Asia/Manila clock.
process.env.TZ = 'America/Los_Angeles'

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
const load = (path) => vite.ssrLoadModule(path).then((mod) => mod.default ?? mod)

before(async () => {
  vite = await createServer({ root, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } })
})
after(() => vite?.close())

const render = (element, path = '/admin') => renderToStaticMarkup(h(MemoryRouter, { initialEntries: [path] }, element))
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'))

// Manila is UTC+8 with no daylight saving, so a Manila wall time is easy to build.
const manila = (key, hh, mm = 0) => new Date(`${key}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+08:00`)

const shifts = [
  { id: 'alpha', name: 'Batch Alpha', start: 6, end: 14 },
  { id: 'charlie', name: 'Batch Charlie', start: 22, end: 6 },
]
const schedules = [{
  id: 's1', start: '2026-12-01', end: '2026-12-31', shifts,
  days: {
    '2026-12-14': { alpha: ['a1'], charlie: ['n1', 'n2', 'n4'] },
    '2026-12-15': { alpha: ['a1', 'n2'], charlie: ['n3'] },
  },
}]
const mark = (status) => ({ status })
const attendance = {
  '2026-12-14': { a1: mark('on-duty'), n1: mark('on-duty'), n2: mark('on-duty'), n4: mark('absent') },
  '2026-12-15': { a1: mark('on-duty'), n3: mark('absent') },
}

// ---------- Personnel summary ----------

test('summary shows on-duty-now as its own number, with no ratio or meter', async () => {
  const HomeSummary = await load('/src/pages/admin/components/HomeSummary.jsx')
  const html = render(h(HomeSummary, { rosterSize: 40, shiftCount: 3, onDutyNow: 2, rollCall: { 'not-marked': 30, absent: 4, awol: 0, 'on-duty': 6 } }))
  const shown = text(html)
  assert.match(shown, /On duty now 2 On shifts running now/)
  assert.doesNotMatch(shown, /\bof \d+ marked\b/, 'no "x of y marked today" ratio')
  assert.doesNotMatch(html, /home-meter|role="progressbar"|<progress/, 'no progress meter')
  // Roll-call tiles keep today's totals.
  assert.match(shown, /Not marked 30/)
  assert.match(shown, /Absent 4 10% of roster/)
})

// ---------- Overnight shifts ----------

test('at 3 AM the selected batch is last night’s, and its counts and links use that duty date', async () => {
  const HomeDutySchedule = await load('/src/pages/admin/components/HomeDutySchedule.jsx')
  const html = render(h(HomeDutySchedule, { schedules, attendance, now: manila('2026-12-15', 3) }))
  const shown = text(html)
  assert.match(shown, /Batch Charlie \(from last night\) on shift/)
  // Last night's Charlie: n1, n2 on duty, n4 absent. Tonight's Charlie (n3) is not mixed in.
  assert.match(shown, /Batch Charlie Mon, Dec 14 duty 3 personnel 2 on duty 0 not marked 1 absent 0 AWOL/)
  const links = hrefs(html)
  assert.ok(links.includes('/admin/attendance?date=2026-12-14&batch=charlie'), links.join(' '))
  assert.ok(links.includes('/admin/schedule?id=s1&day=2026-12-14&date=2026-12-14&shift=charlie'), links.join(' '))
})

test('in the afternoon the batches are today’s, with today’s date in the links', async () => {
  const HomeDutySchedule = await load('/src/pages/admin/components/HomeDutySchedule.jsx')
  const html = render(h(HomeDutySchedule, { schedules, attendance, now: manila('2026-12-15', 10) }))
  const shown = text(html)
  assert.doesNotMatch(shown, /from last night|Dec 14 duty/)
  assert.match(shown, /Batch Alpha 2 personnel 1 on duty 1 not marked 0 absent/)
  assert.ok(hrefs(html).includes('/admin/attendance?date=2026-12-15&batch=alpha'))
})

// ---------- Prioritized requests ----------

const NOW = manila('2026-12-15', 10)
const req = (id, due, extra = {}) => ({ id, title: 'Request ' + id, department: 'PCR Dept', requester: 'Mock User', to: 'Admin Dept', due: due.toISOString(), status: 'pending', urgent: false, ...extra })
const eight = [
  req('late', manila('2026-12-14', 16)),
  ...Array.from({ length: 7 }, (_, i) => req('r' + i, manila('2026-12-16', 9 + i))),
]

test('requests panel shows the first page, a count and how many more there are', async () => {
  const AdminHomeRequests = await load('/src/pages/admin/components/AdminHomeRequests.jsx')
  const html = render(h(AdminHomeRequests, { requests: eight, now: NOW, requestsPath: '/admin/documents?view=requests' }))
  assert.equal((html.match(/<li>/g) ?? []).length, 6)
  assert.match(text(html), /Showing 6 of 8 Show 2 more/)
  assert.match(text(html), /Overdue · Yesterday/)
})

test('"Show more" reveals the next page and points focus at its first new request', async () => {
  const { nextPage, PAGE_SIZE } = await import('../src/pages/admin/utils/homeRequests.js')
  assert.deepEqual(nextPage(PAGE_SIZE, 8), { limit: PAGE_SIZE * 2, focusIndex: PAGE_SIZE, revealed: 2 })
  assert.deepEqual(nextPage(PAGE_SIZE, 20), { limit: PAGE_SIZE * 2, focusIndex: PAGE_SIZE, revealed: PAGE_SIZE })
})

// ---------- Chief: Needs attention ----------

test('Chief due pills and ranking follow Manila, not the browser’s day', async () => {
  const AttentionTable = await load('/src/pages/admin/components/AttentionTable.jsx')
  const { needsAttention } = await load('/src/pages/admin/utils/attention.js')
  // 7:30 AM Dec 16 in Manila is still Dec 15 in Los Angeles.
  const now = manila('2026-12-16', 7, 30)
  const requests = [
    req('later', manila('2026-12-18', 9)),
    req('today', manila('2026-12-16', 15)),
    req('late', manila('2026-12-16', 7)),
  ]
  const rows = needsAttention(requests, [], now)
  assert.deepEqual(rows.map((row) => row.item.id), ['late', 'today', 'later'])
  const html = render(h(AttentionTable, { rows, now, onOpenRequest: () => {} }), '/chief')
  assert.match(html, /tag tag--danger">Overdue · Today, 7:00/)
  assert.match(html, /tag tag--warn">Today, 3:00/)
  assert.match(html, /attention__muted">Dec 18/)
})

// ---------- Whole page ----------

test('the page header reads in the same order it is tabbed: attendance, walk-in; no workspace link', async () => {
  const AdminDashboard = await load('/src/pages/admin/AdminDashboard.jsx')
  const { AdminStoreContext } = await load('/src/pages/admin/store/context.js')
  const store = { schedules, attendance, personnel: [], requests: eight, issues: [], documents: [], department: 'Admin Dept' }
  const html = render(h(AdminStoreContext.Provider, { value: store }, h(AdminDashboard)))
  const header = html.slice(html.indexOf('class="home-actions"'), html.indexOf('</header>'))
  const links = [...header.matchAll(/<a\b[^>]*>(.*?)<\/a>/g)].map((m) => text(m[1]).trim())
  assert.deepEqual(links, ['Take attendance', 'Log walk-in request'])
  assert.doesNotMatch(html, /workspace view/i)
  assert.doesNotMatch(html, /home-meter/)
})

// ---------- Consecutive schedules that reuse a batch id ----------

// Schedule A ends Dec 14 with Charlie 10 PM–6 AM. Schedule B starts Dec 15 and reuses the id
// "charlie" with other hours (8 PM–4 AM) and other people.
const handover = [
  {
    id: 'A', start: '2026-12-01', end: '2026-12-14',
    shifts: [{ id: 'alpha', name: 'Batch Alpha', start: 6, end: 14 }, { id: 'charlie', name: 'Batch Charlie', start: 22, end: 6 }],
    days: { '2026-12-14': { alpha: ['a1'], charlie: ['n1', 'n2', 'n4'] } },
  },
  {
    id: 'B', start: '2026-12-15', end: '2026-12-31',
    shifts: [{ id: 'alpha', name: 'Batch Alpha', start: 7, end: 15 }, { id: 'charlie', name: 'Batch Charlie', start: 20, end: 4 }],
    days: { '2026-12-15': { alpha: ['a1', 'n2'], charlie: ['n3', 'n5'] } },
  },
]
const handoverAttendance = {
  '2026-12-14': { n1: mark('on-duty'), n2: mark('on-duty'), n4: mark('absent') },
  '2026-12-15': { n2: mark('on-duty'), n3: mark('absent') },
}
const renderHandover = async (now) => {
  const HomeDutySchedule = await load('/src/pages/admin/components/HomeDutySchedule.jsx')
  const html = render(h(HomeDutySchedule, { schedules: handover, attendance: handoverAttendance, now }))
  return { html, shown: text(html), links: hrefs(html) }
}

test('across a schedule change, last night’s batch keeps its own hours, roster, counts and links', async () => {
  const { shown, links } = await renderHandover(manila('2026-12-15', 3))
  // Timeline row: schedule A's hours and crew, not schedule B's 8 PM–4 AM with 2 people.
  assert.match(shown, /Batch Charlie 10PM – 6AM · 3/)
  assert.doesNotMatch(shown, /8PM – 4AM/)
  assert.match(shown, /Batch Charlie Mon, Dec 14 duty 3 personnel 2 on duty 0 not marked 1 absent 0 AWOL/)
  assert.ok(links.includes('/admin/attendance?date=2026-12-14&batch=charlie'))
  assert.ok(links.includes('/admin/schedule?id=A&day=2026-12-14&date=2026-12-14&shift=charlie'))
})

test('last night’s batch stays on until its own end, even after today’s copy of it would have ended', async () => {
  // 5 AM: schedule B's Charlie would end at 4 AM, but last night's (schedule A) runs to 6 AM.
  const { shown, links } = await renderHandover(manila('2026-12-15', 5))
  assert.match(shown, /Batch Charlie \(from last night\) on shift/)
  assert.match(shown, /Batch Charlie 10PM – 6AM · 3/)
  assert.ok(links.includes('/admin/attendance?date=2026-12-14&batch=charlie'))
})

test('when last night’s batch ends, the row switches to today’s hours, roster and date', async () => {
  const { shown, links } = await renderHandover(manila('2026-12-15', 6))
  assert.doesNotMatch(shown, /from last night|Dec 14 duty|10PM – 6AM/)
  assert.match(shown, /Batch Charlie 8PM – 4AM · 2/)
  assert.match(shown, /Batch Alpha 7AM – 3PM · 2/)
  assert.ok(links.includes('/admin/attendance?date=2026-12-15&batch=alpha'))
})

test('"View shift" for last night’s batch opens last night’s period, day and crew on the schedule page', async () => {
  const { links } = await renderHandover(manila('2026-12-15', 3))
  const viewShift = links.find((href) => href.startsWith('/admin/schedule?'))
  assert.equal(viewShift, '/admin/schedule?id=A&day=2026-12-14&date=2026-12-14&shift=charlie')

  const SchedulePage = await load('/src/pages/schedule/SchedulePage.jsx')
  const { ScheduleContext } = await load('/src/schedule/context.js')
  const person = (id, name) => ({ id, name, rank: 'PCpl', unit: 'Mock Unit' })
  const schedule = { schedules: handover, personnel: ['a1', 'n1', 'n2', 'n3', 'n4', 'n5'].map((id) => person(id, 'Mock ' + id.toUpperCase())), defaultShifts: [] }
  const html = render(h(ScheduleContext.Provider, { value: schedule }, h(SchedulePage)), viewShift)
  const dialog = text(html.slice(html.lastIndexOf('role="dialog"')))
  // Schedule A's Charlie (10 PM–6 AM) with last night's crew, not schedule B's.
  assert.match(dialog, /10PM/)
  for (const id of ['N1', 'N2', 'N4']) assert.match(dialog, new RegExp('Mock ' + id))
  assert.doesNotMatch(dialog, /Mock N3|Mock N5/)
})

test('a failed attendance load is shown on the Home instead of silent zeros', async () => {
  const AdminDashboard = await load('/src/pages/admin/AdminDashboard.jsx')
  const { AdminStoreContext } = await load('/src/pages/admin/store/context.js')
  const store = { schedules, attendance: {}, attendanceError: 'Network error.', personnel: [], requests: [], issues: [], documents: [], department: 'Admin Dept' }
  const html = render(h(AdminStoreContext.Provider, { value: store }, h(AdminDashboard)))
  assert.match(html, /role="alert">Attendance couldn&#x27;t be loaded, so the counts below may be out of date\. Network error\./)
  const ok = render(h(AdminStoreContext.Provider, { value: { ...store, attendanceError: '' } }, h(AdminDashboard)))
  assert.doesNotMatch(ok, /couldn&#x27;t be loaded/)
})
