# Deployment notes

Changes in the client that need something on the Supabase side first. They are for the
authorized backend developer. The frontend team does not run migrations.

## Migration 015: Chief sign-off signatures

File: `supabase/migrations/015_user_signatures.sql` (unchanged from develop `2c463d2`).

**What it adds:** the private `public.user_signatures` table (RLS: the Chief reads only their own
row) and the `public.save_user_signature(text)` RPC, which writes `profile.signature_saved` to
`audit_log`.

**Depends on:** `private.current_user_role()` and `private.write_audit(...)` from earlier
migrations: the role check is created in 002 and moved to `private` in 004, the audit writer is
in 010. Apply 015 after them.

**Client code that uses it** (live mode only, when `client/.env` is set):
- `session/SessionProvider.jsx` reads the Chief's saved signature from `user_signatures` when
  the profile loads, and `saveSignature()` calls `save_user_signature`.
- `components/SignOffDialog.jsx` saves a newly drawn signature before signing off when
  "Save this as my signature for next time" is ticked.

**Before 015 is applied:**
- Loading the profile still works. The signature lookup error is ignored, so the Chief has no
  saved signature.
- Signing off with that box ticked fails with "Couldn't save your signature…".
  Nothing is signed. Unticking it signs off normally.

Mock mode (no `client/.env`) keeps the signature in memory for the tab and needs no migration.

## develop fa693c2 (Catuz, 2026-12-16): no new migration

These three commits change client code only. They add one optional setting to `.env.example`
and `client/.env.example`:

- `VITE_ACCOUNTS_FUNCTION`: the name of the Edge Function behind Admin's account management.
  Leave it empty to use `manage-accounts`, the function from `supabase/functions/manage-accounts`
  (added in #15). Set it only if that function is deployed under another name.

`.env.example` also drops the old Route B settings (`DATABASE_URL`, `SESSION_SECRET`, `PORT`,
`STORAGE_DIR`). Nothing in the client reads them.
