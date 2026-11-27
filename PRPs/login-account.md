# Login and account settings implementation

## Goal

Give users a focused sign-in and grouped account settings in the alternative workspace, with a way to compare the original interface.

## Implementation

1. Share appearance storage, controls and PULIS logo assets across Login and the workspace shell.
2. Add an alternative sign-in at `/?layout=workspace`. Use the existing session lookup for inline demo feedback and submit through the same sign-in function. Carry `layout=workspace` through sign-in, sign-out and guard redirects.
3. Refine the workspace account menu and use the shared dialog for settings. Keep the original presentation reachable. Reuse validation and editing state while adding explicit field errors, focus, confirmations and read-only department and role in the workspace.
4. Run lint and build. Verify sign-in and sign-out for both roles, guard redirects, appearance persistence, settings, keyboard navigation, and responsive layouts. Capture full-size PNGs and verify their dimensions.

## Changes

- `Login.jsx` keeps the original sign-in and adds `WorkspaceLogin.jsx` and its stylesheet for the alternative view.
- `WorkspaceShell.jsx`, `WorkspaceAppearance.jsx`, `WorkspaceLogo.jsx`, `WorkspaceTheme.css`, and `useWorkspaceAppearance.js` share the logo and appearance preference across both entry points.
- `ProfileMenu.jsx`, `AccountModal.jsx`, its stylesheet, and the shared account field, profile, and password components present the account workflows.
- `SessionProvider.jsx` shares the demo username lookup with Login. `RequireRole.jsx` carries the view preference through redirects.

## Verification

- [x] Lint and build.
- [x] Browser checks for Admin and Operations sign-in, sign-out, both role guards, the original comparison, appearance persistence, and keyboard control.
- [x] Profile save and reset, field errors and focus, and the simulated password check. Reviewed the desktop and phone layouts and checked settings at 320 pixels for overflow.
- [x] Eleven PNG captures outside Git at 1920 × 1080 or 390 × 844.
