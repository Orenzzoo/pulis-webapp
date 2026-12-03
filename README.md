<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="client/src/assets/pulis-logo-light.png">
    <img src="client/src/assets/pulis-logo.png" width="360" alt="PULIS">
  </picture>
</h1>

<p align="center">Police Unified Local Information System for PNP San Jose del Monte City Police Station.</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#where-the-project-is">Status</a> ·
  <a href="#how-to-contribute">Contributing</a> ·
  <a href="#rules">Rules</a>
</p>

<p align="center">
  <a href="https://github.com/Orenzzoo/pulis-webapp/actions/workflows/client-checks.yml"><img src="https://github.com/Orenzzoo/pulis-webapp/actions/workflows/client-checks.yml/badge.svg?branch=develop" alt="Client checks"></a>
</p>

Today the station moves documents on paper. Memos, reports and personnel records are filed by hand,
and a department that needs a file from another department walks over to ask for it. PULIS replaces
that with one web app: departments store documents digitally, request files from each other, and get
them back through the system. The plan is to log every upload, download and release, so the station
can see who moved what and when. That audit log is not built yet.

The station will run it for real, so security and reliability matter more than looks.

## Quick start

You need Node 22 (see `.github/workflows/client-checks.yml` L14).

```bash
npm --prefix client install
npm --prefix client run dev
```

Open http://localhost:5173.

Sign in as `ops.staff` to see the Operations pages, or `pcr.staff` for PCR. Any other username
opens Admin. The password can be anything, including blank (see CLAUDE.md L36-37).

Before you push, run all three, which CI also runs (see `.github/workflows/client-checks.yml`
L18-20), and click through what you changed in the browser (see CLAUDE.md L92-99):

```bash
npm --prefix client run lint
npm --prefix client run test
npm --prefix client run build
```

## What it does

- **Admin.** A dashboard for personnel counts, schedules and requests, a documents page with
  requests, and fillable station forms that export to PDF (see CLAUDE.md L26-28).
- **Operations.** A police intervention report that writes the group chat posts, a list of
  submitted reports, and a documents page.
- **PCR.** A daily activity report that writes the group chat post, a list of submitted reports,
  and a documents page.
- **Documents between departments.** Operations and PCR upload files and request documents from
  Admin (see CLAUDE.md L33-34).

Each role's pages are listed in CLAUDE.md L52-62. All of it runs on mock data (see CLAUDE.md
L31-35).

## Where the project is

| Part | State |
|---|---|
| Frontend (`client/`) | Built on mock data (see CLAUDE.md L31-35). |
| Backend (`server/`) | Not started. Planned: Node, Express, PostgreSQL (see CLAUDE.md L29-30). |
| Login | Fake. Nothing is checked (see CLAUDE.md L36-37). |
| Deployment | Not decided. The recommendation is a PC inside the station (see docs/TechDesign-PULIS-MVP.md L33-35). |

Pages read and write through a store that holds mock data in memory. When the backend exists, the
stores switch to API calls and the pages stay the same (see CLAUDE.md L31-35).

Line numbers in this README refer to the files on `develop`. If one is off, the file has moved on; fix
the README.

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
client/tests/     tests for the logic (no screens)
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
- Ask before adding a library (see CLAUDE.md L105).
