# Phase 5.1 design foundation

## Implementation

1. Define the workspace palette, type scale, spacing, radii, control sizes, focus, elevation, and icon tokens in `client/src/components/WorkspaceTheme.css`.
2. Apply them to shared controls and the existing alternative page styles. Keep the shell, panes, dialogs, and workflow structure in place.
3. Use the existing font resource for a development-only `font=inter` query on alternative routes. Change only the workspace font stack in that mode.
4. Validate lint, build, contrast, keyboard and touch states, role workflows, and phone reflow. Inspect rendered fonts and capture the review screenshots.

## Implemented tokens

### Color

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F5F5F7` | `#1C1C1E` |
| `--surface` | `#FFFFFF` | `#242426` |
| `--surface-2` | `#F2F2F6` | `#303033` |
| `--border` | `#DADAE2` | `#47474F` |
| `--border-strong` | `#B4B4C0` | `#63636E` |
| `--ink` | `#222228` | `#F3F3F5` |
| `--ink-2` | `#404049` | `#D8D8DF` |
| `--muted` | `#54545F` | `#B5B5BE` |
| `--blue` | `#215DAD` | `#2866B5` |
| `--blue-hover` | `#194D93` | `#245A9E` |
| `--blue-soft` | `#E1EDFC` | `#233C56` |
| `--info` | `#255789` | `#B5D5FF` |
| `--ok` | `#235B40` | `#A4D7B6` |
| `--warn` | `#714900` | `#F1CA89` |
| `--danger` | `#922D37` | `#F5AAB0` |
| `--ok-soft` | `#E7F3EB` | `#253A2E` |
| `--warn-soft` | `#FBF0DC` | `#3B3324` |
| `--danger-soft` | `#FAECEE` | `#422B30` |
| `--info-soft` | `#EAF2FC` | `#24384E` |
| `--neutral-soft` | `#EEEEF3` | `#333339` |
| `--workspace-sidebar` | `#EBEBF0` | `#2C2C2E` |
| `--workspace-toolbar` | `#F7F7FA` | `#29292C` |
| `--workspace-inspector` | `#F8F8FB` | `#29292D` |
| `--workspace-raised` | `#FFFFFF` | `#343437` |
| `--workspace-hover` | `#EEEEF3` | `#36363B` |
| `--workspace-pressed` | `#E4E4EB` | `#414148` |
| `--workspace-control` | `#E8E8EE` | `#35353A` |
| `--workspace-control-border` | `#777784` | `#868692` |
| `--workspace-selected-ink` | `#204E89` | `#B5D5FF` |
| `--workspace-selected-edge` | `#4272A7` | `#94C2FF` |
| `--workspace-focus` | `#1766C5` | `#94C2FF` |
| `--workspace-action-pressed` | `#153D77` | `#204D87` |
| `--workspace-action-danger` | `#922D37` | `#A33D48` |
| `--workspace-action-danger-hover` | `#77232C` | `#8A303B` |
| `--workspace-action-danger-pressed` | `#611C24` | `#722630` |
| `--workspace-disabled-text` | `#62626D` | `#AAAAB3` |
| `--workspace-disabled-fill` | `#E9E9EF` | `#303035` |
| `--workspace-overlay` | `#17171C5C` | `#08080AA6` |

Action text is `#FFFFFF`. The scrollbar thumb uses the control edge. Panel elevation is flat. Menus use a 4 px vertical offset and 14 px blur with `#17171C26` in Light and `#00000066` in Dark. Dialogs use an 8 px offset and 28 px blur with `#17171C33` and `#00000080`.

### Typography and controls

| Role | Size / line height at 100% |
|---|---|
| Metadata, dates and counts | 13 / 18 px |
| Labels, buttons and statuses | 14 / 20 px |
| Body, field values and report text | 15 / 22 px |
| Row titles and group headings | 15 / 21 px, semibold |
| Section and dialog titles | 18 / 24 px |
| Page and inspector titles | 22 / 28 px |
| Sign-in title and key totals | 24 / 30 px |

Type and line heights use rem values relative to the existing 15 px root. Weights are 400, 500 and 600. Body tracking is normal. Large headings can use −0.015em, and aligned dates, counts and clock values use tabular figures.

- Spacing uses 4, 8, 12, 16, 20, 24, 32, 40 and 48 px.
- Desktop control and field minimums are 36 px and 40 px. Touch sizing uses 44 px.
- Corner radii are 4 px for status marks, 6 px for controls, 8 px for grouped surfaces and 12 px for larger containers.
- The icon tokens are 14, 16, 20 and 24 px with a 1.75 stroke.
- The focus outline is 2 px with a 2 px offset by default. State transitions use 120 ms. Forced colors use system highlight and control colors, and reduced motion removes workspace transitions and animations.

### Contrast measurements

The following are WCAG relative-luminance ratios calculated from the implemented solid-color pairs. Text and essential visual cues are tested separately.

| Pair | Light | Dark | Target |
|---|---:|---:|---:|
| Body / canvas | 15.82:1 | 13.98:1 | 4.5:1 |
| Muted / sidebar | 6.29:1 | 6.85:1 | 4.5:1 |
| Muted / elevated | 7.47:1 | 6.10:1 | 4.5:1 |
| Muted / selected | 6.31:1 | 5.57:1 | 4.5:1 |
| Primary / default | 6.49:1 | 5.74:1 | 4.5:1 |
| Primary / hover | 8.32:1 | 6.93:1 | 4.5:1 |
| Primary / pressed | 10.68:1 | 8.49:1 | 4.5:1 |
| Destructive / default | 7.92:1 | 6.33:1 | 4.5:1 |
| Selection / tint | 7.05:1 | 7.52:1 | 4.5:1 |
| Selection stroke / tint | 4.22:1 | 6.17:1 | 3:1 |
| Information / tint | 6.64:1 | 7.95:1 | 4.5:1 |
| Success / tint | 6.97:1 | 7.53:1 | 4.5:1 |
| Warning / tint | 7.00:1 | 8.04:1 | 4.5:1 |
| Error / tint | 6.90:1 | 6.95:1 | 4.5:1 |
| Neutral status / tint | 8.87:1 | 8.85:1 | 4.5:1 |
| Disabled / tint | 4.98:1 | 5.69:1 | 4.5:1 |
| Control edge / canvas | 4.42:1 | 4.31:1 | 3:1 |
| Control edge / sidebar | 3.72:1 | 3.87:1 | 3:1 |
| Control edge / elevated | 4.42:1 | 3.45:1 | 3:1 |
| Control edge / segmented tray | 3.62:1 | 3.39:1 | 3:1 |
| Focus / canvas | 5.61:1 | 8.43:1 | 3:1 |
| Focus / elevated | 5.61:1 | 6.75:1 | 3:1 |

## Visual review

The PNG captures are in the Phase 5.1 visual review folder outside Git. Pair `05-requests-selected-light.png` with `19-compare-requests-inter-light.png`, and `07-documents-library-light.png` with `20-compare-documents-inter-light.png`. Each pair uses the same seeded content, route state, appearance and viewport. Only the font stack changes. The Inter preview uses the existing network font and is development-only.

The automated browser verified the computed font stacks and matched page content, base colors, type size and toolbar dimensions. The Windows computer-use session ended when it could not verify Edge's current URL. This left the Phase 5.1 DevTools glyph inspection and 200% browser zoom check unverified.
