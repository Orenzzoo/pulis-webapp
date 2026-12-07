# Department Documents workspace (Phase 2.2)

## Goal

A workspace version of the shared department Documents page (`/operations/documents`, later
`/pcr/documents`). Operations uses it now; PCR gets it in Phase 2.3 by adding its workspace shell,
without changing this page. Documents joins the Operations workspace navigation, and the temporary
Classic fallback from Phase 2.1.1 is removed.

## Decisions

- One route and one navigation item. "Our uploads" and "Our requests" are sections switched by
  `?view=requests`, the same URL as Classic, with an in-page section switch.
- Document and request details open in a side inspector. On phones the inspector replaces the list,
  with a back action.
- Department-only components under `client/src/pages/department/`. Admin's workspace components are
  not changed or made configurable; only their CSS classes are reused.
- The page renders the workspace view only when `layout=workspace` is set and it is inside the
  workspace shell (`WorkspaceShellContext`). PCR has no shell yet, so `/pcr/documents?layout=workspace`
  stays Classic.
- Classic keeps its current URL behavior and presentation. Its code moves, unchanged, into an inner
  component in the same file.
- Filters and search are local state. The URL holds the section (`view`), the selected record (`id`)
  and an open dialog (`new=upload|request`).

## Scope

In scope:
- Both sections: status filters with counts, search, existing sort orders, rows, empty states.
- Inspectors: `DocumentDetail` in workspace mode with no review actions; `MyRequestDetail` with a new
  workspace mode (tracker, facts, history; released files through `DocumentAttachment`).
- Dialogs: `UploadDocumentModal` (existing workspace mode) and `RequestDocumentModal` with a new
  workspace mode. Workspace placeholder text is generic ("e.g. Certificate of Employment").
- Unavailable-record notices for stale ids and for ids from another department.
- Documents in the Operations workspace navigation; removal of the fallback redirect, notice,
  `decodeRoutePath` and the notice styles.
- Cross-page link rules for Operations (see URL rules).
- Light, Dark and System; 1366, 768 and 390 px.

Out of scope: the PCR workspace shell and pages (Phase 2.3), changes to Admin components, changes to
shared components other than additive use, `RecordsProvider`, authentication, branding, PDF templates,
Classic corrections, the Phase 2.4 list.

## Permissions and data isolation

- Department users never get review actions: no `onAdvance` or `onDecline` is passed to
  `DocumentDetail`, and Admin's `RequestDetail` is not used.
- Selected documents and requests are looked up only in the signed-in user's department records. A
  valid id from another department shows the unavailable notice and exposes no title, attachment,
  history or metadata.
- One exception, kept from Classic: a released request shows the document Admin released for it,
  which usually belongs to Admin Dept. That document is looked up by the request's `documentId`
  only after the request itself was found in the department's own requests, so no other record
  can be reached from the URL.
- These are frontend-only restrictions in a demo with mock data. `RecordsProvider` performs no role
  checks. They are not a substitute for backend authorization, which must check the role and
  department on every API route.

## URL rules

- Every workspace URL write merges into the current query, so `layout=workspace` and unrelated
  parameters (including repeated ones) survive.
- Switching sections sets or clears `view` and clears `id` and `new`.
- Opening a dialog sets `new` and keeps `view` and `id`. Cancel, Escape and close remove only `new`.
- After a successful upload or request: switch to the matching section, clear filters and search,
  set `id` to the new record, remove `new`, show a status message, focus the inspector heading.
- Links from Documents to other Operations pages drop `view`, `new` and `id`. Links between
  Operations pages drop `view`, `new` and `id` as well (`opsWorkspaceDestination`).
- The shared sidebar drops all parameters when switching pages. It is not changed in this phase.
- Canonical, trailing-slash, mixed-case and encoded Documents paths all render the workspace page.

## Implementation

1. `pages/department/utils/records.js` (new): filter, sort and count helpers used by both views, and
   the department URL helpers.
2. `pages/department/DeptDocumentsPage.jsx`: chooses the view. Classic becomes an inner component in
   the same file, moved without logic changes.
3. `pages/department/components/MyRequestDetail.jsx` and `RequestDocumentModal.jsx`: additive
   `workspace` modes; Classic stays the default.
4. `pages/department/components/WorkspaceDeptDocuments.jsx`, `WorkspaceDeptList.jsx` and
   `pages/department/WorkspaceDeptDocuments.css` (new): the workspace page, list and inspector, with
   every rule under one root class.
5. `pages/operations/OperationsLayout.jsx`: add Documents to the workspace navigation, then remove the
   fallback. `pages/operations/WorkspaceReports.css`: remove the notice styles.
   `pages/operations/utils/reports.js`: `opsWorkspaceDestination` also drops `view` and `new`.

## Acceptance criteria

1. The Operations workspace sidebar and the 390 px navigation list Intervention reports, Submitted
   reports and Documents.
2. Both sections match Classic: filters, counts, search fields, sort orders, empty states.
3. `layout=workspace` and unrelated parameters survive section switches, selection, closing details,
   opening and cancelling dialogs, submission, Back, Forward, reload and direct links.
4. Upload validation works; a successful upload creates an "In review" record under the user's
   department, selected and visible.
5. Request validation works; a successful request creates a "Pending" record, selected and visible.
6. New records appear for Admin in the same tab; Admin's review steps show on the department page.
7. No review actions on department pages; another department's record id shows the unavailable notice.
8. `/pcr/documents?layout=workspace` renders the Classic PCR page and stays fully usable.
9. Canonical, trailing-slash, mixed-case and encoded Documents URLs render the workspace page;
   signed-out, Admin and PCR users are redirected as before with `layout` kept.
10. Dialogs close with Escape and Cancel; focus returns to the trigger, the row or the heading.
11. Light, Dark and System are readable, including the tracker and the attachment preview.
12. No horizontal overflow at 390, 768 or 1366 px.
13. Classic department pages, Admin workspace and Operations reports show no regressions.
14. Lint, build and both whitespace checks pass; no console errors.

## Regression risks

- URL writes that replace the query drop `layout`. Use one merge helper for every workspace write.
- Global CSS bundling. Scope new rules under one root class; don't restyle `.documents` or `.detail`.
- Shared `workspace` props on `DocumentDetail` and `UploadDocumentModal` are used by Admin. Use them
  as they are; re-test Admin's document and request flows.
- Uploaded files use object URLs that are never revoked. Existing behavior; don't revoke on unmount.

## Known issues, not fixed here (Phase 2.4)

- Classic dialogs don't close with Escape.
- File type is only filtered by the file picker, not validated.
- Section tab counts use totals while status counts follow the search.
- Classic search isn't cleared after creating a record, which can hide the new record.

## Phase 2.2.1 corrections

The independent review found two blockers. Both are fixed in department files only; no shared
component changed.

1. Dialog dismissal lost keyboard focus (criterion 10). Cancel and the close button called the page's
   close handler directly. It updated the URL and moved focus in the next animation frame, while the
   native modal dialog was still open, so focus outside it was blocked and then fell to the page body
   when the dialog was removed. Browser Back had the same result. Escape and backdrop clicks worked
   because `WorkspaceDialog` closes the native dialog before calling the handler.
   Fix in `WorkspaceDeptDocuments.jsx`: closing only removes `new` (with `replace`). One effect, keyed
   on the dialog parameter, restores focus after React has removed the dialog: to the button that
   opened it, or, for a direct dialog URL, to the selected record's heading, then the page heading.
   After a successful submission it leaves focus on the new record's heading, falling back to the page
   heading if that record isn't shown.
2. The request tracker broke in narrow inspectors (768 and 820 px). The department rule that sets
   three columns overrode the narrow-inspector single column, while the narrow vertical step and
   connector rules still applied. Fix in `WorkspaceDeptDocuments.css`: the three-column rule applies
   only when the inspector is wider than 20rem (`@container document-inspector (width > 20rem)`), the
   exact complement of the shared narrow rule. Admin and document trackers are unchanged.

Verification, with fictional data:
- Both dialogs, opened from the primary and secondary toolbar buttons (mouse and Enter) and from
  direct URLs, dismissed with Cancel, the close button, Escape, a backdrop click and browser Back:
  focus returns to the opening button, or to the selected record's heading for a direct URL.
  Selection, filters, search and repeated parameters are kept, and Back doesn't reopen a cancelled
  dialog. Successful upload and request submissions focus the new record's heading.
- Request trackers (in progress and released) at 1366, 1024, 900, 820, 768, 700, 600 and 390 px in
  Light and Dark: three columns when the inspector is wider than 20rem, one column at or below it,
  with no overlap or clipping. The switch happens between 20.000rem (one column) and 20.067rem
  (three columns). Document trackers in the Operations and Admin inspectors are unchanged.
- Results: the targeted check suite went from 24 failures (16 focus, 8 tracker) to 103 of 103
  passing; pending and declined trackers pass at 1366 and 768 px in Light and Dark; the Phase 2.2
  suite passes 58 of 58; the Phase 2.1 Operations suite fails only the five checks that expected the
  removed fallback or two navigation items. Lint, build and whitespace checks pass, with no console
  errors.
