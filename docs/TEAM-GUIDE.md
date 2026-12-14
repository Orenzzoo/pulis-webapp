# PULIS team guide: how we work with AI

Read this once. It explains the files in the repo that tell Claude Code (or any AI) how to
build PULIS, and how to use them so our code stays consistent.

## 1. Setup

1. Pull your branch and merge `develop` into it to get the latest.
2. Open the **repo root** (`pulis-webapp/`) in Claude Code, not `client/`. Claude loads the
   rules and commands from the root.
3. Run the frontend:
   ```bash
   npm --prefix client install
   npm --prefix client run dev
   ```
   Open http://localhost:5173. Without `client/.env`, any username logs in on mock data. For live Supabase login, see README.

## 2. What's in the repo and why

| File / folder | What it is | What you do with it |
|---|---|---|
| `CLAUDE.md` | Project rules: stack, folder layout, colors, git flow, security rules, how to check work. Claude reads it automatically every session. | Read it once. If a rule changes, edit it in a normal commit so everyone gets it. |
| `docs/PRD-PULIS-MVP.md` | What PULIS must do in version 1: users, features, what's out of scope, acceptance criteria. | Read it. Help answer the **Open questions** at the bottom (most need the station). |
| `docs/TechDesign-PULIS-MVP.md` | How it's built: Supabase architecture, database tables, RPCs, build order. | Read it before touching `supabase/` or a store. |
| `INITIAL.md` | Template for describing a new feature. | Copy it per feature (see below). |
| `PRPs/` | Step-by-step implementation plans, one per feature. `PRPs/templates/` holds the template. | Review plans before building. Keep finished ones; they document why code looks the way it does. |
| `.claude/commands/` | `/generate-prp` and `/execute-prp` slash commands. | Use them for any feature bigger than a small fix. |
| `.claude/skills/` | `vibe-research`, `vibe-prd`, `vibe-techdesign` (project planning) and `stop-slop` (clean writing). | Only when re-planning the project or writing docs/UI text. |

## 3. Building a feature (the normal loop)

1. **Pick a feature** from the build order in `docs/TechDesign-PULIS-MVP.md`. Tell the group
   which one you're taking so two people don't build the same thing.
2. **Describe it.** Copy `INITIAL.md` to `PRPs/<feature>-initial.md` (for example
   `PRPs/documents-page-initial.md`) and fill it in. Don't edit `INITIAL.md` itself; we'd
   all conflict on it.
3. **Generate the plan.** In Claude Code:
   ```
   /generate-prp PRPs/documents-page-initial.md
   ```
   Claude reads the code and writes `PRPs/documents-page.md` with the tasks, files and checks.
4. **Review the plan.** Read it. Fix anything wrong before any code exists. This is the
   cheapest moment to catch mistakes.
5. **Build it.**
   ```
   /execute-prp PRPs/documents-page.md
   ```
   Claude builds it, runs lint and build, and checks it in the browser.
6. **Check it yourself** in the browser, then commit to your branch.
7. **Merge into `develop`** at the end of the day or when the feature is done.

Small fixes (a typo, a color, one bug) don't need a PRP. Just ask Claude directly.

Example already done: `PRPs/admin-request-handling.md` built the `/admin/requests` page.

## 4. Rules everyone follows

- Work on your own branch (`renz`, `kai`, `ricardo`). Merge into `develop` when done. Don't push to `main`.
- **No real police data in the repo**: no real names, IDs, case files, or documents. Mock data only.
- Never commit `.env` or passwords. Use `.env.example` with empty values.
- Before calling something done: `npm --prefix client run lint`, `npm --prefix client run build`,
  and click through it in the browser.
- Pages read data through their store (`pages/*/store/`, `records/`, `messages/`), never from mock
  files directly. A slice goes live by giving its store a Supabase provider; the pages don't change.

## 5. If you use a different AI (ChatGPT, Copilot, Cursor, Gemini)

The files are plain Markdown, so any AI can use them. Paste `CLAUDE.md` and the PRP you're
working on into the chat before asking it to write code. The slash commands only work in
Claude Code.

## 6. What we still need from the station

See **Open questions** in `docs/PRD-PULIS-MVP.md`. The big ones:
- Official list of departments/sections and their names
- Where PULIS will be hosted (a PC/server in the station or cloud) and who maintains it
- Which documents only the Admin head should see
- Target go-live date
