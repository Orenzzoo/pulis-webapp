name: "PULIS PRP template"
description: |
  Adapted from coleam00/context-engineering-intro (MIT) for React + Vite / Express / PostgreSQL.
  Follow all rules in CLAUDE.md.

---

## Goal
[The end state, specifically. Which role, which page, what the user can do afterwards.]

## Why
- [Which manual/paper process this replaces]
- [Who at the station benefits]

## What
[User-visible behavior and technical requirements]

### Success criteria
- [ ] [Observable outcome, e.g. "Admin can open a request and mark it released"]

## All needed context

### References
```yaml
- file: client/src/pages/admin/components/DocList.jsx
  why: [pattern to mirror]

- url: [official docs URL]
  why: [section needed]
```

### Current tree (relevant part)
```

```

### Files to add or change
```

```

### Gotchas
```
# Files that export components must export only components (react-refresh lint rule) -> helpers go in utils/
# Colors: use var(--…) tokens from client/src/index.css
# Mock data lives in pages/<role>/data/ until the API exists
# [feature-specific gotchas]
```

## Implementation blueprint

### Data shape
```js
// e.g. { id, title, fromDept, toDept, status: 'pending' | 'released', requestedAt }
```

### Tasks, in order
```yaml
Task 1:
CREATE client/src/pages/admin/components/NewThing.jsx:
  - MIRROR pattern from: client/src/pages/admin/components/DocList.jsx

Task 2:
MODIFY client/src/pages/admin/AdminDashboard.jsx:
  - ADD state and wire NewThing in
```

### Integration points
```yaml
ROUTES:  client/src/App.jsx
STYLES:  client/src/pages/<role>/<Role>.css
API:     server/routes/... (when backend exists)
DB:      migration file (when backend exists)
```

## Validation loop

### Level 1: lint and build
```bash
npm --prefix client run lint
npm --prefix client run build
```

### Level 2: in the browser
```
npm --prefix client run dev  ->  http://localhost:5173/<route>
1. [click X, expect Y]
2. [error/empty case, expect Z]
3. Check at phone width (~375px)
```

### Level 3: API (when backend exists)
```bash
curl -X POST http://localhost:<port>/api/... -H "Content-Type: application/json" -d '{...}'
```

## Final checklist
- [ ] Lint and build pass
- [ ] Browser steps pass, including empty/error states
- [ ] No real police data added
- [ ] README/docs updated if setup changed

## Anti-patterns
- Don't invent a new pattern when an existing component does the job
- Don't hardcode colors or department names that belong in data/tokens
- Don't call it done because the build passes
