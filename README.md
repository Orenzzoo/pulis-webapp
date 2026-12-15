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
them back through the system. Every upload, download, release, schedule edit, attendance mark and
account change is written to a read-only audit log so the station can see who moved what and when.

The station will run it for real, so security and reliability matter more than looks.

## Quick start

You need Node 22 (see `.github/workflows/client-checks.yml` L14).

```bash
npm --prefix client install
npm --prefix client run dev
```

Open http://localhost:5173.

**Live Supabase login (dev):** copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the
Publishable key) from the team Discord into a local `client/.env` file (gitignored, never
committed). Sign in with a demo username (`admin.staff`, `ops.staff`, `chief`, etc.) and the dev
password shared in Discord.

**Mock fallback (no `client/.env`):** if `client/.env` is absent, sign-in falls back to local mock
accounts so offline work and CI still run. Type `ops.staff` for Operations, `pcr.staff` for PCR,
`chief` for the Chief of Police, or `<dept>.staff` for other departments; any other username (even
blank) opens Admin with any password.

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
- **Logistics, Police Clearance, TOC, Inves, HRAU and WCPD.** A documents page (upload files,
  request documents from any department), Messages and Announcements. Sign in as `logistics.staff`,
  `clearance.staff`, `toc.staff`, `inves.staff`, `hrau.staff` or `wcpd.staff`.
- **Chief of Police.** A read-only overview of the whole station (personnel, shifts, every
  department's requests and documents, Operations and PCR reports) and chats with every department.
  The Chief also sends announcements to all departments or chosen ones and sees who has read them.
  Documents can be sent straight to the Chief, or end with the Chief on a path. The Chief signs
  off with a saved signature, which PULIS stamps on the PDF before it goes back to the sender.
- **Documents between departments.** Operations and PCR upload files and request documents from
  Admin (see CLAUDE.md L33-34).
- **Appearance.** Account menu → Appearance: light, dark or match device; glass mode (frosted,
  clear or tinted, over Aurora, Ocean, the station photo or plain); accent and top bar colours from
  presets or a colour wheel; font size, spacing, corners, higher contrast and reduce motion.
  Saved per device.
- **Document paths.** When uploading, the sender can pick departments the document must pass
  through in order, with the Chief of Police optionally last. Each stop approves it or returns it
  to the sender with a reason; after the last approval it goes back to the sender to print.

Each role's pages are listed in CLAUDE.md, under Structure. What is live and what still runs on mock
data: the table below.

## Where the project is

| Part | State |
|---|---|
| Frontend (`client/`) | All stores — documents, requests, paths, Chief issuances, messages, accounts, audit log, announcements, operations, PCR, duty schedules (`client/src/schedule/`), and attendance/personnel issues — are live on Supabase when `client/.env` is set, with automatic in-memory mock fallback when `client/.env` is absent. |
| Database & storage (`supabase/`) | Live on dev Supabase: 27 tables, RLS policies, private storage buckets (`documents`, `message-attachments`), the `manage-accounts` Edge Function, and mock seed (`supabase/migrations/001–014`, `seed.sql`). |
| Login (`client/src/session/`) | Live Supabase Auth + `public.profiles` when `client/.env` is set; automatic mock fallback when absent. |
| Deployment | Staff use Vercel (`pulis-webapp.vercel.app`; not serving yet, its production branch and root folder still need setting). Dev Supabase holds mock data only. |

Pages read and write through role and shared stores (`client/src/records/`, `messages/`,
`schedule/`, `announcements/`, `pages/*/store/`). Every live store has a `Live*` provider for
Supabase and a `Mock*` fallback for offline work and CI.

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
  lib/            Supabase client wrapper (null when client/.env is absent)
  session/        Supabase Auth (with mock fallback) and role guard
  pages/admin/    Admin role
  pages/operations/   Operations role
  pages/pcr/      PCR role
  pages/department/   pages every department role reuses
client/tests/     tests for the logic (no screens)
supabase/
  migrations/     SQL schema (001), RLS policies (002), private storage buckets (003),
                  RLS helpers moved out of the public API (004),
                  documents/requests/paths functions, file access rules, live updates (005),
                  requests between any two departments (006), live messages (007),
                  memos and orders the Chief issues to departments (008),
                  live accounts + profiles RLS hardening (009),
                  sealed audit log + RPC writers (010),
                  live announcements (011), live operations & PCR reports (012),
                  live duty schedules (013), live admin attendance & personnel issues (014)
  seed.sql        mock departments, shift batches, ops sectors and sample personnel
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
