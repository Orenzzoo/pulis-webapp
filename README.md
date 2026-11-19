# PULIS
### Police Unified Local Information System

**Philippine National Police – San Jose del Monte City Police Station**
Brgy. Poblacion 1, City of San Jose del Monte, Bulacan

---

## About

PULIS is a web-based information system that helps the station **sort, store, and track files, memos, and orders** across its 9 divisions. It is designed to be simple and easy to use, even for personnel who are not comfortable with technology.

> **Status:** In development (Internship Project)

---

## Planned Features

| Module | Description |
|---|---|
| **Login & Roles** | Secure login with access levels (Admin, Division Head, Staff) |
| **Dashboard** | Overview of files, memos, and recent activity; division dropdown |
| **Documents** | Upload, sort, and search files per division and unit |
| **Memos & Orders** | Create, route, and track memos and orders |
| **Audit Trail** | Records who changed what and when, with version history |
| **Social Media Posting** | Automated posting of approved announcements |

**Design:** Light mode · Navy Blue & White · Simple, user-friendly layout

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Version Control | Git + GitHub |

---

## Project Structure

```
PULIS/
├── client/                # React + Vite (frontend)
│   └── src/
│       ├── components/    # shared UI (navbar, buttons, layout)
│       └── modules/
│           ├── auth/
│           ├── dashboard/
│           ├── documents/
│           ├── memos-orders/
│           ├── audit-trail/
│           └── social-post/
├── server/                # Node + Express (backend API)
│   ├── routes/            # one route file per module
│   └── db/migrations/     # PostgreSQL schema (.sql)
├── .env.example           # list of required environment variables
├── .gitignore
└── README.md
```

---

## Getting Started

### Requirements
Install these first:
- [Node.js](https://nodejs.org/) (LTS version)
- [PostgreSQL](https://www.postgresql.org/download/)
- [Git](https://git-scm.com/)

### 1. Clone the repository
```bash
git clone <repository-url>
cd PULIS
```

### 2. Set up environment variables
Copy the example file and fill in your own values (database password, API keys):
```bash
cp .env.example .env
```
> ⚠️ **Never commit your `.env` file.** It is already ignored by `.gitignore`.

### 3. Install and run the backend
```bash
cd server
npm install
npm run dev
```

### 4. Install and run the frontend
Open a new terminal:
```bash
cd client
npm install
npm run dev
```

The app will open at `http://localhost:5173`.

---

## Branches

| Branch | Purpose | Owner(s) |
|---|---|---|
| `main` | Stable, demo-ready version | Team Leader |
| `develop` | Combined and tested modules | All (via Pull Request) |
| `feature/auth` | Login, user roles | _TBA_ |
| `feature/dashboard` | Dashboard, division dropdown | _TBA_ |
| `feature/documents` | File upload and sorting | _TBA_ |
| `feature/memos-orders` | Memos and orders | _TBA_ |
| `feature/audit-trail` | Version history, activity log | _TBA_ |
| `feature/social-post` | Social media auto-posting | _TBA_ |

### Branch Rules
- **Do not push directly to `main` or `develop`.** They are protected.
- Work only on **your assigned `feature/...` branch**.
- When your feature is ready, open a **Pull Request** into `develop`.
- At least **1 other member** must review and approve before merging.
- Only tested code from `develop` gets merged into `main`.

```
feature/*  ──PR + review──▶  develop  ──release PR──▶  main
```

---

## Daily Workflow

```bash
git checkout feature/your-module     # 1. go to your branch
git pull origin develop              # 2. get the team's latest work
# ... write your code ...
git add .
git commit -m "feat: describe what you did"
git push origin feature/your-module  # 3. upload your work
```
Then open a **Pull Request** on GitHub: `feature/your-module` → `develop`.

---

## Commit Rules

Start every commit message with one of these:

| Prefix | Use for | Example |
|---|---|---|
| `feat:` | New feature | `feat: add memo upload page` |
| `fix:` | Bug fix | `fix: division dropdown not opening` |
| `style:` | UI, colors, layout | `style: apply navy blue theme` |
| `docs:` | README or documentation | `docs: update setup instructions` |
| `chore:` | Setup, packages, config | `chore: install axios` |

---

## Security Reminders

- Never commit `.env` files, passwords, or API keys.
- Never commit real police documents. Uploaded files stay in `uploads/` (ignored by Git).
- Use sample/dummy data only when testing.
- If a key is committed by accident, tell the team leader right away so it can be replaced.

---

## Team

| Name | Role |
|---|---|
| _TBA_ | Team Leader |
| _TBA_ | Frontend |
| _TBA_ | Backend |
| _TBA_ | Database |

**Adviser / Station Contact:** _TBA_

---

*Developed as an internship project for PNP San Jose del Monte City Police Station.*
