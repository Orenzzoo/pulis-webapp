# Phase 5.5.1 implementation

## Goal

Help Operations staff identify the input that needs correction and find active teams on short office displays. Keep document review stages and account messages readable in narrow layouts.

## Implementation

1. In `InterventionForm.jsx` and the Operations styles, give the required Sector options their own validation state. Associate the error with the radio group and focus the first invalid control on submit. Keep the optional input outside that state in both views.
2. In `WorkspaceDocuments.css`, use the workspace inspector's available width to lay out review stages. Keep the wide tracker, metadata size, status labels, and state indicators.
3. In `InterventionsPage.jsx`, evaluate the existing activity-first order on short office displays. Retain it if more active teams fit before scrolling at 1366 × 768. Keep DOM and visual order aligned and keep both shortcuts.
4. In `AccountModal.css` and `WorkspaceShell.css`, resolve account field typography in one place using the workspace tokens and the Original view's fallback.

## Validation

Run lint, build, and the Git whitespace check. In the local preview, submit incomplete Operations forms in both views and check focus, the optional field, and the clipboard. Open all review statuses, resize the inspector, and open both account tabs at 320 px. Compare the requested viewports in Light and Dark. Save original browser captures outside the repository.
