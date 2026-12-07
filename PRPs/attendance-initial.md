# Feature request

Filled-in feature request for `PRPs/attendance.md`.

## FEATURE:

Admin attendance by roll call (frontend, mock data). Phase 1 of attendance; no new hardware
and no cost.

- New page `/admin/attendance`, linked from the top bar for Admin only.
- Admin picks a date (default today) and a batch (Alpha, Bravo, Charlie, Desk Duty, from the
  existing shifts). The page lists the personnel in that batch with rank, name and unit.
- Each person gets one status for the day: On duty, Absent, AWOL, On leave, Off duty
  (the PRD's daily statuses). Tapping a status sets it. An optional short note per person
  (e.g. "Reported 07:20", "Sick leave, form filed").
- "Mark all on duty" for the batch, then Admin changes only the exceptions. This is the
  normal roll-call flow: most people are present.
- A person with no status yet shows as "Not marked". The page header shows the batch's
  counts (on duty / absent / AWOL / on leave / not marked).
- Each change records who marked it and when (shown on hover or in a small "Marked by …"
  line), so the record can be trusted later.
- Past dates can be viewed and corrected. Future dates are read-only.
- The Admin dashboard summary (On duty now, Absent, AWOL) reads today's attendance instead
  of the hard-coded `status` field on each person. "See today's attendance" links to the page.
- Works at phone width: the duty officer may do roll call on a phone at formation.

Out of scope for this PRP (later phases, but don't block them):
- Time-in / time-out scans from a desk kiosk with QR ID cards and a photo per scan.
- Importing from a biometric time clock, if the station has one.
- DTR printout.

## EXAMPLES:

- `client/src/pages/admin/AdminDashboard.jsx`: summary strip that must switch to attendance data
- `client/src/pages/admin/components/ShiftModal.jsx`: batch + personnel assignment UI, draft/save pattern
- `client/src/pages/admin/components/ScheduleTimeline.jsx`: how batches are shown
- `client/src/pages/admin/data/mockAdmin.js`: `SHIFTS`, `PERSONNEL` (has a per-person `status` to replace)
- `client/src/pages/admin/store/` (`reducer.js`, `AdminStoreProvider.jsx`): where attendance state and actions go
- `client/src/pages/admin/Documents.css`: `.segmented` and `.viewtabs` controls; `Admin.css` for `.page-head`, `.card`, `.status--*`

## DOCUMENTATION:

- `docs/PRD-PULIS-MVP.md`: user story 3 (daily monitoring), MVP scope "Daily monitoring"
- `docs/TechDesign-PULIS-MVP.md`: `daily_status(personnel_id, date, status, note, updated_by)`, PK (personnel_id, date)
- React Router search params (date/batch in the URL): https://reactrouter.com/api/hooks/useSearchParams

## OTHER CONSIDERATIONS:

- Store shape follows `daily_status`: one record per (personnelId, date) with status, note,
  markedBy, markedAt. Keep it keyed so a later `time_events` table (kiosk scans) can sit next
  to it without changing this one.
- Status ids: `on-duty | absent | awol | on-leave | off-duty`. Keep `on-duty`, `absent`, `awol`
  as they are already used by the dashboard.
- Dates are local station dates (Asia/Manila), stored as `YYYY-MM-DD` strings, not Date objects,
  so "today" doesn't shift across midnight UTC.
- The Charlie batch runs 22:00–06:00 and crosses midnight. Its roll call belongs to the date
  the shift starts.
- Mock data: seed today and the past 6 days so the page and the dashboard have something to
  show; keep today matching the current dashboard counts (4 absent, 2 AWOL).
- Pages go through the admin store, never mock files directly.
- Personnel names in mock data are made up. Never commit real personnel data.
- Only Admin can mark attendance. The Chief view stays read-only (later).
- Lint rule: files exporting components can't also export hooks/helpers; status labels and
  count helpers go in `utils/`.

Open questions for the station (don't block Phase 1, but ask before Phase 2):
1. Is there already a biometric time clock? If yes, Phase 2 is an import, not a kiosk.
2. Do they need clock-in/clock-out times for a DTR, or only each person's daily status?
3. Is there an official PNP attendance or DTR format to follow?
4. Who marks roll call: Admin only, or each batch's duty officer?
