import { useEffect, useMemo, useRef, useState } from 'react'
import { logAuditEvent } from '../lib/audit.js'
import { isSupabaseEnabled, supabase } from '../lib/supabase.js'
import { SessionContext } from './context.js'
import { USERS } from './mockUsers.js'
import { isInvalidCredentialsError, MIN_PASSWORD, newPasswordProblem } from './password.js'
import { buildSelfProfilePatch, mapProfileRow, toAuthEmail } from './profileMap.js'
import { createSessionTransitions, patchAccount, resolveSessionAccount } from './sessionTransitions.js'
import { isValidSignatureDataUrl } from './signature.js'

const KEY = 'pulis.userId'
const PROFILE_SELECT =
  'id, username, rank, first_name, last_name, email, mobile, role, is_active, must_reset, department_id, departments(name)'

// The session's own wording for the rules in password.js; forms check first and word them their way.
const PASSWORD_ERRORS = {
  short: `Password must be at least ${MIN_PASSWORD} characters.`,
  same: 'New password must be different from your current password.',
  spaces: 'Password cannot start or end with spaces.',
}

function checkNewPassword(next, current = '') {
  const problem = newPasswordProblem(next, current)
  if (problem) throw new Error(PASSWORD_ERRORS[problem])
}

const SELF_EDITABLE_KEYS = ['rank', 'firstName', 'lastName', 'email', 'mobile']

function pickSelfEditable(fields = {}) {
  const next = {}
  for (const k of SELF_EDITABLE_KEYS) {
    if (fields[k] !== undefined) next[k] = fields[k]
  }
  return next
}

// Survive a page reload in mock dev; cleared when the tab closes. Storage can be blocked, so guard it.
function readSaved() {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

function save(id) {
  try {
    if (id) sessionStorage.setItem(KEY, id)
    else sessionStorage.removeItem(KEY)
  } catch {
    // ignore: the session just won't survive a reload
  }
}

async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data || !data.is_active) return null
  const profile = mapProfileRow(data)
  if (!profile) return null
  if (profile.dbRole === 'chief') {
    const { data: sigRow } = await supabase
      .from('user_signatures')
      .select('signature_data')
      .eq('user_id', userId)
      .maybeSingle()
    profile.signature = sigRow?.signature_data ?? null
  }
  return profile
}

export default function SessionProvider({ children }) {
  const [users, setUsers] = useState(USERS)
  const [userId, setUserId] = useState(readSaved)
  const [liveAccount, setLiveAccount] = useState(null)
  const [loading, setLoading] = useState(isSupabaseEnabled)
  // Prevents onAuthStateChange('SIGNED_IN'/'USER_UPDATED') from duplicating signIn() or clobbering
  // state while must_reset / password updates are in flight.
  const authBusyRef = useRef(false)
  // Orders hydrate / sign-in / sign-out so a late profile load can't restore an old account.
  const [transitions] = useState(createSessionTransitions)

  useEffect(() => {
    if (!isSupabaseEnabled) return undefined
    let active = true

    async function hydrate(session) {
      const result = await resolveSessionAccount(transitions, session, {
        fetchProfile,
        signOut: () => supabase.auth.signOut(),
      })
      // null: a newer sign-in, sign-out or auth event owns the account (and ends loading).
      if (!active || !result) return
      setLiveAccount(result.account)
      setLoading(false)
    }

    // The stored session is read asynchronously. Its place in the order is taken now, before the
    // read starts, so an auth event, sign-in or sign-out handled while it is pending makes its
    // answer outdated: a late answer can't bring back the account that was just signed out.
    const initial = transitions.begin()
    const stillInitial = () => active && transitions.isCurrent(initial)
    supabase.auth.getSession().then(
      ({ data }) => {
        if (stillInitial()) hydrate(data?.session ?? null)
      },
      () => {
        // Storage or network failed: nobody is signed in, and the sign-in page can show.
        if (!stillInitial()) return
        setLiveAccount(null)
        setLoading(false)
      },
    )
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'USER_UPDATED' || event === 'SIGNED_IN') && authBusyRef.current) return
      hydrate(session)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [transitions])

  const value = useMemo(() => {
    if (isSupabaseEnabled) {
      return {
        account: liveAccount,
        loading,
        isLiveAuth: true,
        async signIn(username, password) {
          const email = toAuthEmail(username)
          if (!email || !password) {
            throw new Error('Enter both your username and password.')
          }
          authBusyRef.current = true
          // Drops any profile still loading for an earlier session.
          const ticket = transitions.begin()
          try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) throw new Error('Invalid username or password.')

            const profile = await fetchProfile(data.user.id)
            if (!transitions.isCurrent(ticket, data.user.id)) {
              throw new Error('Sign-in was interrupted. Try again.')
            }
            if (!profile) {
              await supabase.auth.signOut()
              throw new Error('This account is disabled or missing a profile.')
            }

            Promise.resolve(
              supabase
                .from('profiles')
                .update({ last_login_at: new Date().toISOString() })
                .eq('id', data.user.id),
            ).catch(() => {})
            logAuditEvent('auth.login')

            setLiveAccount(profile)
            setLoading(false)
            return profile
          } finally {
            authBusyRef.current = false
          }
        },
        async signOut() {
          transitions.begin()
          try {
            await logAuditEvent('auth.logout')
            await supabase.auth.signOut()
          } finally {
            // Again after the awaits: a profile load that started meanwhile is outdated too.
            transitions.begin()
            setLiveAccount(null)
            setLoading(false)
          }
        },
        async updateAccount(fields, { localOnly = false } = {}) {
          if (!liveAccount) return
          const safeFields = pickSelfEditable(fields)
          if (!localOnly) {
            const patch = buildSelfProfilePatch(safeFields)
            if (Object.keys(patch).length > 0) {
              const { error } = await supabase.from('profiles').update(patch).eq('id', liveAccount.id)
              if (error) throw new Error(error.message)
            }
          }
          if (Object.keys(safeFields).length > 0) {
            setLiveAccount(patchAccount(liveAccount.id, safeFields))
          }
        },
        async saveSignature(signatureData) {
          if (!liveAccount) throw new Error('Your session expired. Sign in again.')
          if (!isValidSignatureDataUrl(signatureData)) {
            throw new Error('Draw a valid signature first.')
          }
          const { error } = await supabase.rpc('save_user_signature', {
            p_signature_data: signatureData,
          })
          if (error) throw new Error(error.message)
          setLiveAccount(patchAccount(liveAccount.id, { signature: signatureData }))
        },
        async completePasswordReset(newPassword) {
          if (!liveAccount) throw new Error('Your session expired. Sign in again.')
          const raw = newPassword ?? ''
          checkNewPassword(raw)
          authBusyRef.current = true
          try {
            const { error: authErr } = await supabase.auth.updateUser({ password: raw })
            if (authErr) throw new Error(authErr.message)

            const { error: profileErr } = await supabase
              .from('profiles')
              .update({ must_reset: false })
              .eq('id', liveAccount.id)
            if (profileErr) {
              throw new Error(
                `Your password was updated, but we couldn't finish clearing your reset flag (${profileErr.message}). Please try again.`,
              )
            }

            const updated = { ...liveAccount, mustReset: false }
            setLiveAccount(patchAccount(liveAccount.id, { mustReset: false }))
            logAuditEvent('auth.password_changed')
            return updated
          } finally {
            authBusyRef.current = false
          }
        },
        async changePassword(currentPassword, newPassword) {
          if (!liveAccount) throw new Error('Your session expired. Sign in again.')
          if (!currentPassword) throw new Error('Enter your current password.')
          const raw = newPassword ?? ''
          checkNewPassword(raw, currentPassword)

          const { data: userData } = await supabase.auth.getUser()
          const authEmail = userData?.user?.email || toAuthEmail(liveAccount.username)
          if (!authEmail) throw new Error('Your session expired. Sign in again.')

          authBusyRef.current = true
          try {
            const { error: verifyErr } = await supabase.auth.signInWithPassword({
              email: authEmail,
              password: currentPassword,
            })
            if (verifyErr) {
              throw new Error(
                isInvalidCredentialsError(verifyErr)
                  ? 'Current password is incorrect.'
                  : verifyErr.message || "Couldn't verify your current password.",
              )
            }

            const { error: authErr } = await supabase.auth.updateUser({ password: raw })
            if (authErr) throw new Error(authErr.message)

            logAuditEvent('auth.password_changed')
          } finally {
            authBusyRef.current = false
          }
        },
      }
    }

    const account = users.find((u) => u.id === userId) ?? null
    const findDemoUser = (username) => users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase())
    return {
      account,
      loading: false,
      isLiveAuth: false,
      // Mock fallback when VITE_SUPABASE_* env vars are not set.
      signIn(username) {
        const user = findDemoUser(username) ?? users[0]
        setUserId(user.id)
        save(user.id)
        return user
      },
      signOut() {
        setUserId(null)
        save(null)
      },
      updateAccount(fields) {
        const safeFields = pickSelfEditable(fields)
        if (Object.keys(safeFields).length === 0) return
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, ...safeFields } : u)))
      },
      async saveSignature(signatureData) {
        if (!isValidSignatureDataUrl(signatureData)) {
          throw new Error('Draw a valid signature first.')
        }
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, signature: signatureData } : u)))
      },
      async completePasswordReset(newPassword) {
        const raw = newPassword ?? ''
        checkNewPassword(raw)
        const current = users.find((u) => u.id === userId)
        if (!current) throw new Error('Your session expired. Sign in again.')
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, mustReset: false } : u)))
        return { ...current, mustReset: false }
      },
      async changePassword(currentPassword, newPassword) {
        if (!currentPassword) throw new Error('Enter your current password.')
        const raw = newPassword ?? ''
        checkNewPassword(raw, currentPassword)
        const current = users.find((u) => u.id === userId)
        if (!current) throw new Error('Your session expired. Sign in again.')
      },
    }
  }, [users, userId, liveAccount, loading, transitions])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
