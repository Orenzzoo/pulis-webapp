# AGENTS.md

The rules for working in this repo are in `CLAUDE.md`. Read it before changing anything.
It covers the stack, folder layout, design tokens, git flow, security rules and how to
check your work.

Two rules that hold even if you read nothing else:

- Never commit real police documents, personnel names, IDs or case data. Mock data only.
- Before calling work done, run `npm --prefix client run lint` and
  `npm --prefix client run build`, then click through the changed flow in the browser.

Project scope is in `docs/PRD-PULIS-MVP.md` and `docs/TechDesign-PULIS-MVP.md`. How the
team works with AI is in `docs/TEAM-GUIDE.md`.
