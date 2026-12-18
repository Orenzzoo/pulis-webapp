// Concept B Interventions: station time, the list ranges, the old Submitted reports links, the
// departure draft and the inspector's locked actions. Fictional reports only.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createSsrServer } from './support/ssrServer.js'
import { fmtManilaWhen, manilaDayKey, manilaInputToIso, manilaTimeInput, manilaWeekStartKey } from '../src/pages/operations/utils/manilaTime.js'
import { blankForm, inRange, loginMessage } from '../src/pages/operations/utils/interventions.js'
import { interventionsSearch, opsLegacyRedirect, pickRange, reportsRedirect } from '../src/pages/operations/utils/interventionsView.js'
import { draftFor, hasUnsavedWork, isDraftDirty, markLogged, readDraft, saveDraft, saveLockKey, takeLogged } from '../src/pages/operations/utils/departureDraft.js'
import { outNowCount } from '../src/pages/operations/utils/useOpsBadges.js'
import { runLocked } from '../src/utils/actionLocks.js'
import { NAV } from '../src/pages/operations/utils/navigation.js'

// The browser running the page may not be in Manila; nothing below may depend on it.
process.env.TZ = 'UTC'

const plain = (text) => text.replace(/\s(?=[AP]M)/g, ' ')
const station = { unit: 'TEST STATION', hashtags: ['#Test'] }
const report = (extra = {}) => ({
  id: 'INT-9001', commander: 'PLt Sample', sector: '2', subSector: '', activity: 'Checkpoint', location: 'Sample Road',
  teamLeader: 'PSSg Leader', dutyGroup: '', patrollers: ['Pat One'], mobile: '', information: '', remarks: '',
  startAt: '2026-12-15T01:00:00.000Z', endAt: null, loggedBy: 'PCpl Sample', ...extra,
})

test('station dates and times follow Manila, not the browser', () => {
  // 11:30 PM UTC on Dec 14 is 7:30 AM on Dec 15 at the station.
  const at = new Date('2026-12-14T23:30:00Z')
  assert.equal(manilaDayKey(at), '2026-12-15')
  assert.equal(manilaTimeInput(at), '07:30')
  assert.equal(manilaInputToIso('2026-12-15', '07:30'), '2026-12-14T23:30:00.000Z')
  assert.equal(manilaWeekStartKey(new Date('2026-12-20T15:00:00Z')), '2026-12-14') // Sunday night -> Monday the 14th
  assert.equal(manilaWeekStartKey(new Date('2026-12-20T16:30:00Z')), '2026-12-21') // already Monday in Manila
  const now = new Date('2026-12-15T06:00:00Z')
  assert.equal(plain(fmtManilaWhen('2026-12-15T01:05:00Z', now)), 'Today 9:05 AM')
  assert.equal(plain(fmtManilaWhen('2026-12-14T12:00:00Z', now)), 'Yesterday 8:00 PM')
  assert.match(plain(fmtManilaWhen('2026-12-09T00:00:00Z', now)), /^Dec 9, 8:00 AM$/)
})

test('a new form starts on the station date, and the report prints station time', () => {
  assert.equal(blankForm('PLt Sample').date, manilaDayKey())
  const text = plain(loginMessage(report(), station))
  assert.match(text, /at about 09:00 AM of December 15, 2026/)
})

test('Today and This week roll over at Manila midnight', () => {
  const now = new Date('2026-12-15T02:00:00Z') // 10 AM Tuesday at the station
  const lateLastNight = report({ startAt: '2026-12-14T15:30:00Z', endAt: '2026-12-14T15:50:00Z' }) // 11:30-11:50 PM Monday
  const overnight = report({ startAt: '2026-12-14T15:30:00Z', endAt: '2026-12-14T16:30:00Z' }) // back at 12:30 AM Tuesday
  const lastWeek = report({ startAt: '2026-12-13T15:00:00Z', endAt: '2026-12-13T15:30:00Z' }) // Sunday night
  assert.equal(inRange(lateLastNight, 'today', now), false)
  assert.equal(inRange(overnight, 'today', now), true)
  assert.equal(inRange(lateLastNight, 'week', now), true)
  assert.equal(inRange(lastWeek, 'week', now), false)
  assert.equal(inRange(report(), 'out', now), true)
  assert.equal(inRange(lastWeek, 'out', now), false)
  assert.equal(inRange(lastWeek, 'all', now), true)
})

test('the page opens on Out now; a link to a team that is back opens All', () => {
  assert.equal(pickRange(null, null), 'out')
  assert.equal(pickRange('week', null), 'week')
  assert.equal(pickRange('nonsense', report()), 'out')
  assert.equal(pickRange(null, report({ endAt: '2026-12-15T03:00:00Z' })), 'all')
})

test('old Submitted reports links open Interventions, legacy Workspace ones too', () => {
  assert.deepEqual(reportsRedirect({ pathname: '/operations/reports', search: '?id=INT-0144' }), { pathname: '/operations', search: '?id=INT-0144&range=all', hash: '' })
  assert.deepEqual(reportsRedirect({ pathname: '/operations/reports/', search: '' }), { pathname: '/operations', search: '?range=all', hash: '' })
  assert.deepEqual(
    reportsRedirect({ pathname: '/operations/reports', search: '?from=chat&tag=a&tag=b&id=INT-0144', hash: '#report' }),
    { pathname: '/operations', search: '?from=chat&tag=a&tag=b&id=INT-0144&range=all', hash: '#report' },
    'other parameters, repeated ones and the hash survive',
  )
  assert.deepEqual(reportsRedirect({ pathname: '/operations/reports', search: '?layout=workspace&id=INT-0144&layout=workspace', hash: '#r' }),
    { pathname: '/operations', search: '?id=INT-0144&range=all', hash: '#r' })
  assert.equal(reportsRedirect({ pathname: '/operations', search: '' }), null)
})

test('Operations has no Workspace: every legacy Workspace link opens the same Concept B page', () => {
  const go = (url) => { const u = new URL(url, 'http://x'); return opsLegacyRedirect({ pathname: u.pathname, search: u.search, hash: u.hash }) }
  assert.deepEqual(go('/operations?layout=workspace&range=today&id=INT-0144#top'), { pathname: '/operations', search: 'range=today&id=INT-0144', hash: '#top' })
  assert.deepEqual(go('/operations/documents?view=approvals&layout=workspace&tag=a&tag=b'), { pathname: '/operations/documents', search: 'view=approvals&tag=a&tag=b', hash: '' })
  assert.deepEqual(go('/operations/messages?layout=workspace&from=workspace'), { pathname: '/operations/messages', search: 'from=workspace', hash: '' })
  assert.deepEqual(go('/Operations/Reports/?layout=workspace'), { pathname: '/operations', search: '?range=all', hash: '' })
  assert.equal(go('/operations?range=week&id=INT-0144'), null)
  assert.equal(go('/operations/schedule'), null)
})

test('the retired Operations Workspace files are gone and nothing in the sidebar points at them', () => {
  const dir = new URL('../src/pages/operations/', import.meta.url)
  for (const file of ['InterventionsPage.jsx', 'ReportsPage.jsx', 'WorkspaceReports.css', 'OperationsHome.jsx', 'components/InterventionForm.jsx',
    'components/InterventionModal.jsx', 'components/InterventionDetail.jsx', 'components/ReportDetails.jsx', 'components/WorkspaceReports.jsx']) {
    assert.equal(existsSync(new URL(file, dir)), false, file)
  }
  // The Interventions module keeps its own styles; the Workspace ones went with the PCR Workspace.
  assert.equal(existsSync(new URL('Interventions.css', dir)), true)
  assert.equal(existsSync(new URL('WorkspaceOperations.css', dir)), false)
  assert.equal(NAV.some((n) => n.to === '/operations/reports'), false)
})

test('opening a team, the form or another tab changes only the page\'s own parameters', () => {
  const params = new URLSearchParams('from=chat&tag=a&tag=b&range=week&id=INT-1')
  assert.equal(interventionsSearch(params, { range: 'week', id: 'INT-2' }), '?from=chat&tag=a&tag=b&range=week&id=INT-2')
  assert.equal(interventionsSearch(params, { range: 'out', compose: true }), '?from=chat&tag=a&tag=b&new=1')
  assert.equal(interventionsSearch(params, { range: 'all' }), '?from=chat&tag=a&tag=b&range=all')
  assert.equal(interventionsSearch(new URLSearchParams('id=INT-1'), { range: 'out' }), '')
})

test('Operations has one Interventions item in the sidebar, with the teams-out badge', () => {
  const reports = NAV.filter((n) => n.group === 'Reports')
  assert.deepEqual(reports.map((n) => [n.label, n.to, n.badge, n.badgeLabel]), [['Interventions', '/operations', 'interventions', 'out now']])
})

test('the badge counts every team out now, whatever the page is filtered to', () => {
  const back = report({ id: 'INT-9002', endAt: '2026-12-15T03:00:00Z' })
  assert.equal(outNowCount([report(), report({ id: 'INT-9003', sector: '5' }), back]), 2)
  assert.equal(outNowCount([back]), 0)
})

test('the departure draft belongs to one account and survives until it is logged', () => {
  const form = { ...blankForm('PLt Sample'), location: 'Sample Road' }
  saveDraft('U-1', form, 'Pat Half')
  assert.equal(draftFor(readDraft(), 'U-1').form.location, 'Sample Road')
  assert.equal(draftFor(readDraft(), 'U-2').form, null, 'another account starts clean')
  markLogged('U-1', report())
  assert.equal(draftFor(readDraft(), 'U-1').form, null)
  assert.equal(takeLogged('U-2'), null)
  assert.equal(takeLogged('U-1').id, 'INT-9001')
  assert.equal(takeLogged('U-1'), null, 'shown once')
})

test('a save that finishes after another account signed in leaves that account\'s draft alone', () => {
  saveDraft('U-3', { ...blankForm('PLt Sample'), location: 'Road A' })
  saveDraft('U-4', { ...blankForm('PLt Other'), location: 'Road B' })
  markLogged('U-3', report({ id: 'INT-9010' }))
  assert.equal(draftFor(readDraft(), 'U-4').form.location, 'Road B')
  assert.equal(draftFor(readDraft(), 'U-4').logged, null)
  assert.equal(takeLogged('U-4'), null)
  assert.equal(takeLogged('U-3').id, 'INT-9010')
})

test('the reload warning covers any account\'s typed draft or running save, on any page', () => {
  const idle = () => null
  const blank = { form: blankForm('PLt Sample'), patrollerInput: '', logged: null }
  assert.equal(hasUnsavedWork({ A: blank }, idle), false)
  assert.equal(hasUnsavedWork({ A: blank, B: { ...blank, patrollerInput: 'Pat Half' } }, idle), true)
  assert.equal(hasUnsavedWork({ A: { ...blank, form: null } }, (key) => (key === saveLockKey('A') ? 'log' : null)), true)
})

test('a draft counts as typed only when the user typed something', () => {
  const blank = blankForm('PLt Sample')
  assert.equal(isDraftDirty(null), false)
  assert.equal(isDraftDirty(blank), false, 'the prefilled date, time and supervisor do not count')
  assert.equal(isDraftDirty({ ...blank, time: '01:00' }), false)
  assert.equal(isDraftDirty({ ...blank, sector: '3' }), true)
  assert.equal(isDraftDirty({ ...blank, patrollers: ['Pat One'] }), true)
  assert.equal(isDraftDirty(blank, 'Pat Half'), true, 'a name typed but not added counts')
})

// ---------- Rendered panels ----------
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
const load = (path) => vite.ssrLoadModule(path).then((mod) => mod.default ?? mod)
before(async () => {
  vite = await createSsrServer(root)
})
after(() => vite?.close())
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const now = new Date('2026-12-15T02:00:00Z')

test('Operations records a return from the team panel; the Chief only reads it', async () => {
  const Inspector = await load('/src/pages/operations/components/InterventionInspector.jsx')
  const props = { item: report(), station, now, onReturn() {}, onClose() {} }
  assert.match(text(renderToStaticMarkup(h(Inspector, props))), /Record team return/)
  const chief = text(renderToStaticMarkup(h(Inspector, { ...props, readOnly: true })))
  assert.doesNotMatch(chief, /Record team return/)
  assert.match(chief, /Log-in report for the group chat/)
})

test('a return still saving shows as saving after the panel is reopened', async () => {
  const locks = await vite.ssrLoadModule('/src/utils/actionLocks.js')
  const Inspector = await load('/src/pages/operations/components/InterventionInspector.jsx')
  let release
  const held = locks.runLocked('intervention:INT-9001', 'return', () => new Promise((resolve) => { release = resolve }))
  const html = renderToStaticMarkup(h(Inspector, { item: report(), station, now, onReturn() {}, onClose() {} }))
  assert.match(html, /<button[^>]*disabled=""[^>]*>.*Saving return…<\/button>/)
  release()
  await held
})

test('a team that is back offers both reports, the log-out report first', async () => {
  const Inspector = await load('/src/pages/operations/components/InterventionInspector.jsx')
  const back = report({ endAt: '2026-12-15T03:15:00Z', remarks: 'No untoward incident.' })
  const html = text(renderToStaticMarkup(h(Inspector, { item: back, station, now, onReturn() {}, onClose() {} })))
  assert.match(html, /Log-out report for the group chat/)
  assert.match(plain(html), /concluded the activity \(2 hr 15 min\)/)
  assert.doesNotMatch(html, /Record team return/)
})

test('the departure form keeps a failed save visible and blocks a second submit while saving', async () => {
  const DepartureForm = await load('/src/pages/operations/components/DepartureForm.jsx')
  const props = {
    form: blankForm('PLt Sample'), patrollerInput: '', update() {}, onPatrollerInput() {}, sectors: ['1', '2'],
    activities: ['Checkpoint', 'Other'], roster: [], station, onAddSector() {}, onSubmit() {}, onClear() {}, onClose() {},
  }
  const failed = text(renderToStaticMarkup(h(DepartureForm, { ...props, busy: false, error: 'Network error. The report was not saved.' })))
  assert.match(failed, /Network error\. The report was not saved\./)
  const saving = renderToStaticMarkup(h(DepartureForm, { ...props, busy: true, error: '' }))
  assert.match(saving, /<button type="submit"[^>]*disabled=""[^>]*>Logging…<\/button>/)
})

// Every Operations save goes through this lock: a double click or a reopened panel is a no-op.
test('the shared lock skips a second run on the same key', async () => {
  let release
  const first = runLocked('departure:test', 'log', () => new Promise((resolve) => { release = resolve }))
  assert.deepEqual(await runLocked('departure:test', 'log', async () => {}), { ok: false, skipped: true })
  release()
  assert.deepEqual(await first, { ok: true })
})

test('the sidebar names the Interventions count as teams out now, other counts as unread', async () => {
  const ShellNavigation = await load('/src/components/ShellNavigation.jsx')
  const nav = [NAV[0], NAV.find((n) => n.badge === 'messages')]
  const html = renderToStaticMarkup(h(MemoryRouter, null, h(ShellNavigation, {
    nav, department: 'Operations Dept', unread: { interventions: 2, messages: 3 }, drawerOpen: false, onClose() {}, onNavigateTab() {},
  })))
  assert.match(html, /aria-label="2 out now"/)
  assert.match(html, /aria-label="3 unread"/)
})
