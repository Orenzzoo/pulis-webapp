# PULIS – Technical Design (MVP)

Based on `docs/PRD-PULIS-MVP.md` and the client prototype (`20981a0`). Written: 2026-11-23. Updated: 2026-12-14 (rewritten for Supabase: React calls it directly, no server of our own).

## Architecture

```
Browser (station staff)
   │  HTTPS
   ▼
Vercel                (static React build from client/)
   │  supabase-js, signed in as the user
   ▼
Supabase              (Free plan, ap-northeast-1)
   ├── Auth           logins, one public.profiles row per login
   ├── Postgres       all records; RLS on every table; RPCs for writes; audit_log
   ├── Storage        private buckets: documents, message-attachments
   ├── Realtime       message typing indicator (Broadcast)
   └── Edge Function  manage-accounts (the only place the secret key lives)
```

One repo, two folders:
- `client/`: React 19 + Vite + react-router. Talks to Supabase directly.
- `supabase/`: migrations `001`–`010`, `seed.sql` (mock data), `functions/manage-accounts`.

Without `client/.env` the app runs on in-memory mock stores, so frontend work needs no Supabase project.

## Why this stack

- No server of our own to write, host or patch. Supabase Free covers the database, logins and files.
- Still Postgres underneath: relational data and full-text search, same as the first plan.
- Access is enforced inside the database (RLS + RPCs), so a page can't skip it.
- Every write RPC logs to `audit_log` through `private.write_audit`, so the audit trail can't be
  skipped from the client either.

## Hosting

Staff use the Vercel deployment (confirmed by Renz, 2026-12-14). The data lives on Supabase's
hosted Postgres in Tokyo (ap-northeast-1).

Tradeoff against the first plan (a station server): it needs internet, and personnel data leaves
the station, so RA 10173 needs a look before real data goes in. Until then the dev project holds
mock data only.

## Backend

| Concern | Choice |
|---|---|
| Database | Supabase Postgres. Schema in `supabase/migrations/`, numbered, committed, applied in order |
| Access | RLS on every table. Helpers `current_user_role()`, `current_user_department_id()` |
| Writes | RPCs (`create_document`, `release_request`, `send_message`, …), so a multi-step write is one transaction |
| Auth | Supabase Auth. A `profiles` row per login holds role and department. First login forces a password reset (#15) |
| Accounts | Edge Function `manage-accounts`, sysadmin only. The only code holding the secret key |
| Files | Private Storage buckets `documents` and `message-attachments`, policies in `003_storage.sql` |
| Audit | `audit_log` takes no direct writes. RPCs call `private.write_audit`; logins, views and downloads go through `log_event` (#16) |
| Config | `client/.env` (gitignored): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. The secret key never goes in `client/` |

### Roles
- **9 official department roles:** `admin`, `pcr`, `logistics`, `police_clearance`, `toc`, `inves`,
  `hrau`, `wcpd`, `operations`. Each department manages its own documents, requests, messages, and
  (for `operations` and `pcr`) role-specific reports.
- `chief` (`Office of the Chief`): read-only station overview, station announcements, department
  messaging, and final PDF sign-off on routed documents.
- `sysadmin`: manage user accounts and view the audit log (does not handle operational files).

Every table's RLS policy checks the caller's role and department. `RequireRole` in the client only
keeps people on their own pages; it is not what protects the data.

## Data model

Source of truth is `supabase/migrations/`; this is a summary.

```
departments(id, name, code, is_office bool)                 -- 9 official departments + Office of the Chief
profiles(id = auth.users.id, username, rank, first_name, last_name, email, mobile,
         department_id, personnel_id NULL, role, is_active, …)  -- passwords live in Supabase Auth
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
document_recipients(document_id, department_id, acknowledged_at NULL, acknowledged_by NULL)
                                                            -- who a Chief memo or order went to
```

Document `type` values: `memorandum | directive | special_order | personnel_record | report | issue_document`.
Document `status` values:
- Standard review: `in_review | validating | approved | declined | released`.
- Routed path: `on_route | returned | ready | printed` (`original_file_path` keeps the unsigned PDF when the Chief attaches a signed copy on approval).

## Database API (RPCs)

```
Reads: plain selects through supabase-js; RLS decides which rows come back.

Documents   create_document  advance_document  decline_document  approve_stop
            return_document  resend_document   mark_printed
            issue_document   acknowledge_document          (Chief memos and orders)
Requests    create_request  start_request  release_request  release_request_with_file  decline_request
Messages    send_message  mark_thread_read
Audit       log_event                                       (logins, views, downloads)
Accounts    Edge Function manage-accounts                   (create, reset, deactivate)

Not built yet (#19): announcements, operations interventions, PCR reports.
Not designed yet: duty schedules, attendance, personnel issues.
```

## Frontend structure

`lib/` holds the Supabase client (null when `client/.env` is absent). Each store that is live has
two providers, Live and Mock (`records/LiveRecordsProvider.jsx`, `records/MockRecordsProvider.jsx`);
the app picks Live when `client/.env` is set. Pages only call the store, so a slice goes live
without touching its pages. Full folder layout: `CLAUDE.md`, Structure.

## Build order

1. Frontend on mock data ✅
2. Schema, RLS, storage, hardened functions (`001`–`004`) ✅
3. Documents, requests between departments, messages, Chief memos and orders (`005`–`008`) ✅
4. Accounts with forced reset (#15) and the audit log (#16) (`009`–`010`) ✅
5. Announcements, operations, PCR: RPCs, then mock to live (#19)
6. Duty schedules, attendance, personnel issues: deferred, needs design (no schedule tables yet;
   operations can't read `personnel`)
7. Deploy: Vercel production on `develop` with `client/` as root (open). Real data only once the
   team decides.

## Verification

- Frontend: `npm --prefix client run lint`, `npm --prefix client run test`, `npm --prefix client run build`, browser check.
- Database: apply the migrations to a fresh Supabase project, run `seed.sql`, sign in as each role
  and check what RLS lets it read and write.
- Before go-live: decide how data gets backed up. The Free plan has no restore you can run yourself.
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
