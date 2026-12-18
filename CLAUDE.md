# PULIS – Project Rules

Police Unified Local Information System for **PNP San Jose del Monte City Police Station**.
Departments upload documents and request documents from each other, replacing paper
sorting and manual routing. First user role being built: **Admin**.

## Project awareness
- Read `docs/PRD-PULIS-MVP.md` and `docs/TechDesign-PULIS-MVP.md` when they exist before
  starting a feature. They hold the agreed scope and architecture.
- For a feature with more than a few files, use the PRP flow: copy `INITIAL.md` to
  `PRPs/<feature>-initial.md` and fill it in, run `/generate-prp PRPs/<feature>-initial.md`,
  review the PRP, then `/execute-prp PRPs/<feature>.md`. `INITIAL.md` stays a blank template.
- Team workflow and setup: `docs/TEAM-GUIDE.md`.
- Never assume missing requirements (document types, approval chains, ranks, department
  names). Ask. Police workflows vary by station.

## Git workflow
- Each teammate works on their own branch (`renz`, `kai`, `ricardo`).
- `develop` is where finished work is merged at the end of the day or when a piece is done.
- `main` is untouched until a release.
- Commit and push only when asked. Never force-push `develop` or `main`.

## Stack
- **Frontend:** React 19 + Vite in `client/`. Routing with `react-router-dom`. Icons from
  `lucide-react`. Plain CSS files per page (no Tailwind, no CSS-in-JS).
  Fillable forms become PDFs in the browser with `pdf-lib` (`client/src/pages/admin/utils/pdf.js`
  and `pdfBoxes.js`; templates in `data/forms/`, listed in `data/formTemplates.js`); it's
  lazy-loaded, so keep it out of eager imports.
- **Backend:** Supabase (Postgres, Auth, Storage), called straight from React; no server of our own.
  Schema in `supabase/migrations/`. See `docs/TechDesign-PULIS-MVP.md` for the data model, RPCs and build order.
- Each role's pages read and write through a store (`pages/admin/store/`, `pages/operations/store/`,
  `pages/pcr/store/`, plus the shared `records/` and `messages/`).
  Documents and requests are shared by every role in `client/src/records/` (RecordsProvider at the
  app root, `useRecords()`), so a department's upload or request shows up for Admin in the same tab. Pages never
  import mock data directly; only the store does. A live slice has a Live provider (Supabase) and a Mock one;
  without `client/.env` every store runs on mock data.
- Sign-in is Supabase Auth when `client/.env` is set; a new account must reset its password on first
  login. Without `client/.env` it falls back to the mock in `session/mockUsers.js`, where nothing is
  checked: `ops.staff` opens Operations, `pcr.staff` opens PCR, `chief` opens the Chief of Police (/chief, read-only), `<dept>.staff` opens the other six departments (`session/departmentRoles.js`, shared `DepartmentLayout`), anything else (even blank) opens Admin. `RequireRole` keeps each role on its own pages; RLS is what protects the data.

## Structure
```
client/src/
  App.jsx                    routes
  index.css                  theme tokens (colors, radius, font); dark/glass/accents etc. in styles/themes.css + theme/
  components/                shared by every role: TopBar, ProfileMenu, AccountModal, MessageBox, NameChips,
                             DocumentDetail, UploadDocumentModal
  records/                   documents + requests store shared by all roles (mockRecords.js is the seed); paths: utils/routes.js
  messages/                  department-to-department messages store (MessagesProvider at the app root, useMessages())
  schedule/                  duty schedules by date range (ScheduleProvider at the app root, useSchedule()); helpers in utils/schedule.js
  data/station.js            station name and hashtags printed on group-chat reports
  styles/report-page.css     layout for the form + preview report pages (Operations, PCR)
  session/                   sign-in: SessionProvider (Supabase Auth, mock fallback), useSession, RequireRole, mockUsers
  lib/                       Supabase client wrapper (null when client/.env is absent), audit.js (log_event)
  utils/                     shared helpers: account.js, date.js, documents.js, messages.js, requests.js
  pages/Login.jsx
  pages/admin/               Admin role (/admin): dashboard, documents (tabs: all documents, requests, forms)
    AdminLayout.jsx          role guard + store provider + TopBar + <Outlet/>
    Admin.css, Requests.css, Documents.css   (also the base styles other roles import for now)
    components/  store/  data/  utils/
  pages/operations/          Operations role (/operations): intervention report + submitted reports list
    OperationsLayout.jsx, InterventionsPage.jsx (/operations), ReportsPage.jsx (/operations/reports), Interventions.css
    components/  store/  data/  utils/
  pages/schedule/            SchedulePage: Operations makes duty schedules (/operations/schedule), Admin and Chief read them
  pages/department/          pages every department role reuses: DeptDocumentsPage (uploads + requests),
                             MessagesPage (/<role>/messages, Admin included)
  pages/pcr/                 PCR role (/pcr): daily activity report + submitted reports list; pages/chief/ = Chief (/chief), read-only
    PcrLayout.jsx, DailyReportModule.jsx (/pcr), ReportsModule.jsx (/pcr/reports), PcrModule.css
    components/  store/  data/  utils/
```
- Departments (official, from the station): Admin, PCR, Logistics, Police Clearance, TOC, Inves,
  HRAU, WCPD, Operations. Listed in `records/mockRecords.js` (`DEPARTMENTS`) as "… Dept". The Chief is `CHIEF_OFFICE`, chat only.
- One folder per user role under `pages/`. A component moves to `client/src/components/`
  once a second role needs it.
- Keep files under ~300 lines. Split by component.
- Files that export React components export only components (eslint `react-refresh` rule).
  Put helpers in `utils/`.

## Design
- Modern, card-based UI: light gray page (`--bg`), white cards with 1px `--border` and a
  small shadow, 12–16px radius. No solid-color blocks or all-caps pill buttons.
- Colors come from the tokens in `client/src/index.css`: navy `--navy` (top bar), PNP blue
  `--blue` (primary buttons, links), gold `--gold` (small accents only). Use `var(--…)`;
  don't hardcode new colors without adding a token.
- Status colors are tinted pills: `--ok/-soft`, `--warn/-soft`, `--danger/-soft`,
  `--info/-soft`. Reuse `.tag--*`, `.status--*` and `.btn--*` classes from `Admin.css`.
- Font: Inter (Google Fonts, loaded in `index.html`). Sentence case for headings and buttons.
- Assets: `client/src/assets/pulis-logo.png` (light backgrounds), `pulis-logo-light.png` (navy top bar),
  `station-bg.jpg`.
- Layout must work down to phone width.

## Security and data
- **Never commit real police documents, personnel names, IDs, or case data.** Mock data only.
  Uploaded files live in Supabase Storage, never in the repo.
- Secrets go in `.env` (gitignored). Keep `.env.example` with empty values.
- Every write goes through an RPC that checks the caller's role and writes to `audit_log`. A new
  table gets its RLS in the same migration. The Supabase secret key never goes in `client/`.

## Validation (run before calling work done)
```bash
npm --prefix client run lint
npm --prefix client run test
npm --prefix client run build
```
Then open the page in the browser (`npm --prefix client run dev`, http://localhost:5173) and
click through the changed flow. A passing build is not proof the feature works.

## Code style
- Match the surrounding code: function components, hooks, 2-space indent, single quotes,
  no semicolons.
- Comment the why, not the what. Readable code over compact code.
- Don't add a library when a few lines of code will do. Ask before adding dependencies.

## Writing
- UI text, README and docs: plain and direct. Use the `stop-slop` skill when writing prose.
