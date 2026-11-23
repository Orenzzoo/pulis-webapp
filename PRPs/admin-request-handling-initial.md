# Feature request

Filled-in feature request that produced `PRPs/admin-request-handling.md`.

## FEATURE:

Admin document request handling (frontend, mock data).

- New page `/admin/requests` listing all document requests with status tabs
  (All, Pending, In progress, Released, Declined) and a search box.
- Admin can log a new request: requesting department, requester name, document asked for,
  due date, urgent flag. (Departments don't have logins yet, so Admin enters requests
  that come in by paper/phone/walk-in.)
- Clicking a request opens a detail panel with its info, history, and actions:
  - Start → In progress
  - Release → attach an existing document, upload a file, or mark "released physically"
  - Decline → requires a reason
- The dashboard's Upcoming Request panel shows open requests (pending + in progress) sorted
  by due date, "See More" goes to `/admin/requests`, and clicking one opens it there.
- Dashboard and requests page share the same data, so releasing a request removes it from
  the dashboard list.

## EXAMPLES:

- `client/src/pages/admin/components/ShiftModal.jsx`: modal pattern, draft state, save/cancel
- `client/src/pages/admin/components/DocList.jsx`: card list used on the dashboard
- `client/src/pages/admin/Admin.css`: panel, button, badge, modal styles

## DOCUMENTATION:

- React Router nested routes / Outlet / useSearchParams: https://reactrouter.com/start/declarative/routing
- React useReducer + context: https://react.dev/learn/scaling-up-with-reducer-and-context

## OTHER CONSIDERATIONS:

- Follow `docs/TechDesign-PULIS-MVP.md`: pages go through a shared admin store, not mock
  files directly, so the API can replace the store later.
- Request statuses: pending | in_progress | released | declined.
- Released without a document is allowed only when "released physically" is ticked.
- Mock due dates must be real dates (relative to today) so sorting and "overdue" work.
- Lint rule: files exporting components can't also export hooks/helpers.
