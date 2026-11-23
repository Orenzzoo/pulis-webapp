---
description: Research the codebase and write an implementation plan (PRP) for a feature request
argument-hint: <feature file, e.g. PRPs/documents-page-initial.md>
---

# Create PRP

Adapted from coleam00/context-engineering-intro (MIT).

## Feature file: $ARGUMENTS

Read the feature file first. Write a PRP (product requirements prompt) that gives an
implementing agent everything it needs to build the feature in one pass. The agent only
sees the PRP, the codebase and `CLAUDE.md`, so include your research findings or point
to them.

## Research

1. **Codebase**
   - Read `CLAUDE.md`, and `docs/PRD-*.md` / `docs/TechDesign-*.md` if present.
   - Find similar components/pages under `client/src/pages/` and note the patterns to mirror.
   - Check which mock data or API the feature reads from.
2. **External**
   - Official docs for any library involved (React, react-router, Express, pg). Include URLs.
   - Known gotchas for the versions in `client/package.json`.
3. **Ask the user** when the feature file leaves out something that changes the design
   (who can see it, which departments, approval steps, required fields).

## Write the PRP

Use `PRPs/templates/prp_base.md`. Include:
- Real file paths and snippets to mirror.
- Ordered task list (create/modify which files).
- Gotchas for this codebase.
- Validation gates that can actually run here:
  ```bash
  npm --prefix client run lint
  npm --prefix client run build
  ```
  plus the exact browser steps to check the feature on http://localhost:5173.

Think the approach through before writing.

## Output

Save as `PRPs/<feature-name>.md`. Then report:
- a one-paragraph summary of the plan
- open questions, if any
- a 1–10 confidence score for a one-pass implementation
