# Operations submitted reports workspace (Phase 2.1)

## Goal

Complete the Operations workspace view. Staff can move between Intervention reports and Submitted
reports from the sidebar and the mobile navigation panel. Every Operations page that has a workspace
version shows the workspace toolbar, and no page leaves the user without navigation.

## Decisions

- Report details open in `WorkspaceDialog`, the same pattern as the intervention page.
- Report filters (range, sector, activity, search) stay in local component state, as on Admin's
  workspace Requests page. Only the selected report (`?id=`) is in the URL.
- Every URL write keeps `layout=workspace` and unrelated query parameters.
- Classic Operations pages keep their current markup, styles and behavior.

## Scope

In scope:
- Workspace version of `/operations/reports`: search, range filters with counts, sector and activity
  filters, report ordering (teams still out first, then newest), empty states, the
  "N reports, M teams still out" summary, report details, logging a team's return, copying the
  log-in and log-out reports.
- Operations workspace navigation: Intervention reports, then Submitted reports.
- The "View all submitted reports" link on the intervention page, restored in the workspace view.
- Graceful handling of a missing or stale `?id=`.
- Light, Dark and System appearance. Layouts at 390, 768 and 1366 px.

Out of scope (Phase 2.2 and later): the workspace Department Documents page, its request dialogs,
PCR, personnel management, the backend, branding, filters in the URL, a shared list component for
Admin and Operations.

## Exception: Documents fallback

`/operations/documents` has no workspace version until Phase 2.2. It is not in the workspace sidebar.
A workspace URL for it (`/operations/documents?layout=workspace`) redirects, with `replace`, to the
same path without `layout`, keeping other query parameters. This is the one deliberate exception to
workspace URL preservation. The Classic page shows the top bar, so it is not a dead end, and a short
notice offers a link back to the workspace. The redirect changes only the URL: the saved appearance
preference is not touched, and nothing about the layout is stored.

## Implementation

All paths are under `client/src/pages/operations/`.

1. `utils/reports.js` (new): `RANGES` and the filter, count and sort helpers moved out of
   `ReportsPage.jsx`, used by both views.
2. `components/ReportDetails.jsx` (new): `InterventionDetails` moved out of `InterventionsPage.jsx`
   unchanged, keeping `key={item.id}`.
3. `InterventionsPage.jsx`: import `ReportDetails`. In the workspace view, the "Recently back" list
   links to `/operations/reports?layout=workspace` with the label "View all submitted reports".
4. `components/WorkspaceReports.jsx` and `WorkspaceReports.css` (new): the workspace page, built from
   `WorkspacePage`, `WorkspaceSearch`, `ReportDetails` and the Admin record-list classes. Every rule is
   scoped under one new root class. Do not reuse `ops-page`, which stops the page from scrolling.
5. `ReportsPage.jsx`: renders `WorkspaceReports` in the workspace view. The Classic branch keeps its
   markup and `InterventionModal`.
6. `OperationsLayout.jsx`: add Submitted reports to the workspace nav (Intervention reports stays
   first, as the shell's home) and the Documents fallback with its notice.

Not changed: `Documents.css`, `NameChips.css`, `WorkspaceOperations.css`, `Interventions.css`,
`InterventionModal.jsx`, shared components under `client/src/components/`, Admin, PCR.

## Acceptance criteria

1. The workspace sidebar and mobile navigation panel list Intervention reports and Submitted reports,
   with the correct item highlighted.
2. `layout=workspace` survives the nav, "New report", "View all submitted reports", selecting a report,
   closing it, browser Back and Forward, and reload.
3. Submitted reports keeps all existing behavior: range counts, sector, activity, search across the
   same fields, ordering, empty states and the summary line.
4. Opening a report shows its details. Logging a return validates, updates the row to "Back", switches
   to the log-out report and shows a status message. Both reports copy.
5. Escape and the close button close the details, and focus returns to the row, or to the page heading
   if the row is no longer listed.
6. A missing or stale `?id=` shows a "Report not found" message and nothing breaks.
7. `/operations/documents?layout=workspace` opens the Classic Documents page with the top bar and a link
   back to the workspace. The appearance preference is unchanged.
8. Light, Dark and System are all readable. No white Classic cards in dark mode.
9. No horizontal overflow at 390, 768 or 1366 px. At 390 px, navigation, appearance, the profile menu and
   "New report" are reachable.
10. Classic Operations pages look and behave as before.
11. Lint and build pass, `git diff --check` is clean, no console errors.

## Regression risks

- The Ops dialog styles apply only inside `.ops-workspace`. Check the dialog in both appearances.
- All CSS is bundled globally. Scope every new rule.
- Moving `InterventionDetails` can break the intervention page. Re-test departure and return on
  `/operations` in both views.

## Known issues, not fixed here

- The activity filter leaves out "Other".
- "so far" durations don't update while the page stays open.
- The Classic report detail has no accessible name and doesn't close on Escape.
