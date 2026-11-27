# Admin Requests workspace preview

## Goal

Deliver the approved Phase 1 shell and Requests workflow on `aemos`. Staff can compare both views without losing changes in the Admin store.

## Implementation

1. Use `layout=workspace` on `/admin/requests` to select the preview. Preserve `id` and `new` for deep links and creation. Keep the Admin provider and guard outside both presentations.
2. Add a scoped shell with role navigation, PULIS branding, an appearance selector, and a note about demo data. Reuse the existing account controls.
3. Present the queue and detail side by side at desktop widths. Show one pane at a time on phones and restore focus to the queue on return. Use the existing request state and share the create, release, and decline forms between presentations.
4. Give the forms keyboard access, readable validation messages, and focus return. Preserve the existing document eligibility, file upload, and paper handover rules.

## Phase 1.1 visual refinement

Refine the existing preview with an inset sidebar, a unified toolbar, neutral light and dark materials, and a quieter queue and inspector. Replace the appearance dropdown with native radio inputs in a segmented control. Keep the preview route, original view, Admin store, and request rules.

## Phase 1.2 unified Admin shell

Carry `layout=workspace` across Overview, Requests, and Documents, including links from Overview and query changes within Documents. Use one toolbar, sidebar, account menu, and appearance preference. Keep page actions in the toolbar for the alternative view and keep comparison links on all three routes. Preserve the existing page content, document forms, and shift editor.

## Verification

- [x] Run `npm --prefix client run lint` and `npm --prefix client run build`.
- [x] Check both views in the browser. Log a request, start preparation, exercise the three release methods, and check that decline requires a reason.
- [x] Check search, filters, detail and creation links, and the Admin guard. Confirm that each view sees changes made in the other.
- [x] Review desktop and phone widths in light and dark appearance. Check the System preference, keyboard access, modal dismissal, and return from mobile detail.
- [x] Navigate all three Admin modules from the sidebar and Overview shortcuts. Check browser history, comparison links, and appearance persistence.
- [x] Check document search, upload, review, and PDF forms. Verify shift edits and Requests actions against fictional data in the shared store.
