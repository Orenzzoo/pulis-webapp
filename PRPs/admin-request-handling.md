name: "Admin request handling"
description: |
  Generated from INITIAL.md. Follow all rules in CLAUDE.md.

---

## Goal
Admin can log, track and close document requests on a new `/admin/requests` page. The
dashboard's Upcoming Request panel reads from the same data and links into that page.

## Why
- Replaces the paper/logbook tracking of requests from other departments (PRD journey 1).
- Admin sees at a glance what is due and what is overdue.

## What
- `/admin/requests`: tabs with counts, search, request list, "New request" button.
- Detail panel per request: info, history, actions Start / Release / Decline.
- Release: choose an existing document, upload a file (kept in memory for now), or
  "released physically". Decline needs a reason.
- Dashboard Upcoming Request = pending + in_progress, sorted by due date, urgent first on ties.

### Success criteria
- [x] New request appears in the list and on the dashboard.
- [x] Start moves it to In progress; history shows the entry.
- [x] Release is blocked until a document is chosen/uploaded or "released physically" is ticked.
- [x] Released/declined requests leave the dashboard list and show under their tab.
- [x] Decline without a reason is blocked.
- [x] Clicking a dashboard request opens it on `/admin/requests?id=<id>`.
- [x] Overdue open requests are marked.
- [x] Works at phone width.

## All needed context

### References
```yaml
- file: client/src/pages/admin/components/ShiftModal.jsx
  why: modal markup/classes (.modal, .modal__card, .modal__head, .modal__foot), draft-state pattern
- file: client/src/pages/admin/components/DocList.jsx
  why: dashboard card list; extend with onSelect + moreTo
- file: client/src/pages/admin/AdminDashboard.jsx
  why: currently owns shifts/personnel state -> move into the store
- url: https://reactrouter.com/start/declarative/routing
  why: nested routes, <Outlet/>, NavLink, useSearchParams
- url: https://react.dev/learn/scaling-up-with-reducer-and-context
  why: store pattern
```

### Files to add or change
```
client/src/App.jsx                                 MODIFY  nested /admin routes under AdminLayout
client/src/pages/admin/AdminLayout.jsx             CREATE  AdminStoreProvider + TopBar + Outlet
client/src/pages/admin/store/context.js            CREATE  createContext
client/src/pages/admin/store/AdminStoreProvider.jsx CREATE useReducer + actions
client/src/pages/admin/store/useAdminStore.js      CREATE  hook
client/src/pages/admin/store/reducer.js            CREATE  pure reducer
client/src/pages/admin/data/mockAdmin.js           MODIFY  real dates, statuses, history, documents
client/src/pages/admin/utils/date.js               CREATE  date formatting/overdue helpers
client/src/pages/admin/AdminDashboard.jsx          MODIFY  read from store
client/src/pages/admin/components/DocList.jsx      MODIFY  onSelect, moreTo
client/src/pages/admin/components/TopBar.jsx       MODIFY  NavLink home, active state from route
client/src/pages/admin/RequestsPage.jsx            CREATE
client/src/pages/admin/components/RequestDetail.jsx CREATE
client/src/pages/admin/components/NewRequestModal.jsx CREATE
client/src/pages/admin/Requests.css                CREATE
```

### Gotchas
```
# react-refresh lint: context object and hook live in .js files, provider in its own .jsx
# Overnight batches: keep existing ShiftModal/saveShift behaviour when moving state into the store
# Dates: store ISO strings; format only in the UI (utils/date.js)
# File upload is mock: keep { name, size, type } and an object URL; no persistence across reload
# Colors only via var(--…) tokens
```

## Implementation blueprint

### Data shape
```js
request = {
  id: 'REQ-0231', title, department, requester, due: ISO, urgent: bool,
  status: 'pending' | 'in_progress' | 'released' | 'declined',
  documentId: null, releasedPhysically: false, declineReason: '',
  createdAt: ISO, history: [{ at: ISO, by: 'Admin Staff', action: 'Logged request' }],
}
document = { id, type, title, refNo, date: ISO, department, uploadedBy, createdAt, file?: { name, size, url } }
```

### Tasks, in order
```yaml
Task 1: mockAdmin.js -> DEPARTMENTS, DOC_TYPES, REQUESTS (dates relative to today), DOCUMENTS
Task 2: utils/date.js -> fmtDue, fmtWhen, isOverdue
Task 3: store (context.js, reducer.js, AdminStoreProvider.jsx, useAdminStore.js)
        actions: createRequest, startRequest, releaseRequest, declineRequest, addDocument, saveShift
Task 4: AdminLayout + App.jsx nested routes; TopBar NavLink
Task 5: AdminDashboard reads store; Upcoming panel uses open requests + onSelect/moreTo
Task 6: RequestsPage + NewRequestModal + RequestDetail + Requests.css
```

## Validation loop

### Level 1
```bash
npm --prefix client run lint
npm --prefix client run build
```

### Level 2: browser (http://localhost:5173)
```
1. /admin -> Upcoming Request lists open requests, soonest first; "See More" -> /admin/requests
2. Click a dashboard request -> /admin/requests?id=… with its detail open
3. New request -> fill form -> appears under Pending and on dashboard
4. Start -> In progress, history entry added
5. Release with nothing attached -> blocked; tick "released physically" -> Released
6. Decline with empty reason -> blocked; with reason -> Declined
7. Back to /admin -> released/declined ones gone from Upcoming
8. 375px width: list and detail usable
```

## Final checklist
- [x] Lint and build pass
- [x] All browser steps pass
- [x] No real police data added
- [x] Shift editing still works after moving state into the store

## Anti-patterns
- Pages importing mockAdmin.js directly
- Storing formatted date strings
- Calling it done because the build passes
