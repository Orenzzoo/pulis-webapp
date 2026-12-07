# PULIS – Product Requirements (MVP)

**Police Unified Local Information System** for PNP San Jose del Monte City Police Station (SJDM CPS).
Version: MVP draft · Written: 2026-11-23 · Owner: PULIS team (Renz, Kai, Ricardo)

## Problem

The Admin department at SJDM CPS handles memos, directives, personnel records, reports and
personnel issues on paper. Finding a document means searching physical files. Requests from
other departments arrive by paper, phone or walk-in and are tracked by memory or logbook.
Daily personnel monitoring (who is on duty, absent, AWOL) and shift schedules are kept by hand.

## Goal

Give the Admin department one system where they store every document digitally, track and
release document requests, and monitor personnel and schedules daily. The station will
actually run it, so it must be secure and reliable, not only a demo.

## Users

| User | In MVP | What they do |
|---|---|---|
| Admin department staff | **Yes** | Log in, upload and find documents, log and release requests, monitor personnel, edit schedules, record personnel issues |
| Admin head / system admin | **Yes** (Admin with extra rights) | Create and deactivate staff accounts, see the audit log |
| Other departments (PCR, Logistics, Police Clearance, TOC, Inves, HRAU, WCPD, Operations) | No, v2 | Today: send requests to Admin outside the system. v2: log in, request and receive documents directly |
| Chief of Police | No, v2 | v2: issue directives, approve sensitive releases |
| Individual personnel | No, later | Later: view own schedule and request own records |

## Core journeys

1. **Release a requested document.** A department asks Admin for a document (e.g. a service
   record). Admin logs the request in PULIS with who asked, what, and when it's due. Admin
   finds the document in PULIS (or scans and uploads it), attaches it to the request, and marks
   it released. The requester receives the file (printed or sent; in v2, downloaded by them).
   The request shows on the dashboard until it's released.
2. **Store a document.** Admin uploads a memo, order, report, or record, picks its type,
   enters its reference number, date and related department or personnel, and can find it
   later by search.
3. **Daily monitoring.** Admin opens the dashboard and sees counts of active, on-duty, absent
   and AWOL personnel for today, and the shift schedule by batch. Admin updates a person's
   status for the day.
4. **Edit schedules.** Admin opens a batch (shift), changes its hours, and moves personnel
   between batches.
5. **Record a personnel issue.** Admin files an issue (AWOL notice, leave, incident, violation)
   against a person and attaches the supporting document. Open issues show on the dashboard.

## MVP scope (must have)

- **Login** for Admin accounts. Accounts are created by the system admin; no self sign-up.
- **Documents**: upload (PDF, images, Word), metadata (type, title, reference no., date,
  department, related personnel, notes), list, search, filter by type/date, view/download.
  Types: Memorandum, Directive, Special Order, Personnel Record (201 file, service record,
  leave form, COE), Report (spot, accomplishment, incident), Issue/Violation document.
- **Document requests**: log a request (requesting department, requester name, document asked
  for, due date, urgent flag), statuses *Pending → In progress → Released* or *Declined*
  (with reason), attach the released document, history of who changed what.
- **Personnel**: list with rank, name, badge/ID, unit, current batch, contact. Add, edit,
  deactivate.
- **Daily monitoring**: per-day status per person (On duty, Absent, AWOL, On leave, Off duty),
  dashboard counts.
- **Schedules**: batches with start/end hours (overnight allowed), assign personnel, edit.
- **Personnel issues**: create, attach document, status *Open → Resolved*.
- **Dashboard** as built in the mockup: upcoming requests, monitoring, schedule, issues,
  recent uploads.
- **Audit log** of logins, uploads, downloads, releases and edits (who, what, when).
- **Search** across documents, requests and personnel from the top bar.

## Not in MVP

- Logins for other departments, the Chief, or individual personnel (v2).
- Approval chains or digital signatures.
- Communication/messaging module (the mail icon). Placeholder only.
- Directives broadcast to departments (the Directives button). Placeholder only.
- OCR/text search inside scanned files.
- Mobile app. The web app must still work on a phone browser.
- Integration with PNP national systems.
- AI features of any kind.

## Constraints

- **Real deployment.** The station will use it with real personnel data.
- **Data Privacy Act of 2012 (RA 10173).** Personnel records are sensitive personal
  information: role-based access, audit trail, no data in the code repo, secure storage,
  backups.
- Station network and internet reliability are unknown. The system should keep working
  for staff inside the station if the internet is down (see Tech Design on hosting).
- Budget: assume free/open-source software and whatever hardware the station provides.
- Users have mixed computer skills: big clear buttons, few steps, Filipino-English UI labels
  are fine, English for now.

## Failure states to handle

- Wrong password / locked account after repeated failures.
- Upload too large or wrong file type.
- Search with no results.
- Request released without a file attached (blocked unless marked "released physically").
- Two Admin staff editing the same schedule (last save wins, but show who changed it last).
- Server unreachable: clear error, no lost form input.

## Acceptance criteria

- [ ] An Admin user can log in; a wrong password is rejected; there's no way in without an account.
- [ ] An Admin user can upload a PDF with type and reference number and find it again by searching the reference number.
- [ ] An Admin user can log a request, move it to In progress, attach a document and mark it Released; it leaves the dashboard's upcoming list and stays in request history.
- [ ] Dashboard counts match the day's personnel statuses.
- [ ] Changing a batch's hours or moving a person updates the schedule for every Admin user after refresh.
- [ ] An issue can be filed against a person with a document attached and later resolved.
- [ ] Every upload, download, release and login appears in the audit log with user and time.
- [ ] Files cannot be downloaded without being logged in (direct file URLs don't work).
- [ ] The dashboard is usable at phone width.

## Open questions

1. Confirm: in the MVP, do departments really send requests to Admin outside the system, with Admin entering them? (Assumed yes.)
2. ~~Exact list of departments/sections at SJDM CPS and their official names.~~ Answered 2026-12-04:
   Admin, PCR, Logistics, Police Clearance, TOC, Inves, HRAU, WCPD and Operations (each "… Dept").
3. Which documents are confidential within Admin itself (only the Admin head can see)?
4. Where will it be hosted: a PC/server inside the station, or cloud? Who maintains it?
5. How many years of old paper documents need to be scanned in at launch?
6. Is there an official PNP format for reference numbers (e.g. memo numbering)?
7. Target go-live date.
8. Attendance: who takes roll call (Admin only, or each batch's duty officer)? Is there already a
   biometric time clock, do they need clock-in/out times for a DTR or only a daily status, and is
   there an official PNP attendance/DTR format? (Phase 1 roll call in `PRPs/attendance.md` doesn't depend on these.)

## Handoff Context

- App: PULIS (Police Unified Local Information System)
- User level: Developer team, students; capable of React/Node with AI assistance
- Platform: Web app, desktop-first, must work on phone browsers
- Budget: Free/open-source; station-provided hardware
- Timeline: Unknown (open question 7)
- Mode: Guided
- Constraints: Real deployment with real personnel data; RA 10173; Admin-only logins in MVP
- Decisions: Admin-only MVP; Admin releases requests directly, no approval chain; doc types = memos/directives/orders, personnel records, reports, issues
- Source files: client/src/pages/admin/*, mockup screenshots from Renz
- Open questions: see list above
