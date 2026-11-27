# Operations workspace implementation

## Goal

Use the shared shell at `/operations?layout=workspace`. Give Operations staff clear access to the departure form, live preview, team activity, and reports for teams that have returned.

## Implementation

1. Share the shell, appearance, toolbar, comparison link, and modal components. Pass each role its own destinations. Keep `RequireRole` and `OpsStoreProvider` mounted across Operations views.
2. Keep one form, team list, detail, and copy implementation. Add the workspace presentation around the existing controlled fields, validation, report formatters, and store actions.
3. Give the form and report preview separate panes at suitable widths. Stack them on narrower screens and give staff a toolbar shortcut to team activity. Keep `id` and comparison parameters when opening and closing details.
4. Show feedback for an invalid form, successful departure or return, and clipboard failures. Use the shared dialog for report details.

## Verification

- [x] Run lint and build.
- [x] Verify required-field focus, keyboard sector selection, duplicate detection, matching report and clipboard text, departure, return validation, completed reports, and the Out now empty state.
- [x] Compare the draft in both views and verify both role guards. Review the layouts at desktop, tablet, and phone widths in Light and Dark, and check the System setting.
- [x] Open Admin Overview, Requests, and Documents after moving shared components. Open and dismiss a form dialog.

## Files

- `client/src/pages/operations/OperationsLayout.jsx` and `InterventionsPage.jsx` keep the store and guard around both views and add the workspace composition.
- `client/src/pages/operations/Interventions.css`, `WorkspaceOperations.css`, and the existing form, detail, sector, patroller, and copy components provide the layouts and feedback.
- `client/src/components/Workspace*` and `client/src/utils/workspaceNavigation.js` hold the shared shell, toolbar, dialog, appearance styles, and comparison navigation. Admin entry points now import them from their shared paths.
