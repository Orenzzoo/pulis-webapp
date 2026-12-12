import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const JSON_HEADERS = {
  ...CORS_HEADERS,
  'Content-Type': 'application/json',
}

const PROFILES_SELECT =
  'id, username, rank, first_name, last_name, email, mobile, role, is_active, must_reset, last_login_at, created_at, department_id, personnel_id, departments(name), personnel(badge_no)'

const ALLOWED_DEPT_ROLES = new Set([
  'admin',
  'pcr',
  'logistics',
  'police_clearance',
  'toc',
  'inves',
  'hrau',
  'wcpd',
  'operations',
  'chief',
])

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const USERNAME_RE = /^[a-z0-9._]{3,40}$/
const EMAIL_RE = /^\S+@\S+\.\S+$/
const MOBILE_RE = /^(\+63|0)9\d{9}$/
const MIN_PASSWORD = 10
// 100-year ban prevents sign-in and token refresh until re-enabled with 'none'.
const DISABLE_BAN_DURATION = '876000h'

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS })
}

function cleanStr(value: unknown, maxLen = 120): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : ''
}

function authEmailFor(username: string): string {
  return `${username}@pulis.local`
}

function formatName(rank: string, firstName: string, lastName: string): string {
  return [rank, firstName, lastName].filter(Boolean).join(' ').trim()
}

function extractClientIp(req: Request): string {
  const raw = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? ''
  return raw.trim().slice(0, 64)
}

function randomInt(max: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] % max
}

function generateTempPassword(): string {
  const words = ['Pulis', 'Sjdm', 'Station', 'Duty', 'Badge', 'Sector']
  const symbols = ['!', '#', '@', '$']
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const word = words[randomInt(words.length)]
  const digits = String(1000 + randomInt(9000))
  const sym = symbols[randomInt(symbols.length)]
  let tail = ''
  for (let i = 0; i < 4; i++) tail += alphabet[randomInt(alphabet.length)]
  return `${word}${digits}${sym}${tail}`
}

function friendlyProfileWriteError(err: { code?: string; message?: string } | null): { status: number; message: string } {
  const msg = err?.message ?? ''
  if (err?.code === '23505' || msg.includes('duplicate key')) {
    if (msg.includes('username')) return { status: 409, message: 'This username is already taken.' }
    if (msg.includes('email')) return { status: 409, message: 'This email address is already in use.' }
    return { status: 409, message: 'An account with those login details already exists.' }
  }
  return { status: 500, message: msg || "Couldn't save the account profile." }
}

function validateCommonFields(body: Record<string, unknown>) {
  const rank = cleanStr(body.rank, 24)
  const firstName = cleanStr(body.firstName, 80)
  const lastName = cleanStr(body.lastName, 80)
  const department = cleanStr(body.department, 80)
  const username = cleanStr(body.username, 40).toLowerCase()
  const email = cleanStr(body.email, 120).toLowerCase()
  const mobile = cleanStr(body.mobile, 32)

  if (!firstName) return { error: 'Please enter a first name.' }
  if (!lastName) return { error: 'Please enter a last name.' }
  if (!department) return { error: 'Please choose a department.' }
  if (!USERNAME_RE.test(username)) {
    return { error: 'Username must be 3–40 letters, numbers, dots, or underscores.' }
  }
  if (!email || !EMAIL_RE.test(email)) return { error: 'Please enter a valid email address.' }
  if (mobile && !MOBILE_RE.test(mobile.replace(/[\s-]/g, ''))) {
    return { error: 'Phone number must use 09XXXXXXXXX or +639XXXXXXXXX.' }
  }

  return { fields: { rank, firstName, lastName, department, username, email, mobile } }
}

async function resolveDepartment(admin: SupabaseClient, deptName: string) {
  const { data, error } = await admin
    .from('departments')
    .select('id, name, code')
    .eq('name', deptName)
    .maybeSingle()

  if (error) return { error: 'Could not look up the selected department.', status: 500 }
  if (!data || !ALLOWED_DEPT_ROLES.has(data.code)) {
    return { error: `Unknown department: ${deptName}`, status: 400 }
  }
  return { dept: data as { id: string; name: string; code: string } }
}

async function fetchProfileRow(admin: SupabaseClient, id: string) {
  const { data, error } = await admin
    .from('profiles')
    .select(PROFILES_SELECT)
    .eq('id', id)
    .maybeSingle()

  if (error) return { error: error.message }
  return { profile: data }
}

async function writeAudit(
  admin: SupabaseClient,
  callerId: string,
  action: string,
  entityId: string,
  detail: Record<string, unknown>,
  ip: string,
) {
  const { error } = await admin.from('audit_log').insert({
    user_id: callerId,
    action,
    entity: 'profile',
    entity_id: entityId,
    detail,
    ip,
  })
  if (error) {
    console.error(`[manage-accounts] audit_log insert failed (${action}):`, error.message)
  }
}

function deptNameFromProfile(profile: Record<string, unknown> | null): string {
  if (!profile) return ''
  const raw = profile.departments as { name?: string } | { name?: string }[] | null
  if (Array.isArray(raw)) return raw[0]?.name ?? ''
  return raw?.name ?? ''
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Account service is not configured on the server.' }, 500)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return jsonResponse({ error: 'Sign in required.' }, 401)
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Verify the caller's token against Supabase Auth, then check their active Admin/Sysadmin profile.
  const { data: authData, error: authErr } = await admin.auth.getUser(token)
  if (authErr || !authData?.user) {
    return jsonResponse({ error: 'Your session is invalid or expired. Sign in again.' }, 401)
  }

  const { data: caller, error: callerErr } = await admin
    .from('profiles')
    .select('id, role, is_active')
    .eq('id', authData.user.id)
    .maybeSingle()

  if (callerErr || !caller || !caller.is_active || !['admin', 'sysadmin'].includes(caller.role)) {
    return jsonResponse({ error: 'Only active Admin or System Admin accounts can manage accounts.' }, 403)
  }

  let body: Record<string, unknown>
  try {
    const parsed = await req.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Invalid request body.' }, 400)
    }
    body = parsed as Record<string, unknown>
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400)
  }

  const action = cleanStr(body.action, 32)
  const ip = extractClientIp(req)

  // -------------------------------------------------------------------------
  // CREATE
  // -------------------------------------------------------------------------
  if (action === 'create') {
    const checked = validateCommonFields(body)
    if (checked.error || !checked.fields) return jsonResponse({ error: checked.error }, 400)
    const { rank, firstName, lastName, department, username, email, mobile } = checked.fields

    const rawPassword = typeof body.password === 'string' ? body.password.trim() : ''
    const tempPassword = rawPassword || generateTempPassword()
    if (tempPassword.length < MIN_PASSWORD) {
      return jsonResponse({ error: `Temporary password must be at least ${MIN_PASSWORD} characters.` }, 400)
    }

    const resolved = await resolveDepartment(admin, department)
    if (resolved.error || !resolved.dept) {
      return jsonResponse({ error: resolved.error }, resolved.status ?? 400)
    }
    const dept = resolved.dept
    // Role is derived strictly from the department record on the server, never trusted from the client.
    const role = dept.code

    const { data: existingUsername } = await admin
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle()
    if (existingUsername) return jsonResponse({ error: 'This username is already taken.' }, 409)

    const { data: existingEmail } = await admin
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()
    if (existingEmail) return jsonResponse({ error: 'This email address is already in use.' }, 409)

    const { data: createdAuth, error: createAuthErr } = await admin.auth.admin.createUser({
      email: authEmailFor(username),
      password: tempPassword,
      email_confirm: true,
    })

    if (createAuthErr || !createdAuth?.user) {
      const duplicate = /already|exists|registered/i.test(createAuthErr?.message ?? '')
      return jsonResponse(
        { error: duplicate ? 'This username is already taken.' : createAuthErr?.message || "Couldn't create login account." },
        duplicate ? 409 : 400,
      )
    }

    const newUserId = createdAuth.user.id
    const { data: insertedProfile, error: insertErr } = await admin
      .from('profiles')
      .insert({
        id: newUserId,
        username,
        rank,
        first_name: firstName,
        last_name: lastName,
        email,
        mobile,
        department_id: dept.id,
        role,
        is_active: true,
        must_reset: true,
      })
      .select(PROFILES_SELECT)
      .single()

    if (insertErr || !insertedProfile) {
      // Roll back the Auth user so failed profile inserts never leave orphaned logins.
      await admin.auth.admin.deleteUser(newUserId)
      const mapped = friendlyProfileWriteError(insertErr)
      return jsonResponse({ error: mapped.message }, mapped.status)
    }

    await writeAudit(
      admin,
      caller.id,
      'account.created',
      newUserId,
      {
        target_name: formatName(rank, firstName, lastName),
        target_username: username,
        department: dept.name,
        role,
      },
      ip,
    )

    return jsonResponse({ id: newUserId, profile: insertedProfile, tempPassword }, 201)
  }

  // -------------------------------------------------------------------------
  // UPDATE
  // -------------------------------------------------------------------------
  if (action === 'update') {
    const id = cleanStr(body.id, 64)
    if (!UUID_RE.test(id)) return jsonResponse({ error: 'Invalid account ID.' }, 400)

    const checked = validateCommonFields(body)
    if (checked.error || !checked.fields) return jsonResponse({ error: checked.error }, 400)
    const { rank, firstName, lastName, department, username, email, mobile } = checked.fields

    const { profile: existing, error: fetchErr } = await fetchProfileRow(admin, id)
    if (fetchErr) return jsonResponse({ error: fetchErr }, 500)
    if (!existing) return jsonResponse({ error: 'Account not found.' }, 404)

    const resolved = await resolveDepartment(admin, department)
    if (resolved.error || !resolved.dept) {
      return jsonResponse({ error: resolved.error }, resolved.status ?? 400)
    }
    const dept = resolved.dept
    // Preserve sysadmin if editing an existing sysadmin within the same department; otherwise derive from department.
    const nextRole =
      existing.role === 'sysadmin' && dept.id === existing.department_id ? 'sysadmin' : dept.code

    if (id === caller.id && !['admin', 'sysadmin'].includes(nextRole)) {
      return jsonResponse({ error: 'You cannot move your own signed-in account out of Admin.' }, 400)
    }

    const { data: dupUsername } = await admin
      .from('profiles')
      .select('id')
      .eq('username', username)
      .neq('id', id)
      .maybeSingle()
    if (dupUsername) return jsonResponse({ error: 'This username is already taken.' }, 409)

    const { data: dupEmail } = await admin
      .from('profiles')
      .select('id')
      .eq('email', email)
      .neq('id', id)
      .maybeSingle()
    if (dupEmail) return jsonResponse({ error: 'This email address is already in use.' }, 409)

    const prevUsername = String(existing.username ?? '').toLowerCase()
    const usernameChanged = username !== prevUsername
    if (usernameChanged) {
      const { error: authUpdateErr } = await admin.auth.admin.updateUserById(id, {
        email: authEmailFor(username),
        email_confirm: true,
      })
      if (authUpdateErr) {
        const duplicate = /already|exists|registered/i.test(authUpdateErr.message ?? '')
        return jsonResponse(
          { error: duplicate ? 'This username is already taken.' : authUpdateErr.message },
          duplicate ? 409 : 400,
        )
      }
    }

    const { data: updatedProfile, error: updateErr } = await admin
      .from('profiles')
      .update({
        rank,
        first_name: firstName,
        last_name: lastName,
        department_id: dept.id,
        role: nextRole,
        username,
        email,
        mobile,
      })
      .eq('id', id)
      .select(PROFILES_SELECT)
      .single()

    if (updateErr || !updatedProfile) {
      if (usernameChanged && prevUsername) {
        await admin.auth.admin.updateUserById(id, {
          email: authEmailFor(prevUsername),
          email_confirm: true,
        })
      }
      const mapped = friendlyProfileWriteError(updateErr)
      return jsonResponse({ error: mapped.message }, mapped.status)
    }

    const prevDept = deptNameFromProfile(existing as Record<string, unknown>)
    const detail: Record<string, unknown> = {
      target_name: formatName(rank, firstName, lastName),
      target_username: username,
      department: dept.name,
      role: nextRole,
    }
    if (prevDept && prevDept !== dept.name) {
      detail.from = prevDept
      detail.to = dept.name
    } else if (usernameChanged) {
      detail.from = prevUsername
      detail.to = username
    }

    await writeAudit(admin, caller.id, 'account.updated', id, detail, ip)

    return jsonResponse({ id, profile: updatedProfile }, 200)
  }

  // -------------------------------------------------------------------------
  // RESET PASSWORD
  // -------------------------------------------------------------------------
  if (action === 'reset-password') {
    const id = cleanStr(body.id, 64)
    if (!UUID_RE.test(id)) return jsonResponse({ error: 'Invalid account ID.' }, 400)

    const { profile: existing, error: fetchErr } = await fetchProfileRow(admin, id)
    if (fetchErr) return jsonResponse({ error: fetchErr }, 500)
    if (!existing) return jsonResponse({ error: 'Account not found.' }, 404)
    if (!existing.is_active) {
      return jsonResponse({ error: 'Cannot reset password for a disabled account. Turn it back on first.' }, 400)
    }

    const rawPassword = typeof body.password === 'string' ? body.password.trim() : ''
    const tempPassword = rawPassword || generateTempPassword()
    if (tempPassword.length < MIN_PASSWORD) {
      return jsonResponse({ error: `Temporary password must be at least ${MIN_PASSWORD} characters.` }, 400)
    }

    const { error: pwErr } = await admin.auth.admin.updateUserById(id, { password: tempPassword })
    if (pwErr) {
      return jsonResponse({ error: pwErr.message || "Couldn't reset password." }, 400)
    }

    const { error: flagErr } = await admin
      .from('profiles')
      .update({ must_reset: true })
      .eq('id', id)
    if (flagErr) {
      return jsonResponse({ error: "Password was changed, but couldn't mark temporary reset flag." }, 500)
    }

    await writeAudit(
      admin,
      caller.id,
      'account.password_reset',
      id,
      {
        target_name: formatName(existing.rank ?? '', existing.first_name ?? '', existing.last_name ?? ''),
        target_username: existing.username ?? '',
        department: deptNameFromProfile(existing as Record<string, unknown>),
        role: existing.role ?? '',
      },
      ip,
    )

    return jsonResponse({ id, tempPassword }, 200)
  }

  // -------------------------------------------------------------------------
  // TOGGLE STATUS (disable / enable)
  // -------------------------------------------------------------------------
  if (action === 'toggle-status') {
    const id = cleanStr(body.id, 64)
    if (!UUID_RE.test(id)) return jsonResponse({ error: 'Invalid account ID.' }, 400)
    if (typeof body.isActive !== 'boolean') {
      return jsonResponse({ error: 'Missing target status (isActive).' }, 400)
    }
    const isActive = body.isActive

    if (id === caller.id && !isActive) {
      return jsonResponse({ error: 'You cannot disable your own signed-in account.' }, 400)
    }

    const { profile: existing, error: fetchErr } = await fetchProfileRow(admin, id)
    if (fetchErr) return jsonResponse({ error: fetchErr }, 500)
    if (!existing) return jsonResponse({ error: 'Account not found.' }, 404)

    const { error: banErr } = await admin.auth.admin.updateUserById(id, {
      ban_duration: isActive ? 'none' : DISABLE_BAN_DURATION,
    })
    if (banErr) {
      return jsonResponse({ error: banErr.message || "Couldn't update login status." }, 400)
    }

    const { data: updatedProfile, error: statusErr } = await admin
      .from('profiles')
      .update({ is_active: isActive })
      .eq('id', id)
      .select(PROFILES_SELECT)
      .single()

    if (statusErr || !updatedProfile) {
      // Revert Auth ban state if the profile update fails.
      await admin.auth.admin.updateUserById(id, {
        ban_duration: existing.is_active ? 'none' : DISABLE_BAN_DURATION,
      })
      return jsonResponse({ error: statusErr?.message || "Couldn't update account status." }, 500)
    }

    await writeAudit(
      admin,
      caller.id,
      isActive ? 'account.enabled' : 'account.disabled',
      id,
      {
        target_name: formatName(existing.rank ?? '', existing.first_name ?? '', existing.last_name ?? ''),
        target_username: existing.username ?? '',
        department: deptNameFromProfile(existing as Record<string, unknown>),
        role: existing.role ?? '',
        status: isActive ? 'active' : 'inactive',
      },
      ip,
    )

    return jsonResponse({ id, isActive, profile: updatedProfile }, 200)
  }

  return jsonResponse({ error: `Unsupported action: ${action || '(empty)'}` }, 400)
})
