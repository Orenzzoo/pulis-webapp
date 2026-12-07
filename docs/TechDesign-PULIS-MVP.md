# PULIS – Technical Design (MVP)

Based on `docs/PRD-PULIS-MVP.md` and the client prototype (`20981a0`). Written: 2026-11-23. Updated: 2026-12-07.

## Architecture

```
Browser (Admin staff)
   │  HTTPS
   ▼
Caddy (reverse proxy, TLS)            ← on the station server
   ├── /         → client/dist (static React build)
   └── /api/*    → Express server (Node 22)
                     ├── PostgreSQL 17   (all records, sessions, audit log)
                     └── storage/        (uploaded files on disk, outside web root)
```

One repo, two apps:
- `client/`: React 19 + Vite + react-router (already started).
- `server/`: Node + Express REST API (to build).

During development, Vite proxies `/api` to the Express server, so the frontend calls
relative URLs (`/api/documents`) in dev and production alike.

## Why this stack

- The team already chose React + Node + PostgreSQL (see `.gitignore`), and it's free.
- PostgreSQL handles relational data (personnel ↔ batches ↔ issues ↔ documents) and
  full-text search on document metadata without another service.
- Files on disk + metadata in Postgres is simpler and cheaper than object storage, and
  works offline inside the station.

## Hosting (recommendation, open question 4 in PRD)

**Run it on a server inside the station** (a dedicated PC or mini server on the station
LAN), not on a public cloud host.
- Keeps working when the internet is down.
- Personnel data never leaves the station, which makes RA 10173 compliance easier.
- Staff open `https://pulis.local` (or the server's IP) from any station PC.

Tradeoff: someone must maintain the machine and backups, and the server box must be a clean,
dedicated machine (not a shared workstation). Because the Express backend connects via a
standard `DATABASE_URL`, development can use a hosted Postgres (such as Supabase Free with
mock data only) and move to plain PostgreSQL on the station PC by changing one `.env` value.

## Backend

| Concern | Choice |
|---|---|
| Framework | Express 5 |
| DB access | `pg` (node-postgres) with plain SQL, one file per resource in `server/src/db/` |
| Migrations | `node-pg-migrate`, files in `server/migrations/` (committed) |
| Auth | Session cookies: `express-session` + `connect-pg-simple` (sessions stored in Postgres). `httpOnly`, `secure`, `sameSite=strict`. |
| Passwords | `bcryptjs` (pure JS, no native build on Windows), cost 12 |
| Login protection | `express-rate-limit` on `/api/auth/login`; lock account for 15 min after 5 failures |
| Validation | `zod` schemas on every request body |
| Uploads | `multer` to `storage/YYYY/MM/<uuid>.<ext>`; allow pdf, jpg, png, docx; max 25 MB |
| Downloads | `GET /api/documents/:id/file` streams the file after an auth check and writes an audit entry. `storage/` is never served statically. |
| Security headers | `helmet` |
| Config | `.env` (gitignored), `.env.example` committed |

### Roles
- **9 official department roles:** `admin`, `pcr`, `logistics`, `police_clearance`, `toc`, `inves`,
  `hrau`, `wcpd`, `operations`. Each department manages its own documents, requests, messages, and
  (for `operations` and `pcr`) role-specific reports.
- `chief` (`Office of the Chief`): read-only station overview, station announcements, department
  messaging, and final PDF sign-off on routed documents.
- `sysadmin`: manage user accounts and view the audit log (does not handle operational files).

Every route checks the session role (and department scope where applicable) via `requireRole(...)`.

## Data model

```
departments(id, name, code, is_office bool)                 -- 9 official departments + Office of the Chief
users(id, username, password_hash, rank, first_name, last_name, email, mobile,
      department_id, role, is_active, failed_logins, locked_until, created_at)
batches(id, name, start_hour, end_hour, color)              -- overnight when end_hour <= start_hour
personnel(id, badge_no, rank, first_name, last_name, unit, department_id, batch_id, contact, is_active)
daily_status(personnel_id, date, status, note, updated_by)  -- PK (personnel_id, date)
                                                            -- status: on_duty | absent | awol | on_leave | off_duty
documents(id, type, title, ref_no, doc_date, department_id, personnel_id NULL,
          status, decline_reason, notes, file_path, original_file_path NULL,
          file_name, mime, size_bytes, uploaded_by, created_at, updated_at,
          search tsvector GENERATED from title, ref_no, notes)
document_requests(id, department_id, requester_name, item_requested, purpose, due_date, is_urgent,
                  status, decline_reason, released_document_id NULL, released_physically bool,
                  created_by, created_at, updated_at)       -- status: pending | in_progress | released | declined
record_history(id, entity_type, entity_id, action, actor_id NULL, actor_name, created_at)
                                                            -- entity_type: document | document_request
document_routes(id, document_id UNIQUE, round, created_at, updated_at)
document_route_stops(id, route_id, position, department_id, state, acted_by NULL, acted_at NULL, note)
                                                            -- state: waiting | current | approved | returned
message_threads(id, dept_a_id, dept_b_id, created_at)       -- UNIQUE (LEAST(dept_a_id, dept_b_id), GREATEST(dept_a_id, dept_b_id))
messages(id, thread_id, sender_dept_id, sender_user_id, body, created_at)
message_attachments(id, message_id, kind, document_id NULL, file_path NULL, file_name NULL, mime NULL, size_bytes NULL)
                                                            -- kind: document | file
thread_reads(thread_id, department_id, last_read_at)        -- PK (thread_id, department_id)
announcements(id, title, body, priority, audience_all bool, posted_by, posted_at)
                                                            -- priority: normal | urgent
announcement_audiences(announcement_id, department_id)      -- PK (announcement_id, department_id) when audience_all = false
announcement_reads(announcement_id, department_id, read_by, read_at)
                                                            -- PK (announcement_id, department_id); first reader kept
ops_sectors(id, name UNIQUE)
ops_interventions(id, start_at, end_at NULL, sector_id, sub_sector, activity, location,
                  commander, team_leader, duty_group, patrollers text[], mobile,
                  remarks, information, logged_by, created_at)
pcr_reports(id, report_date, prepared_by, noted_by, submitted_by, submitted_at)
pcr_report_activities(id, report_id, position, activity_time, type, topic, venue,
                      participants, personnel text[], details)
personnel_issues(id, personnel_id, type, title, document_id NULL, status, filed_by, filed_at, resolved_at)
                                                            -- type: awol | leave | incident | violation | other
audit_log(id, user_id, action, entity, entity_id, detail jsonb, ip, created_at)
```

Document `type` values: `memorandum | directive | special_order | personnel_record | report | issue_document`.
Document `status` values:
- Standard review: `in_review | validating | approved | declined | released`.
- Routed path: `on_route | returned | ready | printed` (`original_file_path` keeps the unsigned PDF when the Chief attaches a signed copy on approval).

## API (MVP)

```
POST   /api/auth/login            POST /api/auth/logout        GET   /api/auth/me
PATCH  /api/auth/me               POST /api/auth/password
GET    /api/dashboard             (Admin counts, upcoming requests, open issues, recent uploads, batches)
GET    /api/chief/overview        (Chief read-only station summary)

GET    /api/documents?q=&type=&from=&to=     POST  /api/documents (multipart, optional route stops)
GET    /api/documents/:id                    GET   /api/documents/:id/file
PATCH  /api/documents/:id/status             (standard review transitions + decline reason)
POST   /api/documents/:id/route/approve      (optional multipart signed PDF from Chief)
POST   /api/documents/:id/route/return       (reason)
POST   /api/documents/:id/route/resend
POST   /api/documents/:id/route/printed

GET    /api/requests?status=      POST /api/requests     PATCH /api/requests/:id
POST   /api/requests/:id/start    POST /api/requests/:id/release    POST /api/requests/:id/decline

GET    /api/messages/threads                         GET  /api/messages/threads/:otherDeptId
POST   /api/messages/threads/:otherDeptId            (multipart for file attachments / document refs)
POST   /api/messages/threads/:otherDeptId/read
GET    /api/messages/attachments/:id/file            (auth-checked stream, audited)

GET    /api/announcements         POST /api/announcements (chief)   POST /api/announcements/:id/read

GET    /api/operations/sectors    POST /api/operations/sectors
GET    /api/operations/interventions                 POST /api/operations/interventions
POST   /api/operations/interventions/:id/logout

GET    /api/pcr/reports           POST /api/pcr/reports

GET    /api/personnel             POST /api/personnel    PATCH /api/personnel/:id
PUT    /api/daily-status/:date    (bulk set statuses for a day)
GET    /api/batches               PATCH /api/batches/:id  (hours + member ids)
GET    /api/issues                POST /api/issues       PATCH /api/issues/:id
GET    /api/search?q=             (documents + requests + personnel)
GET    /api/users  POST /api/users  PATCH /api/users/:id      (sysadmin)
GET    /api/audit?from=&to=&user=                              (sysadmin)
```

## Frontend structure

```
client/src/
  api/client.js                 fetch wrapper: JSON, credentials: 'include', error handling
  pages/Login.jsx
  pages/admin/
    AdminLayout.jsx             TopBar + <Outlet/>
    AdminDashboard.jsx
    RequestsPage.jsx            /admin/requests
    DocumentsPage.jsx           /admin/documents
    PersonnelPage.jsx           /admin/personnel
    store/                      shared admin state (mock now, API later)
    components/  data/  utils/
```

Until the API exists, pages read from an in-memory store seeded by `data/mockAdmin.js`.
The store exposes the same operations the API will (`createRequest`, `updateRequest`,
`uploadDocument`…), so switching to the API only changes the store, not the pages.

## Build order

1. **Frontend, mock data** (current): dashboard ✅ → request handling → documents → personnel.
2. **Server scaffold**: Express app, `.env`, Postgres connection, migrations, seed script
   with fake data.
3. **Auth**: users table, login/logout/me, sessions, rate limit, protect `/admin` routes.
4. **Documents**: upload, list, search, secure download, audit.
5. **Requests**, then **personnel + daily status + batches**, then **issues**.
6. **Swap the frontend store to the API**, one resource at a time.
7. **Deploy**: station server setup, Caddy, systemd/NSSM service, nightly backup
   (`pg_dump` + copy of `storage/` to an external drive), restore test.

## Verification

- Frontend: `npm --prefix client run lint`, `npm --prefix client run test`, `npm --prefix client run build`, browser check.
- Server (from step 2): `npm --prefix server test` with Vitest + Supertest against a test
  database; each route gets a happy-path, a validation-failure, and an unauthorized test.
- Before go-live: restore a backup onto a fresh machine and log in.

Local runs only touch the dev database. No step in development sends data outside the
machine. Deployment and real data import are done with the station, not from a dev laptop.

## Risks

| Risk | Mitigation |
|---|---|
| Disk failure loses documents | Nightly backup to external drive + monthly offsite copy; tested restore |
| Weak passwords | Minimum length 10, lockout, sysadmin can reset |
| Staff share one account | Audit log is per user; give every staff member their own account |
| Scanning old paper takes longer than building | Bulk upload screen in v1.1 if needed |

## Handoff Context

- App: PULIS
- User level: Student developer team with AI assistance
- Platform: Web, LAN-hosted on a station server (recommended)
- Budget: Free/open-source
- Timeline: Unknown
- Mode: Guided
- Constraints: RA 10173; real data; Admin-only MVP; works without internet
- Decisions: React+Vite / Express 5 / PostgreSQL; session-cookie auth; files on disk with metadata in Postgres; mock store mirrors future API
- Source files: docs/PRD-PULIS-MVP.md, client/src/pages/admin/*
- Open questions: hosting (station vs cloud), who maintains the server, go-live date
