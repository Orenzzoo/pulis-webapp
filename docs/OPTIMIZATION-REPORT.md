# PULIS Frontend Optimization Report

Date: 2026-12-09 · Branch: `ricardo` · Scope: Frontend only (`client/`). No database, Supabase, or backend files changed, and no npm packages were added.

## Measured Bundle Results

Comparing `npm --prefix client run build` before and after the changes:

| Bundle chunk | Before | After | Change |
|---|---:|---:|---:|
| `AdminStoreProvider` (loaded by Admin and Chief) | 87.39 kB (28.39 kB gzip) | 12.15 kB (4.16 kB gzip) | -86% |
| Shared `Admin` UI chunk (`TopBar` and common UI) | 30.12 kB (9.57 kB gzip) | 15.49 kB (5.76 kB gzip) | -49% |
| `DocumentsPage` | 28.85 kB (7.61 kB gzip) | 20.88 kB (5.72 kB gzip) | -28% |
| `UploadDocumentModal` / `DocumentDetail` chunk | 22.41 kB (7.35 kB gzip) | 17.55 kB (5.67 kB gzip) | -22% |
| App entry (`index.js`) | 309.07 kB (98.29 kB gzip) | 52.66 kB (17.29 kB gzip) | Split from cached vendor chunks (`vendor-react` 218.75 kB, `vendor-router` 39.24 kB) |
| Login logo downloads | 2 PNGs (~219 kB) | 1 PNG (~94 to 125 kB) | -43% to -57% |

---

## What Changed, Why, Pros, and Cons

### 1. Lazy-Loaded PDF Form Templates
- **Files:** `client/src/pages/admin/data/formCatalog.js`, `client/src/pages/admin/data/formTemplates.js`, `client/src/pages/admin/data/forms/localDefaults.js`, `client/src/pages/admin/store/AdminStoreProvider.jsx`, `client/src/pages/admin/components/FormsView.jsx`, `client/src/pages/admin/components/FormFillModal.jsx`, `client/tests/formCatalog.test.js`
- **Why:** `AdminStoreProvider` imported all 18 fillable form schemas (~105 kB of raw JavaScript) upfront. Every Admin page and every Chief page downloaded all PDF form layouts even when the user never opened the Forms tab.
- **What we changed:** Split form metadata (`id`, `name`, `description`, `category`, `docType`, `fieldCount`) into `formCatalog.js` with a dynamic `loadFormTemplate(id)` loader. Guarded Vite's `import.meta.glob` in `localDefaults.js` so `formCatalog.test.js` checks all 18 forms in Node tests. Each form file now loads only when a user clicks **Fill out**.
- **Pros:**
  - Cuts `AdminStoreProvider` from 87.39 kB to 12.15 kB (-86%).
  - Speeds up initial loads on Admin Home, Attendance, Accounts, Messages, and all Chief pages.
  - Keeps `formTemplates.js` intact and enforces exact catalog sync for all 18 forms in `npm test`.
- **Cons:**
  - **Two places to update when changing forms *(Very low risk)*:** Adding a form or editing its name, description, category, or fields now touches both `data/forms/<file>.js` and `formCatalog.js`. `npm --prefix client run test` (and CI) fails automatically if any of the 18 forms drift.
  - **First-open chunk fetch *(Very low risk)*:** Opening a specific form for the first time fetches a 5 to 14 kB chunk and briefly shows `Loading form…` on slow networks instead of rendering from memory in 0 ms. The browser caches the chunk after the first open.

### 2. Lazy-Loaded Modals, Vendor Chunking, Single Login Logo, and Error Recovery
- **Files:** `client/vite.config.js`, `client/src/components/LazyModal.jsx`, `client/src/components/ProfileMenu.jsx`, `client/src/components/RoutePanel.jsx`, `client/src/pages/admin/DocumentsPage.jsx`, `client/src/pages/Login.jsx`, `client/src/pages/Login.css`, `client/src/components/ErrorBoundary.jsx`, `client/src/App.jsx`, `client/src/index.css`
- **Why:** Every logged-in user downloaded `AccountModal` (with Appearance and ColorWheel), every department downloaded the Chief-only `SignOffDialog`, `DocumentsPage` bundled `FormFillModal` eagerly, `Login.jsx` mounted both light and dark logo `<img>` tags in the DOM, and `App.jsx` had no error boundary and a blank `<Suspense fallback={null}>`.
- **What we changed:**
  - Wrapped `AccountModal`, `SignOffDialog`, and `FormFillModal` in `React.lazy` plus a shared `LazyModal` wrapper that renders a compact loading dialog and isolates chunk-load errors inside the modal.
  - Split React, React Router, and Supabase into separate vendor chunks in `vite.config.js`.
  - Rendered only the active theme logo in `Login.jsx` using `useTheme().dark`.
  - Added `ErrorBoundary` and a visible `Loading…` Suspense fallback in `App.jsx`.
- **Pros:**
  - Smaller first-load JavaScript for every role.
  - Immediate loading feedback and isolated retry on slow or interrupted links without losing page state behind the modal.
  - Returning users keep `vendor-react` and `vendor-router` cached in the browser when app code updates.
  - Login downloads one logo instead of two.
  - Runtime or chunk errors show a reload card instead of a blank white screen.
- **Cons:**
  - **Network fetch on first modal click *(Low risk)*:** Clicking **Edit account**, **Sign off**, or **Fill out** for the first time requests its modal chunk over the network instead of opening from memory immediately. If the network drops after login and before that modal has been opened once, `LazyModal` shows a retry card instead of opening the form.
  - **Extra modal wrapper to maintain *(Very low risk)*:** Adding `LazyModal.jsx` alongside `ErrorBoundary.jsx` means future lazy modals should wrap in `<LazyModal onClose={...}>` rather than raw `<Suspense fallback={null}>`.
  - **ThemeProvider dependency on Login *(Very low risk)*:** Picking the login logo via `useTheme().dark` assumes `ThemeProvider` controls dark mode. Manually toggling `data-theme="dark"` in browser DevTools without `ThemeProvider` will not swap the logo (no effect on normal users).

### 3. Reduced React Re-Renders and Idle CPU Work
- **Files:** `client/src/records/constants.js`, `client/src/records/mockRecords.js`, `client/src/records/MockRecordsProvider.jsx`, `client/src/messages/MessagesProvider.jsx`, `client/src/announcements/AnnouncementsProvider.jsx`, `client/src/announcements/reducer.js`, `client/src/pages/operations/store/OpsStoreProvider.jsx`, `client/src/pages/pcr/store/PcrStoreProvider.jsx`, `client/src/pages/department/DepartmentLayout.jsx`, `client/src/components/GlobalSearch.jsx`, `client/src/search/useSearchItems.js`, `client/src/components/TopBar.jsx`, `client/src/pages/admin/utils/useNow.js`, `client/src/pages/admin/AdminDashboard.jsx`, `client/src/pages/chief/ChiefOverview.jsx`, `client/src/pages/admin/DocumentsPage.jsx`, `client/src/pages/department/DeptDocumentsPage.jsx`, `client/src/pages/admin/components/RequestsView.jsx`, `client/src/pages/department/components/Conversation.jsx`, `client/src/pages/admin/AttendancePage.jsx`
- **Why:**
  - `GlobalSearch` built search indexes across all stores even while closed and re-grouped results on every mouse hover.
  - `DepartmentLayout` recreated its `nav` array every render, invalidating search memos on all six department roles.
  - `useNow(30_000)` ran a 30-second timer even in hidden tabs and re-ran unmemoized dashboard calculations on every tick.
  - Store `actions` objects depended on mutable list state, causing effects like `MessagesPage`'s `markRead` to re-run whenever any message arrived.
  - `DeptDocumentsPage` filtered and sorted both documents and requests on every render regardless of the active tab.
- **What we changed:**
  - Extracted stable domain constants (`DEPARTMENTS`, `CHIEF_OFFICE`, `CHAT_PARTIES`, `DOC_TYPES`) into `records/constants.js`.
  - Deferred `useSearchItems` indexing until search is open or has text, used `useDeferredValue`, memoized grouped results, and removed `results.indexOf(item)` inside nested loops.
  - Memoized `nav` in `DepartmentLayout`, paused `useNow` when tabs are hidden, stabilized store `actions` using refs (updated synchronously on create so rapid back-to-back calls cannot collide on IDs), short-circuited no-op `announcement/read` dispatches, and memoized filter/count/sort work across dashboards and tables.
  - Passed `now` into `greeting(now)` on `AdminDashboard` so the greeting stays current across long shifts.
- **Pros:**
  - Smoother typing in search and filters on older station PCs.
  - Zero background timer churn when the browser tab is minimized or inactive.
  - Fewer wasted re-renders across shared layouts and messaging threads.
- **Cons:**
  - **Boilerplate vs. immediate gain *(Low risk)*:** `useMemo` blocks and `latestRef` syncing make store and page code slightly longer, while saving only microseconds on today's small mock datasets (~14 documents, ~56 personnel). The noticeable speedup arrives once real station records grow into the hundreds or thousands.
  - **Merge-conflict surface *(Medium risk until merged to `develop`)*:** Because memoization and ref updates touch shared pages (`AdminDashboard`, `ChiefOverview`, `DocumentsPage`, `DeptDocumentsPage`, `RequestsView`, `AttendancePage`, `Conversation`) and 5 store providers, concurrent teammate edits on those functions can trigger merge conflicts when merging into `develop`.

### 4. Fixed Memory Leaks and Uncleaned Timers
- **Files:** `client/src/pages/admin/utils/usePdfPreview.js`, `client/src/pages/department/components/Composer.jsx`, `client/src/components/MessageBox.jsx`, `client/src/pages/admin/components/LoginSlipModal.jsx`
- **Why:** Chat photo previews in `Composer` called `URL.createObjectURL` without revoking URLs on unmount or thread switch, and closing `FormFillModal` while a PDF preview was rendering leaked the resulting Blob URL. Copy buttons also left `setTimeout` timers uncleaned on unmount or repeated clicks.
- **What we changed:** Revoked remaining photo preview URLs on unmount in `Composer`, invalidated in-flight PDF preview builds on unmount in `usePdfPreview`, and stored timer IDs in refs to clear on unmount and re-click.
- **Pros:**
  - Stops browser RAM growth during 8 to 12 hour shifts when staff preview PDFs or attach photos repeatedly.
  - Eliminates stale timer callbacks after closing modals or navigating away.
- **Cons:**
  - **Ref wiring during future edits *(Very low risk)*:** Cleanup hooks in `Composer`, `usePdfPreview`, `MessageBox`, and `LoginSlipModal` rely on refs (`attachmentsRef`, `timerRef`, `latest.current`). If future changes add another `URL.createObjectURL` call or `setTimeout` without routing it through those refs, a leak can return.

### 5. Fixed Async UI Bugs, Validation, CSS Breakage, Dark Mode, Mobile, and Keyboard Access
- **Files:** `client/src/components/AccountModal.jsx`, `client/src/components/UploadDocumentModal.jsx`, `client/src/components/ApprovalsTable.jsx`, `client/src/components/SignaturePad.jsx`, `client/src/components/SignOffDialog.jsx`, `client/src/components/RoutePanel.jsx`, `client/src/pages/admin/components/FormFillModal.jsx`, `client/src/pages/admin/components/ShiftModal.jsx`, `client/src/utils/useEscapeKey.js`, `client/src/pages/admin/Admin.css`, `client/src/pages/operations/Interventions.css`, `client/src/pages/admin/Documents.css`, `client/src/pages/admin/Accounts.css`, `client/src/pages/admin/Requests.css`, `client/src/pages/department/Messages.css`, `client/src/styles/routes.css`, `client/src/styles/themes.css`, plus remaining modals (`NewRequestModal`, `AttachDocumentModal`, `RequestDocumentModal`, `InterventionModal`, `ReportModal`, `AccountDetailModal`, `AccountFormModal`, `ImageViewer`)
- **Why:**
  - `FormFillModal`, `RoutePanel`/`SignOffDialog`, and `AccountModal` did not `await` or catch async save callbacks, risking swallowed errors or closing dialogs before saves finished.
  - `UploadDocumentModal` checked file size but not file type.
  - `ShiftModal` allowed saving identical start and end hours, creating a broken 24-hour split shift.
  - `.btn--ok` existed only in `Interventions.css` (missing on PCR pages), `.toolbar` was missing on direct `/admin/attendance` reloads, and `.panel__title` had no styles.
  - On phones (`<= 760px`), `Requests.css` overrode `Accounts.css` grid areas and overlapped the Status pill with **View**.
  - In dark mode, `SignaturePad` drew navy `#0b1d51` ink on a dark navy canvas, and 10 active accent controls lacked contrast overrides.
  - `Messages.css` and `Requests.css` did not account for the height of `AnnouncementBanner`.
  - 10 of 14 modals lacked Escape-to-close, and pressing Escape in `GlobalSearch` bounced focus back into the input and reopened the listbox.
- **What we changed:**
  - Awaited async saves with `try/catch` and proper busy/error states in `FormFillModal`, `RoutePanel`, and `AccountModal` (with `noValidate` on `ProfileForm`).
  - Added client-side PDF/JPG/PNG/Word extension validation to `UploadDocumentModal`, empty-history guard to `ApprovalsTable`, and `start === end` validation plus ARIA labels to `ShiftModal`.
  - Added a `ResizeObserver` to `SignaturePad` so strokes stay aligned with the pointer on resize, gave the pad and saved preview a white paper background so navy ink stays readable in dark mode, and added `--paper-muted` in `index.css` for the pad hint text.
  - Moved `.btn--ok` to shared `Admin.css`, imported `Requests.css` in `AttendancePage.jsx`, styled `.panel__title`, fixed `Accounts.css` mobile specificity, added dark-mode contrast rules to `themes.css`, fixed Gantt pinned labels for glass mode, switched `Messages` to a flex `100dvh` layout so any single- or multi-line `AnnouncementBanner` fits cleanly, and adjusted `Requests` slide-over offset when `.annbanner` is shown.
  - Created `useEscapeKey` (using a ref to avoid listener churn) and wired Escape dismissal across all modals plus WAI-ARIA combobox Escape behavior in `GlobalSearch` (first Escape closes the list, second Escape clears the query).
- **Pros:**
  - Real errors surface cleanly instead of failing silently.
  - Consistent styling on PCR pages, direct Attendance reloads, mobile screens (375px), dark mode, and glass mode.
  - Predictable keyboard dismissal across every modal and global search.
- **Cons:**
  - **Modern browser requirement for `:has()` *(Very low risk)*:** `.admin:has(.messages)` and `.admin:has(.annbanner)` need Chrome/Edge 105+, Firefox 121+, or Safari 15.4+. On an older browser, `:has()` is ignored and Messages falls back to full-page scrolling instead of locking to `100dvh`. PULIS already uses `color-mix()` across its themes, which requires Chrome 111+.
  - **Mid-stroke canvas scaling on resize *(Very low risk)*:** If the Chief drags the browser window to a new size halfway through drawing a signature, `SignaturePad` scales the existing raster strokes into the resized canvas, softening the lines slightly until **Clear** is clicked.
  - **Client-side file check is UX only *(Low risk)*:** Extension validation in `UploadDocumentModal` stops accidental wrong uploads before hitting the network, but a renamed file can still bypass it. Real security still depends on server-side and storage MIME validation.
  - **Shared CSS merge-conflict risk *(Medium risk until merged to `develop`)*:** Editing `Admin.css`, `Requests.css`, `Messages.css`, and `themes.css` can conflict with active teammate UI branches until merged into `develop`.

### 6. Removed Verified Dead CSS Rules
- **Files:** `client/src/pages/admin/Admin.css`, `client/src/pages/admin/Documents.css`, `client/src/pages/admin/components/ScheduleTimeline.jsx`
- **Why:** Five CSS selector groups (including unreachable `.gantt.is-expanded` and duplicate `.viewtabs button` / `.topbar__search` rules) shipped unused styles to every user.
- **What we changed:** Removed dead and duplicate CSS rules along with the unreachable `expanded` branch in `ScheduleTimeline.jsx`. Kept existing helper JS exports intact so teammate branches stay safe (Vite already tree-shakes unused JS exports in production builds).
- **Pros:**
  - Smaller CSS payload and less dead code for teammates to maintain, with zero risk of breaking helper imports on other branches.
- **Cons:**
  - **Re-adding expanded Gantt later *(Very low risk)*:** Removing `.gantt.is-expanded` and the unused `expanded` prop in `ScheduleTimeline.jsx` means a future "Expand schedule" feature will need to restore those styles from git history or style them fresh.
  - **Slightly wider JS module exports *(Zero runtime risk)*:** Leaving the 9 unused helper exports in place keeps IDE autocomplete showing a few internal-only helpers (`hexToRgb`, `requestRank`, `SEARCH_GROUPS`, etc.), at 0 kB production cost since Vite tree-shakes them.

---

## Verification

- `npm --prefix client run lint`: Passed (0 errors).
- `npm --prefix client run test`: Passed (94/94 tests, including new `formCatalog.test.js` and `announcements.test.js` identity check).
- `npm --prefix client run build`: Passed in 922 ms.
- Browser check (`http://localhost:5173`): Verified Login single-logo render, Admin Home & ShiftModal validation/Escape, lazy-loaded FormFillModal + UploadDocumentModal, direct `/admin/attendance` reload, `/admin/accounts` at `375x812` mobile width, Global Search results + two-stage Escape, Dark mode + Chief lazy-loaded `SignOffDialog` white signature pad, `LazyModal` opening/closing `AccountModal`, and `/pcr` + `/pcr/messages` (desktop `1280×800` and phone `375×812` with urgent `AnnouncementBanner`) with zero console errors.
