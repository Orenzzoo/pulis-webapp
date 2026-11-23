---
description: Implement a feature from a PRP file and validate it
argument-hint: <PRP file, e.g. PRPs/document-request.md>
---

# Execute PRP

Adapted from coleam00/context-engineering-intro (MIT).

## PRP file: $ARGUMENTS

1. **Load** the PRP and `CLAUDE.md`. Research further if the PRP leaves gaps.
2. **Plan** the work as a task list, following the PRP's task order and the patterns it names.
3. **Implement** every task.
4. **Validate**
   - `npm --prefix client run lint`
   - `npm --prefix client run build`
   - Run the browser steps from the PRP against http://localhost:5173.
   - Fix failures and re-run until everything passes.
5. **Finish**: re-read the PRP, tick off its success criteria, and report what was built,
   what was checked, and anything left undone. Don't commit unless asked.
