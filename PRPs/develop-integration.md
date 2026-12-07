# Integrate origin/develop into aemos (Phase 2.2.3)

## Goal

Bring the team's `develop` work (messages, announcements, Chief of Police, six new department
roles, document paths and approvals, signatures, appearance settings, the Classic redesign, live
PDF previews, logic tests and CI) into `aemos` without losing the Admin and Operations workspace
view. Every upstream feature stays reachable from both views, and read-only pages stay read-only.

## Baseline

- `aemos` checkpoint 46b9bd3 (local tag `checkpoint/phase-2.2`), `origin/develop` 20981a0, merge
  base fa16d80, six commits on each side, 107 upstream files, 12 textual conflicts.
- No dependency changes: `package-lock.json` is identical; `package.json` only adds `test`.
- Work happens in the worktree `pulis-webapp-integration` on `integrate/develop-2.2.2`. The original
  working tree and `aemos` are not touched. Nothing is pushed.

## Decisions

1. Messages and Announcements join the Admin and Operations workspace navigation with badges. They
   open the Classic page, clearly labelled, with a way back to the workspace. The saved layout
   preference does not change. Workspace styling for them comes later.
2. Approval queues ("For our approval"), path selection on upload and path actions are part of the
   Admin and department workspace Documents pages.
3. New users default to System appearance. Saved preferences are kept.
4. Upstream's `ThemeProvider` and `pulis.appearance` are the only appearance store. A legacy
   `pulis.workspace.appearance` value is copied into `mode` only when no `pulis.appearance` exists;
   when both exist, the upstream preference wins. The legacy key is then removed.
5. The workspace follows appearance mode and reduced motion only. It keeps its own type scale,
   density, accent and corners. Glass and wallpapers never apply to the workspace. Classic
   customization stays available and is never overwritten.
6. Upstream's document visibility and routing rules stay as they are. Departments later on a path
   can see a document before their turn; this is recorded for teammate review, not changed. No
   unrelated department sees a document unless a path, a released request or a message attachment
   shares it.
7. Chief report data (interventions, PCR reports) comes from separate seeded stores and does not
   reflect reports filed in the same tab. This is recorded here and fixed in a dedicated phase
   before the Chief workflow is called complete. No store refactor during the merge.
8. Readability regressions caused by the merge are fixed now. Custom-accent contrast problems in
   upstream's settings go to a dedicated accessibility pass.
9. Upstream's Classic redesign, dashboard, TopBar and all functional additions are kept.
10. Local annotated tag `checkpoint/phase-2.2` on 46b9bd3. Not pushed.

## Merge procedure

1. `git merge --no-ff --no-commit origin/develop` in the worktree.
2. Resolve every conflict hunk by hunk. Never take a whole file from one side.
3. Review files Git merged automatically where both sides changed behavior.
4. Lint, test, build and whitespace checks; compare each resolved file with both parents; commit
   the merge on the integration branch.
5. Workspace compatibility and appearance work go in separate local commits.

## Conflict resolutions

| File | Resolution |
|---|---|
| `App.jsx` | Union of routes and imports. `/admin/requests` keeps our `RequestsPage`, which already sends Classic users to `?view=requests`. |
| `utils/documents.js` | Keep both additions. |
| `OperationsLayout.jsx`, `AdminLayout.jsx` | Union of navigation, with badges; workspace navigation gains Messages and Announcements. |
| `AccountModal.jsx` | Our split form structure plus upstream's Appearance tab. |
| `ProfileMenu.jsx` | Our menu plus upstream's Appearance item. |
| `UploadDocumentModal.jsx` | Our dialog structure plus upstream's path picker, validation, shared limits and `path` field. |
| `DocumentDetail.jsx` | Our version plus `mine` and `routeActions`; documents on a path show `RoutePanel` instead of Admin review. |
| `FormFillModal.jsx` | Upstream's live-preview flow as the base, with our workspace dialog, groups, preview surface and focus handling. |
| `AdminDashboard.jsx` | Our workspace branch plus upstream's new Classic body. |
| `admin/DocumentsPage.jsx` | Approvals view in both branches; path actions on every detail. |
| `DeptDocumentsPage.jsx` | Our view chooser passes `stationWide`; upstream's page becomes the Classic view. |
| `operations/ReportsPage.jsx` | Workspace view only inside a workspace shell; `readOnly` passed to both views. |

Auto-merged files to re-check: `InterventionDetail.jsx` (Log out hidden when `onLogOut` is absent;
our `ReportDetails` must pass nothing when read-only), `main.jsx` (both provider trees), `Login.jsx`.

## Permissions and visibility (frontend only)

All of this is filtering in the browser over shared mock data. It is not authorization. The
backend must check role and department on every route and every file download.

- Chief: station-wide visibility; reports read-only in every view and with any URL parameters;
  Chief sign-off and approvals at the Chief stop still work. Roles without a workspace don't show
  the workspace switch.
- Owning department: views its uploads and requests, resends returned documents, marks ready
  documents printed, sees a released request's document through its own request.
- Department at a stop on a path: sees documents on its path (upstream rule, unchanged), approves
  or returns at its current stop.
- Unrelated department: nothing, by list or by direct URL, except a document shared with it as a
  message attachment.
- Admin: everything, with Admin review on documents that are not on a path.

## Acceptance criteria

1. Lint, the 58 upstream tests plus new tests, build and both whitespace checks pass.
2. All ten roles sign in and reach every page they had on `develop`, in Classic view.
3. Admin and Operations workspace pages keep their Phase 2.1/2.2/2.2.1 behavior, including focus
   restoration and the responsive tracker.
4. Workspace Documents (Admin and department) show "For our approval", path selection on upload,
   and approve, return, resend, ready/printed and Chief sign-off where allowed.
5. Messages and Announcements are in the workspace navigation with badges, open the Classic page
   with a clear label and a way back, and don't change the saved layout preference.
6. Chief report pages are read-only with and without `?layout=workspace`; Chief document actions
   still work.
7. Direct URLs never show an unrelated department's record.
8. One appearance store; legacy preference migrated; Light, Dark and System work in both views
   under both OS settings; no glass or wallpaper in the workspace; reduced motion honored.
9. Live PDF preview, download and signatures work.
10. No horizontal overflow at 1366, 768 and 390 px; no console errors.

## Known limitations recorded

- Chief report stores are separate seeded copies (decision 7).
- Later-stop departments see documents before their turn (decision 6).
- Custom accent colors can fail contrast in Dark (decision 8).
- Messages, Announcements, Chief and new department pages have no workspace styling yet.

## Results (Phase 2.2.3)

Local commits on `integrate/develop-2.2.2`, none pushed:

| Commit | What |
|---|---|
| `7dc4ab6` | Merge of `origin/develop` (12 conflicts resolved hunk by hunk) |
| `abced0a` | This PRP |
| `b4f445f` | Workspace approvals, path actions, Messages and Announcements in the workspace navigation, read-only workspace reports, shell-gate helper, sign-in layout parameter only for Admin and Operations, access tests |
| `9f48b04` | One appearance engine: migration, System default, workspace guards against glass, wallpaper, density and font size |
| `fe8a613` | Review follow-ups: Classic reduced motion back to upstream behavior, `data-view` in a layout effect, safer waiting queue |
| `87f0f8d` | Navigation item layout, dark-mode badge contrast, signed-copy note |

Reduced motion: Classic follows the saved choice only, as on `develop`. The workspace follows the
saved choice and the device setting (its own `@media` rule).

Obsolete regression checks replaced in the Phase 2.2 suite: three Operations destinations became
five (decision 1); two Operations uploads became three (develop's seed adds one); the legacy
appearance key check became a `pulis.appearance` check (decision 4).

## Deferred

- Chief report stores are separate seeded copies (decision 7).
- Later-stop departments see documents before their turn (decision 6).
- Custom accent and bar colors are not contrast-checked: a light custom accent can fail 4.5:1 for
  white text on primary buttons, and the dark-mode lightening can fail on soft tints (decision 8).
- Messages, Announcements, Chief and the new department pages have no workspace styling yet.
- Route stepper sub-labels (10.5px) and route log (11.7px) are small; "Ready to print" wraps in
  narrow status columns.
- `admin/DocumentsPage.jsx` is over the 300-line guideline.
- Real PDF rendering in previews can't be confirmed in headless Chromium; signing a real PDF works.

## Phase 2.2.4 corrections

1. Messages lost the way back to the workspace. Picking a conversation called `setParams({ with })`
   and mobile Back called `setParams({})`, which replaced the whole query and dropped
   `from=workspace`, so the Classic notice and its Back to workspace link disappeared. Both now go
   through `withConversation` (`pages/department/utils/records.js`, built on `mergeParams`), which
   changes only `with`. Repeated unrelated parameters survive; a Classic visit never gains
   `from=workspace`. Tests: `tests/messagesQuery.test.js`.
2. Correction to this PRP. An earlier version listed "High contrast and a custom bar color still
   apply inside the workspace" as deferred. That came from a code review, not a reproduction, and it
   is wrong: high contrast only changes tokens on `<html>`, which `.workspace` redefines, and no
   workspace style reads `--bar`. Codex measured the workspace independently with Classic high
   contrast, custom bar colors, glass, wallpaper, typography, spacing and corner settings, and found
   no change in its appearance.
