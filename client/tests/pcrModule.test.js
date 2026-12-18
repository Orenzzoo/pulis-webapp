// Concept B PCR: the per-account draft, the submit lock, legacy links, the Submitted reports URL,
// the frozen group-chat text and the rendered form, list and inspector. Fictional reports only.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createSsrServer } from './support/ssrServer.js'
import { blankActivity, blankReport, reportText } from '../src/pages/pcr/utils/reports.js'
import {
  draftFor, freshDraft, hasUnsavedWork, isDirty, markSubmitted, readDraft, saveDraft, submitLockKey,
} from '../src/pages/pcr/utils/pcrDraft.js'
import { pcrLegacyRedirect, pickRange, reportOnDate, reportsSearch } from '../src/pages/pcr/utils/pcrView.js'
import { runLocked } from '../src/utils/actionLocks.js'

const station = { unit: 'TEST STATION', hashtags: ['#TestStation', '#Tag:Long'] }
const report = (extra = {}) => ({
  id: 'PCR-9001', date: '2026-12-16', preparedBy: 'PCpl Sample', notedBy: 'PLt Chief', submittedAt: '2026-12-16T09:00:00.000Z',
  activities: [{ time: '', type: 'Seminar', topic: 'Online safety', venue: 'Sample School', participants: '40 students',
    personnel: ['Pat One', 'Pat Two'], details: 'Talk and Q&A' }],
  ...extra,
})
const typed = (draft, patch) => ({ ...draft, form: { ...draft.form, activities: [{ ...blankActivity(), ...patch }] } })

// ---------- Draft ----------
test('a draft belongs to one account; prefilled values alone are not unsaved work', () => {
  const start = freshDraft(blankReport('PCpl Sample', 'PLt Chief'))
  assert.equal(isDirty(start), false)
  saveDraft('P-1', typed(start, { topic: 'Online safety' }))
  assert.equal(isDirty(draftFor(readDraft(), 'P-1')), true)
  assert.equal(draftFor(readDraft(), 'P-2'), null, 'another account starts clean')
  assert.equal(isDirty(typed(start, { personnelInput: 'Pat Half' })), true, 'a name typed but not added counts')
  assert.equal(isDirty({ ...start, form: { ...start.form, notedBy: 'Someone else' } }), true)
})

test('a submit that finishes resets only its own account and keeps the confirmation', () => {
  saveDraft('P-3', typed(freshDraft(blankReport('A')), { topic: 'A' }))
  saveDraft('P-4', typed(freshDraft(blankReport('B')), { topic: 'B' }))
  markSubmitted('P-3', report({ id: 'PCR-9010' }), blankReport('A', 'PLt Chief'))
  const mine = draftFor(readDraft(), 'P-3')
  assert.equal(mine.sent.id, 'PCR-9010')
  assert.equal(isDirty(mine), false)
  assert.equal(mine.form.notedBy, 'PLt Chief', 'the sign-off carries over')
  assert.equal(draftFor(readDraft(), 'P-4').form.activities[0].topic, 'B')
  assert.equal(draftFor(readDraft(), 'P-4').sent, null)
})

test('the reload warning covers any account\'s typed draft or running submit', () => {
  const idle = () => null
  const blank = freshDraft(blankReport('A'))
  assert.equal(hasUnsavedWork({ A: blank }, idle), false)
  assert.equal(hasUnsavedWork({ A: blank, B: typed(blank, { venue: 'Hall' }) }, idle), true)
  assert.equal(hasUnsavedWork({ A: blank }, (key) => (key === submitLockKey('A') ? 'submit' : null)), true)
})

test('a second submit while the first is running is skipped, and a failure is reported, not thrown', async () => {
  let release
  const first = runLocked(submitLockKey('P-5'), 'submit', () => new Promise((resolve) => { release = resolve }))
  assert.deepEqual(await runLocked(submitLockKey('P-5'), 'submit', async () => {}), { ok: false, skipped: true })
  release()
  assert.deepEqual(await first, { ok: true })
  const failed = await runLocked(submitLockKey('P-5'), 'submit', async () => { throw new Error('Network error.') })
  assert.equal(failed.ok, false)
  assert.match(failed.error, /Network error/)
})

// ---------- Links ----------
test('legacy PCR links land on the Concept B page, every other parameter and the hash kept', () => {
  const go = (url) => { const u = new URL(url, 'http://x'); return pcrLegacyRedirect({ pathname: u.pathname, search: u.search, hash: u.hash }) }
  assert.deepEqual(go('/pcr?layout=workspace'), { pathname: '/pcr', search: '', hash: '' })
  assert.deepEqual(go('/pcr/reports?layout=workspace&id=PCR-0026&tag=a&tag=b#top'), { pathname: '/pcr/reports', search: 'id=PCR-0026&tag=a&tag=b', hash: '#top' })
  assert.deepEqual(go('/pcr/documents?view=approvals&layout=workspace'), { pathname: '/pcr/documents', search: 'view=approvals', hash: '' })
  assert.deepEqual(go('/pcr/messages?layout=workspace&from=workspace'), { pathname: '/pcr/messages', search: 'from=workspace', hash: '' })
  // A report opened from the old Recent reports list opens in Submitted reports.
  assert.deepEqual(go('/pcr?id=PCR-0026'), { pathname: '/pcr/reports', search: '?id=PCR-0026', hash: '' })
  assert.deepEqual(go('/PCR/?layout=workspace&id=PCR-0026#r'), { pathname: '/pcr/reports', search: '?id=PCR-0026', hash: '#r' })
  assert.equal(go('/pcr'), null)
  assert.equal(go('/pcr/reports?id=PCR-0026'), null)
})

test('the Submitted reports address changes only its own parameters', () => {
  const params = new URLSearchParams('from=chat&tag=a&tag=b&range=week&id=PCR-1')
  assert.equal(reportsSearch(params, { range: 'week', id: 'PCR-2' }), '?from=chat&tag=a&tag=b&range=week&id=PCR-2')
  assert.equal(reportsSearch(params, { range: 'all' }), '?from=chat&tag=a&tag=b')
  assert.equal(reportsSearch(new URLSearchParams('id=PCR-1'), { range: 'all' }), '')
  assert.equal(pickRange(null), 'all', 'old links without a range open All, as before')
  assert.equal(pickRange('month'), 'month')
  assert.equal(pickRange('nonsense'), 'all')
})

test('a report already on the chosen date is found, newest first', () => {
  const reports = [report({ id: 'PCR-1', submittedAt: '2026-12-16T01:00:00Z' }), report({ id: 'PCR-2', submittedAt: '2026-12-16T05:00:00Z' })]
  assert.equal(reportOnDate(reports, '2026-12-16').id, 'PCR-2')
  assert.equal(reportOnDate(reports, '2026-12-17'), null)
  assert.equal(reportOnDate(reports, ''), null)
})

// ---------- The group-chat text is frozen ----------
test('the group-chat report keeps its exact format and hashtags', () => {
  const expected = [
    'PCR DAILY ACTIVITY REPORT', 'TEST STATION', 'December 16, 2026', '',
    '1. Seminar – Online safety', '   Venue: Sample School', '   Participants: 40 students',
    '   Personnel: Pat One, Pat Two', '   Details: Talk and Q&A', '',
    'Prepared by:', 'PCpl Sample', 'PCR Dept', '', 'Noted by:', 'PLt Chief', '',
    'For info and reference.', '', '#TestStation', '#Tag:Long',
  ].join('\n')
  assert.equal(reportText(report(), station), expected)
})

// ---------- Rendered ----------
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
const load = (path) => vite.ssrLoadModule(path).then((mod) => mod.default ?? mod)
before(async () => {
  vite = await createSsrServer(root)
})
after(() => vite?.close())
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

function formProps(extra = {}) {
  return {
    draft: freshDraft(blankReport('PCpl Sample', 'PLt Chief')), change() {}, types: ['Seminar', 'Other'], roster: ['Pat One'],
    reports: [], busy: false, error: '', dirty: false, onSubmit() {}, onClear() {}, onEdit() {}, ...extra,
  }
}

test('every activity field is in the form, collapsed activities included', async () => {
  const ReportForm = await load('/src/pages/pcr/components/ReportForm.jsx')
  const base = freshDraft(blankReport('PCpl Sample'))
  const two = {
    ...base,
    form: { ...base.form, activities: [{ ...blankActivity(), type: 'Seminar', topic: 'One' }, blankActivity()] },
    rows: [{ key: 0, collapsed: true }, { key: 1, collapsed: false }],
  }
  const html = renderToStaticMarkup(h(ReportForm, formProps({ draft: two })))
  for (const label of ['Type of activity', 'Time', 'Topic / title', 'Venue / barangay', 'Participants', 'Personnel involved', 'Details']) {
    assert.equal(html.split(label).length - 1, 2, `${label} in both activities`)
  }
  assert.match(text(html), /Seminar – One/, 'the collapsed one shows its summary')
  assert.match(html, /aria-label="Remove activity 1"/)
  assert.match(html, /placeholder="e.g. Brgy. Kaypian hall"/)
})

test('a running submit locks the form; a failed one keeps the draft and says so', async () => {
  const ReportForm = await load('/src/pages/pcr/components/ReportForm.jsx')
  const busy = renderToStaticMarkup(h(ReportForm, formProps({ busy: true })))
  assert.match(busy, /<fieldset class="pcrx-form__fields" disabled="">/)
  assert.match(busy, /<button type="submit"[^>]*disabled=""[^>]*>Submitting…<\/button>/)
  const failed = text(renderToStaticMarkup(h(ReportForm, formProps({ error: 'Network error.' }))))
  assert.match(failed, /Network error\. Your draft is kept; try again\./)
})

test('the form notes, without blocking, a report already on the chosen date', async () => {
  const ReportForm = await load('/src/pages/pcr/components/ReportForm.jsx')
  const draft = freshDraft({ ...blankReport('PCpl Sample'), date: '2026-12-16' })
  const html = text(renderToStaticMarkup(h(ReportForm, formProps({ draft, reports: [report()] }))))
  assert.match(html, /PCR-9001 already covers December 16, 2026\. You can still submit another report for this date\./)
})

test('the draft preview has no Copy; a submitted report does', async () => {
  const MessageBox = await load('/src/components/MessageBox.jsx')
  const draft = renderToStaticMarkup(h(MessageBox, { title: 'Group-chat preview', text: 'x', workspace: true, draft: true, copyable: false }))
  assert.doesNotMatch(draft, />Copy</)
  const sent = renderToStaticMarkup(h(MessageBox, { title: 'Daily report', text: 'x', workspace: true }))
  assert.match(sent, />Copy</)
})

test('the inspector shows the activities and the exact report to copy', async () => {
  const ReportInspector = await load('/src/pages/pcr/components/ReportInspector.jsx')
  const html = renderToStaticMarkup(h(ReportInspector, { report: report(), station, onClose() {} }))
  assert.match(text(html), /Seminar – Online safety/)
  assert.match(html, /aria-label="Copy group-chat report"/)
  assert.ok(html.includes('#Tag:<wbr/>Long'), 'the long hashtag may break after its colon on screen')
})

async function renderReports(props, url = '/pcr/reports') {
  const ReportsModule = await load('/src/pages/pcr/ReportsModule.jsx')
  const { PcrStoreContext } = await vite.ssrLoadModule('/src/pages/pcr/store/context.js')
  const { SessionContext } = await vite.ssrLoadModule('/src/session/context.js')
  const store = { reports: [report(), report({ id: 'PCR-9002', date: '2026-12-15' })], activityTypes: ['Seminar', 'Other'], station, roster: [], ...props.store }
  return renderToStaticMarkup(h(SessionContext.Provider, { value: { account: { id: 'U-PCR', username: 'pcr.staff' } } },
    h(PcrStoreContext.Provider, { value: store }, h(MemoryRouter, { initialEntries: [url] }, h(ReportsModule, props.module)))))
}

test('PCR gets New report; the Chief gets the same list, view only', async () => {
  const pcr = text(await renderReports({ module: {} }))
  assert.match(pcr, /Submitted reports/)
  assert.match(pcr, /New report/)
  assert.match(pcr, /2 reports, 2 activities/)
  const chief = text(await renderReports({ module: { readOnly: true } }, '/chief/pcr'))
  assert.match(chief, /PCR reports/)
  assert.match(chief, /View only/)
  assert.doesNotMatch(chief, /New report|Continue draft/)
})

test('a link to a report opens it; a link to a missing one says so; loading is not "no reports"', async () => {
  const open = text(await renderReports({ module: {} }, '/pcr/reports?id=PCR-9002'))
  assert.match(open, /December 15, 2026/)
  assert.match(open, /Group-chat report/)
  const missing = text(await renderReports({ module: {} }, '/pcr/reports?id=PCR-0404'))
  assert.match(missing, /Report PCR-0404 was not found/)
  const loading = text(await renderReports({ module: {}, store: { reports: [], loading: true } }, '/pcr/reports?id=PCR-0404'))
  assert.match(loading, /Loading reports…/)
  assert.doesNotMatch(loading, /was not found|No reports submitted yet/)
})

// ---------- Submitting: the write decides, the list reload only reports ----------
const fields = () => ({ date: '2026-12-17', preparedBy: 'PCpl Sample', notedBy: '', activities: report().activities })
const fixedNow = () => new Date('2026-12-17T08:00:00.000Z')

test('an acknowledged write with a reloaded list returns the stored report', async () => {
  const { submitThenRefresh } = await vite.ssrLoadModule('/src/pages/pcr/store/submitReport.js')
  const stored = report({ id: 'PCR-0040', dbId: 'db-40' })
  const result = await submitThenRefresh(fields(), { submit: async () => 'db-40', refresh: async () => ({ reports: [stored] }), now: fixedNow })
  assert.deepEqual(result, { report: stored, refreshError: '' })
})

test('an acknowledged write whose list reload fails still counts as submitted, with the fallback report', async () => {
  const { submitThenRefresh, refreshNotice } = await vite.ssrLoadModule('/src/pages/pcr/store/submitReport.js')
  let writes = 0
  const result = await submitThenRefresh(fields(), {
    submit: async () => { writes += 1; return 'db-41' },
    refresh: async () => { throw new Error('Network error.') },
    now: fixedNow,
  })
  assert.equal(writes, 1)
  assert.equal(result.refreshError, 'Network error.')
  assert.deepEqual(result.report, { ...fields(), id: 'db-41', dbId: 'db-41', submittedAt: '2026-12-17T08:00:00.000Z', refreshFailed: true })
  assert.match(refreshNotice(result.refreshError), /Report submitted\..*Don't submit it again/)
  assert.equal(reportText(result.report, station), reportText({ ...fields() }, station), 'the group-chat text is the same')
})

test('a reloaded list without the new report falls back to the report as sent, no warning', async () => {
  const { submitThenRefresh } = await vite.ssrLoadModule('/src/pages/pcr/store/submitReport.js')
  const result = await submitThenRefresh(fields(), { submit: async () => 'db-42', refresh: async () => ({ reports: [] }), now: fixedNow })
  assert.equal(result.report.id, 'db-42')
  assert.equal(result.report.refreshFailed, undefined)
  assert.equal(result.refreshError, '')
})

test('a failed write throws (the draft is kept) and never reloads', async () => {
  const { submitThenRefresh } = await vite.ssrLoadModule('/src/pages/pcr/store/submitReport.js')
  let reloads = 0
  await assert.rejects(
    submitThenRefresh(fields(), { submit: async () => { throw new Error('Permission denied.') }, refresh: async () => { reloads += 1; return { reports: [] } } }),
    /Permission denied/,
  )
  assert.equal(reloads, 0)
  // Through the page's lock: the failure is kept for the form, nothing is marked submitted.
  saveDraft('P-6', typed(freshDraft(blankReport('A')), { topic: 'Kept' }))
  const run = await runLocked(submitLockKey('P-6'), 'submit', async () => {
    await submitThenRefresh(fields(), { submit: async () => { throw new Error('Permission denied.') }, refresh: async () => ({ reports: [] }) })
    markSubmitted('P-6', report(), blankReport('A'))
  })
  assert.equal(run.ok, false)
  assert.equal(draftFor(readDraft(), 'P-6').form.activities[0].topic, 'Kept')
  assert.equal(draftFor(readDraft(), 'P-6').sent, null)
})

// ---------- The confirmation is revealed once, also after coming back ----------
async function renderDesk(owner) {
  const Desk = await load('/src/pages/pcr/DailyReportModule.jsx')
  const { PcrStoreContext } = await vite.ssrLoadModule('/src/pages/pcr/store/context.js')
  const { SessionContext } = await vite.ssrLoadModule('/src/session/context.js')
  const store = { reports: [report()], activityTypes: ['Seminar', 'Other'], station, roster: [], submitReport() {} }
  return renderToStaticMarkup(h(SessionContext.Provider, { value: { account: { id: owner, username: 'pcr.staff' } } },
    h(PcrStoreContext.Provider, { value: store }, h(MemoryRouter, { initialEntries: ['/pcr'] }, h(Desk)))))
}

test('a report submitted while away opens the phone Preview pane with its confirmation; once shown it does not again', async () => {
  // The SSR loader has its own copy of the draft module, so seed that one.
  const drafts = await vite.ssrLoadModule('/src/pages/pcr/utils/pcrDraft.js')
  drafts.markSubmitted('P-7', report({ id: 'PCR-0050', refreshFailed: true }), blankReport('PCpl Sample'))
  const first = await renderDesk('P-7')
  assert.match(first, /<main class="pcrx" data-pane="preview">/)
  assert.match(text(first), /Report submitted PCR-0050/)
  assert.match(text(first), /It is saved: don’t submit it again\./)
  drafts.markAnnounced('P-7')
  assert.match(await renderDesk('P-7'), /<main class="pcrx" data-pane="write">/, 'already shown: the page opens on Write')
  const plain = await renderDesk('P-8')
  assert.match(plain, /data-pane="write"/)
  assert.doesNotMatch(text(plain), /Report submitted/)
})

// ---------- Revealing the confirmation: after the browser has settled, clear of the sticky bars ----------
function fakePage({ top, height = 22, marginTop = '110px', marginBottom = '16px', innerHeight = 720 }) {
  const calls = []
  const timers = new Map()
  let nextTimer = 1
  const heading = {
    rect: { top, bottom: top + height },
    focus: (options) => calls.push(['focus', options]),
    getBoundingClientRect() { return this.rect },
    scrollIntoView: (options) => calls.push(['scroll', options]),
  }
  const win = {
    innerHeight,
    getComputedStyle: () => ({ scrollMarginTop: marginTop, scrollMarginBottom: marginBottom }),
    setTimeout: (fn) => { const id = nextTimer++; timers.set(id, fn); return id },
    clearTimeout: (id) => timers.delete(id),
  }
  const flush = () => { for (const [id, fn] of [...timers]) { timers.delete(id); fn() } }
  return { heading, win, calls, flush, pending: () => timers.size }
}

test('the confirmation is focused and scrolled only after the current task (Back restores scroll in it)', async () => {
  const { revealConfirmation } = await vite.ssrLoadModule('/src/pages/pcr/utils/revealConfirmation.js')
  const page = fakePage({ top: 300 })
  let shown = 0
  revealConfirmation(page.heading, () => { shown += 1 }, page.win)
  assert.deepEqual(page.calls, [], 'nothing happens inside the effect')
  // The browser restores this page's old scroll position after the popstate effects: the heading
  // ends up above the screen. The deferred reveal reads that, not the position at effect time.
  page.heading.rect = { top: -101, bottom: -79 }
  page.flush()
  assert.deepEqual(page.calls, [['focus', { preventScroll: true }], ['scroll', { block: 'start' }]])
  assert.equal(shown, 1)
})

test('a heading already clear of the header and pane switch is focused without moving the page', async () => {
  const { revealConfirmation } = await vite.ssrLoadModule('/src/pages/pcr/utils/revealConfirmation.js')
  const page = fakePage({ top: 326 })
  revealConfirmation(page.heading, () => {}, page.win)
  page.flush()
  assert.deepEqual(page.calls, [['focus', { preventScroll: true }]])
})

test('a heading under the sticky bars or below the screen is scrolled into the clear', async () => {
  const { isClear } = await vite.ssrLoadModule('/src/pages/pcr/utils/revealConfirmation.js')
  const bars = { marginTop: 110, marginBottom: 16, viewportHeight: 720 }
  assert.equal(isClear({ top: 17, bottom: 39 }, bars), false, 'behind the shell header (Codex at 320px)')
  assert.equal(isClear({ top: 60, bottom: 82 }, { ...bars, marginTop: 64 }), false, 'just under a 52px header, inside the gap')
  assert.equal(isClear({ top: 700, bottom: 722 }, bars), false, 'past the bottom of the screen')
  assert.equal(isClear({ top: 110, bottom: 132 }, bars), true)
})

test('leaving before the reveal runs cancels it: nothing is focused or marked shown', async () => {
  const { revealConfirmation } = await vite.ssrLoadModule('/src/pages/pcr/utils/revealConfirmation.js')
  const page = fakePage({ top: -300 })
  let shown = 0
  const cancel = revealConfirmation(page.heading, () => { shown += 1 }, page.win)
  cancel()
  assert.equal(page.pending(), 0)
  page.flush()
  assert.deepEqual(page.calls, [])
  assert.equal(shown, 0)
})

test('the desk keeps its scroll targets and sticky column below the shell header', async () => {
  const css = readFileSync(new URL('../src/pages/pcr/PcrModule.css', import.meta.url), 'utf8')
  assert.match(css, /--pcrx-sticky-top: var\(--shell-header-height, 52px\);/)
  assert.match(css, /--pcrx-sticky-top: calc\(var\(--shell-header-height, 52px\) \+ var\(--pcrx-panes-height\)\);/, 'phone adds the pinned pane switch')
  assert.match(css, /\.pcrx__side \{[^}]*top: calc\(var\(--pcrx-sticky-top\) \+ var\(--space-4\)\);/, 'preview column sticks below the header')
  assert.match(css, /\.pcrx-panes \{[^}]*top: var\(--shell-header-height, 52px\);/, 'pane switch pins under the header')
  assert.match(css, /\.pcrx-done h2 \{[^}]*scroll-margin-block: calc\(var\(--pcrx-sticky-top\) \+ var\(--space-3\)\)/)
})

// ---------- Retirement: the Classic and Workspace PCR pages are gone, only Concept B remains ----------
test('the legacy Classic and Workspace PCR files are retired and nothing imports them', () => {
  const pcr = new URL('../src/pages/pcr/', import.meta.url)
  const retired = ['DailyReportPage.jsx', 'ReportsPage.jsx', 'Pcr.css', 'WorkspacePcr.css',
    'components/DailyReportForm.jsx', 'components/ActivityCard.jsx', 'components/ReportModal.jsx', 'components/DiscardDraftDialog.jsx',
    'components/WorkspaceDailyReport.jsx', 'components/WorkspaceReportForm.jsx', 'components/WorkspaceActivity.jsx',
    'components/WorkspaceReports.jsx', 'components/ReportDetails.jsx', 'utils/useDraftGuard.js', 'utils/workspaceFocus.js']
  for (const file of retired) assert.equal(existsSync(new URL(file, pcr)), false, file)
  // Styles only those pages used.
  for (const file of ['../operations/WorkspaceOperations.css', '../admin/WorkspaceRecords.css', '../admin/WorkspaceRequests.css']) {
    assert.equal(existsSync(new URL(file, pcr)), false, file)
  }
  // What replaced them is in place, and the routes point at it.
  for (const file of ['DailyReportModule.jsx', 'ReportsModule.jsx', 'PcrModule.css', 'utils/navigation.js', 'utils/usePcrSearch.js']) {
    assert.equal(existsSync(new URL(file, pcr)), true, file)
  }
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.match(app, /import\('\.\/pages\/pcr\/DailyReportModule\.jsx'\)/)
  assert.match(app, /import\('\.\/pages\/pcr\/ReportsModule\.jsx'\)/)
  assert.doesNotMatch(app, /pages\/pcr\/(DailyReportPage|ReportsPage)/)
})

test('the PCR navigation module exports only the Concept B sidebar', async () => {
  const nav = await vite.ssrLoadModule('/src/pages/pcr/utils/navigation.js')
  assert.deepEqual(Object.keys(nav), ['SHELL_NAV'])
})
