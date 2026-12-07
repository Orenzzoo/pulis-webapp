name: "Admin attendance by roll call (Phase 1)"
description: |
  Generated from PRPs/attendance-initial.md. Frontend only, mock data, no new hardware.
  Follow all rules in CLAUDE.md.

---

## Goal
Admin opens `/admin/attendance`, picks a date and a batch, and records each person's status
for that day (On duty, Absent, AWOL, On leave, Off duty) with an optional note. "Mark all on
duty" handles the usual case, then Admin changes only the exceptions. The Admin dashboard,
the Chief overview and the schedule read today's attendance instead of a hard-coded status
on each person.

## Why
- Replaces the paper roll call and the hand-kept daily personnel log (PRD user story 3).
- Admin sees real on-duty / absent / AWOL counts on the dashboard. The Chief sees the same
  numbers read-only.
- Costs nothing: it runs on the phones and PCs the station already has. Later phases (kiosk
  QR scans, biometric import) add time-in/out next to this data without changing it.

## What
- New Admin route `/admin/attendance`, with a top bar link "Attendance" between Home and Documents.
- URL holds the selection: `/admin/attendance?date=2026-12-07&batch=alpha`. Defaults: today,
  first batch (`alpha`).
- Header (`.page-head`): title "Attendance", subtitle, a date input, and Prev/Next day buttons.
- Batch tabs (`.viewtabs`), one per shift, each showing how many people are not marked yet.
- Counts strip for the selected batch: On duty, Absent, AWOL, On leave, Off duty, Not marked.
- A `.card` with the batch's personnel: rank + name, ID · unit, a status picker (`.segmented`)
  and a note field. Under each row, a small muted line: "Marked by PSSg Reyes, 7:42 AM".
- "Mark all on duty" fills only people who are **not marked yet**. It never overwrites a status someone already set.
- Past dates are editable (corrections). Future dates are read-only: pickers disabled, note text shown, and a short notice "You can't mark attendance for a future date."
- Phone width: each row stacks (name, then the picker full width, then the note). Usable at 375px.

### Success criteria
- [ ] Admin marks a person Absent with a note; the dashboard "Absent" count goes up by one when the selected date is today.
- [ ] "Mark all on duty" sets only unmarked people; previously set Absent/AWOL stay.
- [ ] Each change shows who marked it and when.
- [ ] Switching date or batch updates the URL; reloading the URL shows the same selection (data resets on reload, which is expected while it's mock data).
- [ ] Yesterday's seeded data shows and can be corrected; tomorrow is read-only.
- [ ] Chief overview and dashboard counts match the attendance page for today.
- [ ] Lint, tests and build pass; the page works at 375px.

## All needed context

### References
```yaml
- file: CLAUDE.md
  why: stack, file-size limit (~300 lines), react-refresh rule, design tokens, validation commands

- file: docs/PRD-PULIS-MVP.md
  why: user story 3 "Daily monitoring", MVP scope "Daily monitoring" (status list)

- file: docs/TechDesign-PULIS-MVP.md
  why: daily_status(personnel_id, date, status, note, updated_by), PK (personnel_id, date). Mirror this shape.

- file: client/src/pages/admin/store/AdminStoreProvider.jsx
  why: where state, actions and the derived `personnel` list go. Note `currentUser` (display name) is already available here.

- file: client/src/pages/admin/store/reducer.js
  why: add 'attendance/mark' and 'attendance/markAll' cases next to 'shift/save'

- file: client/src/pages/admin/data/mockAdmin.js
  why: SHIFTS and PERSONNEL. PERSONNEL has a hard-coded `status` (4 absent, 2 AWOL) that moves into seeded attendance.

- file: client/src/pages/admin/AdminDashboard.jsx
  why: summary strip counts personnel by `p.status`; add a link to the attendance page

- file: client/src/pages/chief/ChiefOverview.jsx
  why: also reads `p.status` from useAdminStore() (Chief reuses the admin store). Must keep working.

- file: client/src/pages/admin/components/ScheduleTimeline.jsx
  why: counts `p.status === 'on-duty'` per batch (line ~46)

- file: client/src/pages/admin/components/ShiftModal.jsx
  why: local STATUS_LABEL with only 3 statuses (line 6); shows `badge badge--${p.status}`. Switch to the shared labels.

- file: client/src/pages/admin/DocumentsPage.jsx
  why: page pattern to mirror — <main>, .page-head with actions, .viewtabs, useSearchParams-driven view

- file: client/src/pages/admin/Admin.css
  why: .page-head, .card, .segmented (line ~797), .badge--* (line ~490), .summary strip. Reuse, don't copy.

- file: client/src/pages/admin/AdminLayout.jsx
  why: NAV array for the top bar link

- file: client/tests/attention.test.js
  why: node:test style for pure helpers (tests run with `npm --prefix client run test`)

- url: https://reactrouter.com/api/hooks/useSearchParams
  why: reading/writing date and batch in the URL

- url: https://developer.mozilla.org/en-US/docs/Web/API/Intl/DateTimeFormat/DateTimeFormat#timezone
  why: station-local date key with timeZone 'Asia/Manila'
```

### Current tree (relevant part)
```
client/src/
  App.jsx
  pages/admin/
    AdminLayout.jsx  AdminDashboard.jsx  DocumentsPage.jsx  Admin.css  Documents.css
    components/ ScheduleTimeline.jsx  ShiftModal.jsx  ...
    data/mockAdmin.js
    store/ AdminStoreProvider.jsx  reducer.js  context.js  useAdminStore.js
    utils/ attention.js  useNow.js
  pages/chief/ChiefOverview.jsx
client/tests/*.test.js
```

### Files to add or change
```
ADD     client/src/pages/admin/utils/attendance.js          status list/labels, dayKey helpers, counts, effective status
ADD     client/src/pages/admin/data/mockAttendance.js        seed for today and the past 6 days
ADD     client/src/pages/admin/AttendancePage.jsx            the page (keep < 300 lines)
ADD     client/src/pages/admin/components/AttendanceRow.jsx  one person: picker + note + "marked by"
ADD     client/src/pages/admin/Attendance.css                page-specific styles only
ADD     client/tests/attendance.test.js                      helpers + reducer cases
CHANGE  client/src/pages/admin/data/mockAdmin.js             drop `status` from PERSONNEL; export the seed indexes
CHANGE  client/src/pages/admin/store/reducer.js              attendance/mark, attendance/markAll
CHANGE  client/src/pages/admin/store/AdminStoreProvider.jsx  attendance state, actions, derived personnel.status for today
CHANGE  client/src/pages/admin/AdminLayout.jsx               NAV entry "Attendance" (lucide ClipboardCheck)
CHANGE  client/src/App.jsx                                   <Route path="attendance" element={<AttendancePage />} /> under /admin
CHANGE  client/src/pages/admin/AdminDashboard.jsx            "Not marked" awareness + link to /admin/attendance
CHANGE  client/src/pages/admin/components/ShiftModal.jsx     use shared STATUS_LABEL
CHANGE  client/src/pages/admin/Admin.css                     .badge--on-leave, .badge--off-duty, .badge--not-marked
```

### Gotchas
```
# Files that export components must export only components (react-refresh lint rule) -> helpers in utils/attendance.js
# Colors: only var(--…) tokens. Status colours: on-duty=ok, absent=info, awol=danger, on-leave=warn, off-duty and not-marked=neutral.
# Pages never import mock data; only AdminStoreProvider imports mockAttendance.js.
# Chief reuses useAdminStore() (ChiefOverview.jsx). Keep `personnel[].status` meaning "today's status" so
#   ChiefOverview, ScheduleTimeline and ShiftModal keep working with no logic change.
# Date keys are 'YYYY-MM-DD' strings in Asia/Manila. Don't use toISOString().slice(0,10): that's UTC and
#   gives yesterday's date between 00:00 and 08:00 Manila time.
#   const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(d)
#   ('en-CA' formats as YYYY-MM-DD.) Add/subtract days on the key with Date.UTC math, not local setDate.
# Batch Charlie runs 22:00–06:00. Its roll call belongs to the date the shift starts. Phase 1 just uses the
#   selected date; don't try to auto-shift the date after midnight.
# <input type="date"> value is already 'YYYY-MM-DD'; use max={today} to stop picking future dates in the input,
#   but still guard in the page (URL can be typed).
# An invalid ?date= or ?batch= in the URL falls back to today / first batch, no crash.
# Glass mode: .page-head, .viewtabs already get frosted panels in styles/themes.css. Reuse those classes so the
#   page stays readable over wallpapers. Don't put text straight on the page background.
# markedBy is the current user's display name (store `currentUser`); markedAt is new Date().toISOString().
# The seeded "today" must keep the dashboard at 4 absent and 2 AWOL (same indexes as the old PERSONNEL status).
# Mock names are made up. No real personnel data.
```

## Implementation blueprint

### Data shape
```js
// state.attendance: { [dateKey]: { [personnelId]: Entry } }
// Entry mirrors daily_status(personnel_id, date, status, note, updated_by):
// { status: 'on-duty' | 'absent' | 'awol' | 'on-leave' | 'off-duty', note: '', markedBy: 'PSSg Reyes', markedAt: ISO }
// A person with no entry for a date is "not marked" (status id 'not-marked' in the UI only, never stored).
//
// Later phases add a separate state.timeEvents: [{ personnelId, at, kind: 'in' | 'out', source: 'kiosk' | 'import' }]
// next to this. Don't add it now; just don't fold time-in/out into Entry.
```

### utils/attendance.js (pseudocode)
```js
export const ATTENDANCE_STATUSES = [
  { id: 'on-duty', label: 'On duty' },
  { id: 'absent', label: 'Absent' },
  { id: 'awol', label: 'AWOL' },
  { id: 'on-leave', label: 'On leave' },
  { id: 'off-duty', label: 'Off duty' },
]
export const STATUS_LABEL = { ...Object.fromEntries(ATTENDANCE_STATUSES.map((s) => [s.id, s.label])), 'not-marked': 'Not marked' }

export function dayKey(d = new Date()) { /* Intl en-CA Asia/Manila */ }
export function addDays(key, n) { /* parse Y-M-D, Date.UTC(y, m-1, d+n), format back */ }
export function isValidKey(key) { /* /^\d{4}-\d{2}-\d{2}$/ and round-trips */ }

export function statusOn(attendance, dateKey, personnelId) {
  return attendance[dateKey]?.[personnelId]?.status ?? 'not-marked'
}
export function countStatuses(attendance, dateKey, people) {
  // { 'on-duty': n, absent: n, awol: n, 'on-leave': n, 'off-duty': n, 'not-marked': n }
}
```

### Reducer cases
```js
case 'attendance/mark': {
  // { date, personnelId, status, note, by, at }; status or note may be the only thing changing
  const day = state.attendance[action.date] ?? {}
  const prev = day[action.personnelId] ?? {}
  const entry = { status: action.status ?? prev.status, note: action.note ?? prev.note ?? '', markedBy: action.by, markedAt: action.at }
  return { ...state, attendance: { ...state.attendance, [action.date]: { ...day, [action.personnelId]: entry } } }
}
case 'attendance/markAll': {
  // { date, personnelIds, status: 'on-duty', by, at } -> only ids with no entry yet
}
// A note typed for someone not marked yet keeps status undefined -> still "not marked". Fine.
```

### Tasks, in order
```yaml
Task 1:
ADD client/src/pages/admin/utils/attendance.js:
  - statuses, labels, dayKey/addDays/isValidKey, statusOn, countStatuses (pseudocode above)

Task 2:
ADD client/tests/attendance.test.js:
  - dayKey with a Date at 2026-12-07T17:30:00Z returns '2026-12-08' (Manila is UTC+8)
  - addDays across a month end ('2026-11-30' + 1 = '2026-12-01')
  - countStatuses counts unmarked people as 'not-marked'
  - reducer: mark sets markedBy/markedAt; markAll skips people already marked
  - MIRROR style from: client/tests/attention.test.js (node:test + assert/strict)

Task 3:
MODIFY client/src/pages/admin/data/mockAdmin.js:
  - remove `status` from PERSONNEL items; export ABSENT_INDEXES = [3, 19, 33, 47] and AWOL_INDEXES = [11, 40]
ADD client/src/pages/admin/data/mockAttendance.js:
  - export function seedAttendance(personnel, today) -> attendance for today and the 6 days before
  - today: everyone on-duty except the absent/AWOL indexes (keeps dashboard counts 4/2); markedBy 'PSSg Reyes',
    markedAt at the batch start hour that day
  - past days: mostly on-duty, a couple absent / on-leave / off-duty per day, chosen by a fixed rule (no Math.random,
    so reloads look the same)
  - leave Charlie (the night batch) unmarked for today so "Not marked" and "Mark all on duty" have something to show
    — BUT keep AWOL index 40 and absent index 33 (both Charlie) marked so dashboard counts stay 4/2

Task 4:
MODIFY client/src/pages/admin/store/reducer.js:
  - add 'attendance/mark' and 'attendance/markAll'
MODIFY client/src/pages/admin/store/AdminStoreProvider.jsx:
  - initialState.attendance = seedAttendance(PERSONNEL, dayKey())
  - actions: markAttendance({ date, personnelId, status, note }), markAllOnDuty({ date, personnelIds })
    dispatching with by: currentUser, at: new Date().toISOString() (move actions' useMemo deps to [currentUser])
  - derive personnel for today: useMemo(() => state.personnel.map((p) => ({ ...p, status: statusOn(state.attendance, today, p.id) })))
    and expose that as `personnel`; expose `attendance` and `today` too
  - `today` = dayKey(); recompute with useNow() is not needed for Phase 1 (page reload at midnight is fine) — note it in a comment

Task 5:
MODIFY client/src/pages/admin/Admin.css:
  - .badge--on-leave (warn), .badge--off-duty and .badge--not-marked (neutral), next to the existing .badge--* rules
MODIFY client/src/pages/admin/components/ShiftModal.jsx:
  - import STATUS_LABEL from ../utils/attendance.js, delete the local one

Task 6:
ADD client/src/pages/admin/components/AttendanceRow.jsx:
  - props: person, entry, readOnly, onStatus(status), onNote(note)
  - .segmented with one button per status, aria-pressed on the active one, disabled when readOnly
  - note: <input> that saves on blur / Enter (not every keystroke, so markedAt isn't rewritten per letter)
  - muted line "Marked by {markedBy}, {time}" using fmtWhen from utils/date.js; "Not marked yet" when no entry

Task 7:
ADD client/src/pages/admin/AttendancePage.jsx:
  - MIRROR structure from DocumentsPage.jsx: <main className="requests attendance">, .page-head, .viewtabs
  - read date/batch from useSearchParams with fallbacks; Prev/Next day buttons (Next disabled on today)
  - readOnly = date > today (string compare works for YYYY-MM-DD)
  - counts strip (reuse .summary / .summary__cell from Admin.css or a small .attendance__counts)
  - "Mark all on duty" button in the card toolbar, disabled when nobody is unmarked or readOnly
  - empty batch: "No personnel in this batch. Assign people from the schedule on Home."
ADD client/src/pages/admin/Attendance.css:
  - row layout (grid: person | picker | note), stacked under 640px; import it in AttendancePage.jsx

Task 8:
MODIFY client/src/App.jsx: add the route under /admin
MODIFY client/src/pages/admin/AdminLayout.jsx: NAV { label: 'Attendance', Icon: ClipboardCheck, to: '/admin/attendance' }
MODIFY client/src/pages/admin/AdminDashboard.jsx:
  - counts already work via derived personnel.status; add a "Not marked" hint or link "Take attendance" to /admin/attendance
    in the summary strip (e.g. under "On duty now": "12 not marked")
  - DON'T touch ChiefOverview.jsx logic; just confirm its counts still render
```

### Integration points
```yaml
ROUTES:  client/src/App.jsx  (/admin/attendance)
NAV:     client/src/pages/admin/AdminLayout.jsx
STORE:   client/src/pages/admin/store/ (state.attendance, markAttendance, markAllOnDuty, derived personnel)
STYLES:  client/src/pages/admin/Attendance.css, badge additions in Admin.css
API:     later GET/PUT /api/attendance?date=YYYY-MM-DD (TechDesign daily_status); only the store changes
DB:      daily_status already in TechDesign; add marked_at when the backend lands
```

## Validation loop

### Level 1: lint, tests, build
```bash
npm --prefix client run lint
npm --prefix client run test
npm --prefix client run build
```

### Level 2: in the browser
```
npm --prefix client run dev  ->  http://localhost:5173 (sign in with a blank username = Admin)
1. Home: summary shows 56 active, 4 absent, 2 AWOL (unchanged from before). Top bar has "Attendance".
2. Open Attendance: today + Batch Alpha selected, URL has ?date=…&batch=alpha. Every Alpha person is marked.
3. Mark one Alpha person Absent, type a note, press Enter. Row shows "Marked by …, <time>". Go Home: Absent = 5.
4. Batch Charlie tab shows a "not marked" count. Open it, click "Mark all on duty": unmarked people become On duty;
   the absent and AWOL people in Charlie stay as they were. Button becomes disabled.
5. Prev day: yesterday's seeded data shows; change one status, it sticks when switching batches and back.
6. Next day until tomorrow is blocked (Next disabled on today). Type ?date=<tomorrow> in the URL: read-only + notice.
7. Type ?date=garbage&batch=nope: falls back to today / Alpha, no error in the console.
8. Sign out, sign in as `chief`: overview counts match Admin's Home for today.
9. Phone width (375px): rows stack, picker buttons fit or wrap, no sideways page scroll.
10. Appearance → glass + station photo wallpaper: header, tabs and rows readable.
```

### Level 3: API (when backend exists)
```bash
curl "http://localhost:<port>/api/attendance?date=2026-12-07" --cookie "sid=…"
curl -X PUT http://localhost:<port>/api/attendance/2026-12-07/P-1004 -H "Content-Type: application/json" -d '{"status":"absent","note":"Sick"}'
```

## Final checklist
- [ ] Lint, tests and build pass
- [ ] Browser steps 1–10 pass, including the invalid-URL and future-date cases
- [ ] No real personnel data added
- [ ] New files under ~300 lines; helpers in utils/, not in component files
- [ ] PRD open question added: "Who marks roll call: Admin only, or each batch's duty officer?"

## Anti-patterns
- Don't store a status on the person object again; attendance is per (person, date).
- Don't overwrite existing marks with "Mark all on duty".
- Don't use UTC dates for the day key.
- Don't build kiosk, QR or time-in/out now. Leave room for it in the data shape only.
- Don't hardcode colours; reuse .badge--*, .segmented, .page-head, .viewtabs, .card.

## Open questions (for the station; Phase 1 doesn't depend on them)
1. Is there already a biometric time clock? If yes, Phase 2 is an import, not a kiosk.
2. Do they need clock-in/clock-out times for a DTR, or only each person's daily status?
3. Is there an official PNP attendance or DTR format to follow?
4. Who marks roll call: Admin only, or each batch's duty officer?

## Confidence: 8/10
Small, self-contained frontend change on an existing store. Main risks: the derived `personnel.status`
must keep ChiefOverview/ScheduleTimeline/ShiftModal working, and the Manila date key.
