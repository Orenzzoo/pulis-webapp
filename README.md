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
| Frontend (`client/`) | Built on mock data: Admin dashboard, requests, documents, fillable forms that export to PDF, and an Operations role with a police intervention report (see CLAUDE.md L26, L46, L50). |
| Backend (`server/`) | Not started. Planned: Node, Express, PostgreSQL (see CLAUDE.md L29-30). |
| Login | Fake. Nothing is checked (see CLAUDE.md L34-35). |
| Deployment | Not decided. The recommendation is a PC inside the station (see docs/TechDesign-PULIS-MVP.md L33-35). |

Pages read and write through a store that holds mock data in memory. When the backend exists, the
stores switch to API calls and the pages stay the same (see CLAUDE.md L31-33).

Line numbers in this README refer to the files on `develop`. If one is off, the file has moved on; fix
the README.

## Run it

You need Node 22 (see `.github/workflows/client-checks.yml` L14).

```bash
npm --prefix client install
npm --prefix client run dev
```

Open http://localhost:5173.

Sign in as `ops.staff` to see the Operations pages. Any other username opens Admin. The password
can be anything, including blank (see CLAUDE.md L34-35).

Before you push, run both and click through what you changed in the browser (see CLAUDE.md L80-86):

```bash
npm --prefix client run lint
npm --prefix client run build
```

## Where things are

```
client/src/
  App.jsx         routes
  index.css       colors and theme
  components/     shared by every role (top bar, profile menu)
  session/        mock sign-in and role guard
  pages/admin/    Admin role
  pages/operations/   Operations role
docs/
  PRD-PULIS-MVP.md          what version 1 must do, and the questions still open
  TechDesign-PULIS-MVP.md   architecture, database tables, API routes, build order
  TEAM-GUIDE.md             how the team works with AI tools
```

The rules for code style, folder layout and design tokens are in `CLAUDE.md`. It is written for AI
tools but reads fine for people.

## How to contribute

1. Open the **Issues** tab, starting with [#4](https://github.com/Orenzzoo/pulis-webapp/issues/4).
   There is one issue per area (Frontend, Backend, Database, Docs, and so on). Each lists work that
   is free to take.
2. **Comment under the area issue** with what you are taking, for example
   `Taking: Frontend > Personnel page. Branch: kai`. Others see it and pick something else.
3. Open your own issue for it, titled `Frontend > Personnel page`, with `Part of #5` in it. This is
   where you track the work.
4. Work on your own branch. Merge `develop` into it first, then push to `develop`. Do not push to
   `main` (see CLAUDE.md L18-20).
5. When you finish, close your issue and comment `Done: Frontend > Personnel page` under the area
   issue so the item can be ticked off.

If you are not sure where to start, the Docs and Station questions issues need no code.

## Rules

- **No real police data in the repo.** No real names, IDs, case files or documents. Mock data only
  (see CLAUDE.md L74).
- Never commit `.env` or passwords. `.env.example` holds the variable names with empty values (see CLAUDE.md L76).
- Ask before adding a library (see CLAUDE.md L92).
