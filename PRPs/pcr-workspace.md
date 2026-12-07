# PCR workspace (Phase 2.3)

## Goal

A workspace view for the PCR role, built on the Admin and Operations workspace: the same shell,
navigation, appearance engine and shared department Documents page. PCR staff can write and submit
the daily activity report, browse submitted reports, and work with documents in the workspace. The
Classic view keeps working as it does today, apart from the two approved corrections below.

## Baseline

- `aemos` at 894b524, equal to `origin/aemos`; `origin/develop` at 20981a0, 14 commits behind
  `aemos`, nothing new upstream. 79 tests pass. Only the 15 `.agents` files are untracked.
- The integration worktree and the local tag `checkpoint/phase-2.2` stay untouched.

## Decisions (approved)

1. A half-written report is protected when the user switches between Classic and the workspace
   with the view link. If the draft has unsaved work, a confirmation asks first. Cancel keeps the
   draft, the layout and the URL. No persistent draft storage and no provider refactor: the PCR
   layout provides a small guard that the view link consults.
2. The Classic daily report header gets "Try workspace view", as in Operations.
3. With two or more activities, each activity can collapse to a one-line summary. Values and order
   are kept, expanding is always possible, and an activity with errors expands before its first
   invalid field gets focus.
4. A validation summary in the form footer gives the number of invalid fields and the activities
   they are in.
5. After a successful submit, one confirmation with Copy replaces the draft preview, and its heading
   gets focus. The report text is never shown twice.
6. Submitted report details open in a dialog.
7. The activity type filter stays on the submitted reports list.
8. Operations form and grid styles are reused where they fit. Shared classes are not renamed.
9. The Chief's PCR reports page stays Classic and read-only.
10. The seven activity types and their validation rules are unchanged. The list is still marked
    "still to confirm with PCR Dept" in `pages/pcr/data/mockPcr.js` and needs that confirmation.
11. Two Classic corrections only: the report details close button has an accessible name, and an
    empty draft preview shows a placeholder instead of a bare "1.". The generated report format does
    not change.

## Scope

In scope:
- PCR workspace shell with five destinations: Daily report, Submitted reports, Documents (approvals
  badge), Messages and Announcements (unread badges; both open the Classic page with
  `from=workspace` and a way back).
- Workspace daily report: form and live draft preview side by side on desktop, stacked at tablet
  and phone widths, with shortcuts to the preview and recent reports.
- Workspace submitted reports: date range with counts, activity type filter, search, newest first,
  details dialog, empty states with Clear filters, stale-id notice.
- Department Documents through the existing `WorkspaceDeptDocuments`, unchanged.
- One shared eligibility list (`WORKSPACE_ROLES`, `workspaceEligible`) and one shared link helper
  (`pageWorkspaceDestination`).
- Light, Dark and System; 1366, 768 and 390 px.

Out of scope: new report fields, statuses, editing, deletion, PDF, print or download for PCR;
workspace versions of Messages, Announcements, Chief or other department pages; store refactors;
backend; authentication, branding and PDF templates.

## What exists today

- Routes: `/pcr` (daily report), `/pcr/reports`, `/pcr/documents`, `/pcr/messages`,
  `/pcr/announcements`. The Chief's `/chief/pcr` renders the reports page with `readOnly`.
- Fields: date (today), prepared by (signed-in name), noted by (optional, from the latest report),
  and per activity: type, "What activity?" for Other, time, topic, venue, participants, personnel,
  details. Required: date, prepared by, and per activity type (plus the Other description), topic
  and venue.
- Output: `reportText` builds the group-chat text. Copy puts exactly that text on the clipboard.
- Store: `PcrStoreProvider` in `PcrLayout`, one action (`submitReport`), reset on reload. No status,
  edit or delete.

## Files

Shared (lead):
- `utils/workspaceNavigation.js`: `WORKSPACE_ROLES`, `workspaceEligible`, `pageWorkspaceDestination`.
- `pages/operations/utils/reports.js`: `opsWorkspaceDestination` is now `pageWorkspaceDestination`.
- `pages/Login.jsx`: uses `workspaceEligible`.
- `components/layoutSwitchGuard.js` (new) and `components/WorkspaceViewLink.jsx`: the switch guard.
- `components/MessageBox.jsx` and `MessageBox.css`: additive `placeholder` and `hint` props.
- `pages/pcr/PcrLayout.jsx`: workspace shell, Classic back notice, store and guard above the choice.
- `pages/pcr/utils/navigation.js` (new): Classic and workspace destinations.
- `pages/pcr/utils/reports.js`: list, draft and validation-summary helpers.
- Tests: `tests/pcrReports.test.js`, `tests/workspaceAccess.test.js`.

PCR pages (frontend engineer), styles refined by the UI/UX engineer:
- `pages/pcr/DailyReportPage.jsx`, `pages/pcr/ReportsPage.jsx`: view choice through the shell gate.
- New under `pages/pcr/components/`: `WorkspaceDailyReport.jsx`, `WorkspaceReportForm.jsx`,
  `WorkspaceActivity.jsx`, `WorkspaceReports.jsx`, `ReportDetails.jsx`, `DiscardDraftDialog.jsx`.
- New `pages/pcr/WorkspacePcr.css`, every rule under a PCR root class.

Not touched: `ChiefLayout`, `DepartmentLayout`, `RecordsProvider`, the role stores, Messages,
Announcements, Admin and Operations pages, PDF templates, authentication.

## Permissions (frontend only)

This is filtering in the browser over mock data, not authorization. The backend must check role and
department on every route and download.

- Only `PcrLayout` renders the PCR shell. `ChiefLayout` and `DepartmentLayout` have none, so
  `showsWorkspace` is false for the Chief and the six other departments whatever the URL says.
- `ReportsPage` passes `readOnly` to both views. The read-only workspace view has no New report and
  no way to create, edit or submit.
- Sign-in adds `layout=workspace` only for `workspaceEligible` roles.
- Documents stay limited to the signed-in department (`account.department`), with upstream's path
  visibility rules unchanged.

## URL rules

- Every workspace URL write merges into the current query, so `layout=workspace` and unrelated
  parameters, repeated ones included, survive.
- `id` selects a report. Opening details sets it; every dismissal removes only `id`.
- Links between PCR pages use `pageWorkspaceDestination`, which drops `id`, `view` and `new`.
- Messages and Announcements links carry `from=workspace` and no layout. Conversation picking and
  mobile Back keep it (Phase 2.2.4). Back to workspace never changes the saved appearance.
- A stale `id` shows "Report not found" with Clear. Direct links open the dialog with no trigger;
  closing it focuses the row if shown, else the page heading.
- Canonical, trailing-slash, mixed-case and encoded paths behave as React Router matches them.

## State

- The PCR store sits above the Classic/workspace choice, so submitted reports survive a switch.
- The draft is page state. A switch through the view link asks first when the draft has unsaved
  work. Other navigation (sidebar, browser Back across a layout change, reload) discards the draft
  without asking, as in Classic and Operations today.

## Acceptance criteria

1. Lint, the 79 existing tests plus the new ones, build, `git diff --check` and
   `git diff --cached --check` pass.
2. PCR workspace shows five destinations with badges; Messages and Announcements open Classic with
   a way back that keeps working through conversation switching and mobile Back.
3. Daily report: same fields, defaults and rules as Classic; text and clipboard byte-identical to
   Classic for the same input; Other keeps a stable field order and its validation.
4. Collapsing keeps values and order; an invalid collapsed activity expands and its first invalid
   field gets focus; the summary gives the field count and activities.
5. A successful submit shows one confirmation with Copy and focuses its heading.
6. A dirty draft asks before a view switch; Cancel keeps draft, layout and URL; Discard switches;
   an untouched form switches without asking; submitted reports survive the switch.
7. Submitted reports: ranges with counts, activity type, search, newest first, Prepared by visible
   at 390 px, empty state with Clear filters, stale-id notice.
8. Details dialog: metadata, activity list, original text with Copy. Focus returns to the row or the
   heading after Close, Escape, backdrop and browser Back, and for direct links.
9. Documents: uploads, requests, approvals, path actions and released attachments work for PCR Dept;
   other departments' records stay hidden.
10. Chief `/chief/pcr` with and without `?layout=workspace` is Classic and read-only; Chief document
    actions still work. Other departments get no workspace.
11. Light, Dark and System in both views under both OS settings; no horizontal overflow at 1366, 768
    and 390 px; no console errors.
12. Admin and Operations workspace regression checks pass.

## Risks

- `WorkspaceViewLink`, `MessageBox`, Login eligibility and the link helper are shared. Admin and
  Operations must be re-tested; the guard and the new props are inert without a provider or prop.
- Global CSS bundling: new rules stay under PCR root classes.
- Dialog focus: restore focus from an effect after the dialog is gone, never while it is still modal
  (Phase 2.2.1).

## Known limitations

- Chief report data comes from a separate seeded store and does not show reports filed in the same
  tab (Phase 2.2.3 decision 7).
- The activity types still need confirmation from the PCR Dept.
- Drafts are not kept across reload, sign-out or sidebar navigation. Draft protection covers only
  the explicit Classic/workspace view links.
- A personnel name typed but not added is dropped on submit without a warning (Phase 2.3.1).
- In the workspace discard prompt, Tab past the last button leaves the page once before returning:
  the shared `WorkspaceDialog` relies on the native modal dialog (Phase 2.3.1, 2 of 112 QA checks).
- The `NameChips` wiring for pending text is covered by browser checks only; the Node tests cover
  the helpers.

## Phase 2.3.1 correction: pending personnel text

Defect (independent review, P2, criterion 6). A name typed into "Add personnel to activity N" but
not added with Enter or Add was not unsaved work. `NameChips` kept that text in its own state,
`hasActivityContent` saw only added names, so the draft guard let "Try workspace view" and
"Original view" switch without asking and the typed name was lost. Reproduced in both directions at
1366 and 390 px before the fix.

Correction:
- `components/NameChips.jsx`: optional controlled mode. With `onInputChange`, the typed text comes
  from `input` and every change, including the clear after Add or a duplicate, goes through the
  callback. Without it the component keeps its own state as before; Operations passes neither prop.
- `pages/pcr/utils/reports.js`: each activity carries a form-only `personnelInput` (empty in
  `blankActivity`). `hasPendingInput` ignores whitespace-only text, and `isDraftDirty` counts it.
  `formToReport`, `validateReport`, `isDraftEmpty` and the report text don't read it, so the report,
  the clipboard, validation and the empty-preview placeholder are unchanged.
- `ActivityCard.jsx` (Classic) and `WorkspaceActivity.jsx` pass the text in and out. Because it
  lives on the activity object, removing, collapsing, Clear and submit handle it without
  registration or effects, and Classic's index-keyed activities no longer show a removed
  activity's typed name under the next one.
- Seven new tests in `tests/pcrReports.test.js`: pending-only drafts, whitespace and clearing,
  several activities and removal, added versus pending names, clean blank and reset forms, no
  pending text in the report, and activities without the field.

Accepted, recorded: typing a name in the Workspace now counts as editing the new draft, so it
dismisses the "Report submitted" confirmation like any other edit. Submitting with a typed but
unadded name still drops that text without a warning, as before this phase.

Results: lint clean; 99 tests pass (92 plus 7); build passes; both whitespace checks clean. Browser
checks at 1366 and 390 px in both views pass 50 of 50: pending text alone asks; Escape and Keep editing keep
the exact text and URL with focus back on the link (the page heading when the link sat in the
closed 390 px account menu); Discard switches and drops it; whitespace-only, cleared or removed
pending text switches without asking; an added name keeps the draft dirty; several activities keep
their own text through removal and collapse. Criterion 6 now passes.

Independent QA (112 checks; 110 pass): prompt, Keep editing, Escape and Discard in both views; focus
return; rapid adding, typing and removing with no text moved to the wrong activity; submitting with
a typed name leaves it out of the report, the confirmation text equals the preview, and Copy matches;
the form is clean after submit; Operations patroller chips (Enter, Add, duplicates, whitespace, clear
after submit) are unchanged; no console errors; no overflow at 390 px. The two remaining results are
not regressions: in the Workspace prompt, Tab past the last button leaves the page once before it
returns, because the shared `WorkspaceDialog` relies on the native modal dialog, which lets focus
reach the browser's own controls. Page content stays inert. Every Admin and Operations workspace
dialog has behaved this way since Phase 2.1, and the Classic prompt keeps focus inside.
