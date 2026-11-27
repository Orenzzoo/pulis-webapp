# Phase 5.4 implementation

## Audit

- Login has useful demo guidance and a password reveal control. Its submit button uses a separate timing.
- The shell has visible focus and role-aware navigation. Compact module changes can unmount the focused link. Account Settings belongs to two separate trigger components that hide at opposite breakpoints.
- Schedule editing has native modal containment and no visible save acknowledgement on Overview.
- Requests and Documents preserve their local filters. Opening a create or upload dialog drops the selected record URL. Switching records can reuse a scrolled inspector.
- Templates and PDF forms have meaningful validation and a real busy label. Document review already announces its current status, but cancellation can remove the focused button. Upload and PDF save open the record without an explicit acknowledgement.
- Operations shortcuts, dialog scrolling and copy feedback already serve their purpose. Keep the direction and use shared interaction timings.
- Profile and simulated password forms have inline success messages below the scrollable fields. Move that feedback to the visible action area in the workspace.

## Implementation and checks

1. Scope reusable motion to the alternative interface. Keep focus outlines immediate and use a single short entrance for panels, sheets and inspectors.
2. Use the shared native dialog for workspace requests and dismiss on a completed backdrop click. Centralize the workspace account sheet and restore focus to the visible trigger.
3. Preserve record location across dialog cancellation. Reset inspector scroll and make newly created records reachable by keyboard. Confirm saves through existing local feedback surfaces.
4. Run lint, build and the Git whitespace check. Test representative demo flows, viewport sizes, appearances, focus and reduced motion. Capture evidence outside Git and stop before Phase 5.5.
