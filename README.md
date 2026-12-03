# PULIS

**Police Unified Local Information System** for PNP San Jose del Monte City Police Station.

Today the station moves documents on paper. Memos, reports and personnel records are filed by hand,
and a department that needs a file from another department walks over to ask for it. PULIS replaces
that with one web app: departments store documents digitally, request files from each other, and get
them back through the system. Every upload, download and release is logged, so the station can see
who moved what and when.

The station will run it for real, so security and reliability matter more than looks.

## Where the project is

| Part | State |
|---|---|
| Frontend (`client/`) | Built on mock data: Admin dashboard, documents with requests, fillable forms that export to PDF, an Operations role with a police intervention report, and a PCR role with a daily activity report. Operations and PCR can upload documents and request them from Admin (see CLAUDE.md L26-28, L33-34, L52-62). |
| Backend (`server/`) | Not started. Planned: Node, Express, PostgreSQL (see CLAUDE.md L29-30). |
| Login | Fake. Nothing is checked (see CLAUDE.md L36-37). |
| Deployment | Not decided. The recommendation is a PC inside the station (see docs/TechDesign-PULIS-MVP.md L33-35). |

Pages read and write through a store that holds mock data in memory. When the backend exists, the
stores switch to API calls and the pages stay the same (see CLAUDE.md L31-35).

Line numbers in this README refer to the files on `develop`. If one is off, the file has moved on; fix
the README.

## Run it

You need Node 22 (see `.github/workflows/client-checks.yml` L14).

```bash
npm --prefix client install
npm --prefix client run dev
```

Open http://localhost:5173.

Sign in as `ops.staff` to see the Operations pages, or `pcr.staff` for PCR. Any other username
opens Admin. The password can be anything, including blank (see CLAUDE.md L36-37).

Before you push, run both and click through what you changed in the browser (see CLAUDE.md L92-98):

```bash
npm --prefix client run lint
npm --prefix client run build
```

## Where things are

```
client/src/
  App.jsx         routes
  index.css       colors and theme
  components/     shared by every role (top bar, profile menu, document dialogs)
  records/        documents and requests shared by every role
  data/           station name and hashtags for the reports
  styles/         shared layout for the report pages
  utils/          shared helpers
  session/        mock sign-in and role guard
  pages/admin/    Admin role
  pages/operations/   Operations role
  pages/pcr/      PCR role
  pages/department/   pages every department role reuses
docs/
  PRD-PULIS-MVP.md          what version 1 must do, and the questions still open
  TechDesign-PULIS-MVP.md   architecture, database tables, API routes, build order
  TEAM-GUIDE.md             how the team works with AI tools
```

The rules for code style, folder layout and design tokens are in `CLAUDE.md`. It is written for AI
tools but reads fine for people.

## How to contribute

Work on your own branch. Merge `develop` into it first, then push to `develop`. Do not push to
`main` (see CLAUDE.md L18-20).

## Rules

- **No real police data in the repo.** No real names, IDs, case files or documents. Mock data only
  (see CLAUDE.md L86-87).
- Never commit `.env` or passwords. `.env.example` holds the variable names with empty values (see CLAUDE.md L88).
- Ask before adding a library (see CLAUDE.md L104).
