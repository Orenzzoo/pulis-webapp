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
  Fillable forms become PDFs in the browser with `pdf-lib` (`client/src/pages/admin/utils/pdf.js`,
  templates in `data/formTemplates.js`); it's lazy-loaded, so keep it out of eager imports.
- **Backend (planned):** Node + Express 5 in `server/`, PostgreSQL, session-cookie auth.
  Not built yet. See `docs/TechDesign-PULIS-MVP.md` for the data model, API and build order.
- Until the API exists, admin pages read and write through the shared store in
  `client/src/pages/admin/store/`, seeded from `data/mockAdmin.js`. Pages never import
  mock data directly; only the store does. Swapping to the API changes the store only.

## Structure
```
client/src/
  App.jsx                    routes
  index.css                  theme tokens (colors, radius, font)
  pages/Login.jsx
  pages/admin/               one folder per role: admin/, later dept/, etc.
    AdminLayout.jsx          store provider + TopBar + <Outlet/> for all /admin routes
    AdminDashboard.jsx       /admin
    RequestsPage.jsx         /admin/requests
    Admin.css, Requests.css
    components/              components used only by this role
    store/                   shared state: context.js, reducer.js, AdminStoreProvider.jsx, useAdminStore.js
    data/                    mock data, imported only by the store
    utils/                   plain helpers (no JSX)
```
- One folder per user role under `pages/`. Shared components move to `client/src/components/`
  only once a second role needs them.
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
  Uploaded files go in `uploads/`/`storage/`, which are gitignored.
- Secrets go in `.env` (gitignored). Keep `.env.example` with empty values.
- When the backend lands: hash passwords, check the user's role on every API route, and log
  who requested/released each document.

## Validation (run before calling work done)
```bash
npm --prefix client run lint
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
