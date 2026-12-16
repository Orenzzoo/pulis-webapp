import { useEffect, useMemo, useRef, useState } from 'react'
import { logAuditEvent } from '../lib/audit.js'
import { isSupabaseEnabled, supabase } from '../lib/supabase.js'
import { SessionContext } from './context.js'
import { USERS } from './mockUsers.js'
import { isInvalidCredentialsError, MIN_PASSWORD } from './password.js'
import { buildSelfProfilePatch, mapProfileRow, toAuthEmail } from './profileMap.js'
import { isValidSignatureDataUrl } from './signature.js'

const KEY = 'pulis.userId'
const PROFILE_SELECT =
  'id, username, rank, first_name, last_name, email, mobile, role, is_active, must_reset, department_id, departments(name)'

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

  useEffect(() => {
    if (!isSupabaseEnabled) return undefined
    let active = true

    async function hydrate(session) {
      if (!session?.user) {
        if (active) {
          setLiveAccount(null)
          setLoading(false)
        }
        return
      }
      try {
        const profile = await fetchProfile(session.user.id)
        if (!profile) await supabase.auth.signOut()
        if (active) setLiveAccount(profile)
      } catch {
        if (active) setLiveAccount(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => hydrate(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'USER_UPDATED' || event === 'SIGNED_IN') && authBusyRef.current) return
      hydrate(session)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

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
          try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) throw new Error('Invalid username or password.')

            const profile = await fetchProfile(data.user.id)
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
            return profile
          } finally {
            authBusyRef.current = false
          }
        },
        async signOut() {
          try {
            await logAuditEvent('auth.logout')
            await supabase.auth.signOut()
          } finally {
            setLiveAccount(null)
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
            setLiveAccount((prev) => (prev ? { ...prev, ...safeFields } : prev))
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
          setLiveAccount((prev) => (prev ? { ...prev, signature: signatureData } : prev))
        },
        async completePasswordReset(newPassword) {
          if (!liveAccount) throw new Error('Your session expired. Sign in again.')
          const raw = newPassword ?? ''
          const trimmed = raw.trim()
          if (trimmed.length < MIN_PASSWORD) {
            throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
          }
          if (raw !== trimmed) {
            throw new Error('Password cannot start or end with spaces.')
          }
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
            setLiveAccount(updated)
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
          const trimmed = raw.trim()
          if (trimmed.length < MIN_PASSWORD) {
            throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
          }
          if (trimmed === currentPassword) {
            throw new Error('New password must be different from your current password.')
          }
          if (raw !== trimmed) {
            throw new Error('Password cannot start or end with spaces.')
          }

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
    return {
      account,
      loading: false,
      isLiveAuth: false,
      // Mock fallback when VITE_SUPABASE_* env vars are not set.
      signIn(username) {
        const user = users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase()) ?? users[0]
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
        const trimmed = raw.trim()
        if (trimmed.length < MIN_PASSWORD) {
          throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
        }
        if (raw !== trimmed) {
          throw new Error('Password cannot start or end with spaces.')
        }
        const current = users.find((u) => u.id === userId)
        if (!current) throw new Error('Your session expired. Sign in again.')
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, mustReset: false } : u)))
        return { ...current, mustReset: false }
      },
      async changePassword(currentPassword, newPassword) {
        if (!currentPassword) throw new Error('Enter your current password.')
        const raw = newPassword ?? ''
        const trimmed = raw.trim()
        if (trimmed.length < MIN_PASSWORD) {
          throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
        }
        if (trimmed === currentPassword) {
          throw new Error('New password must be different from your current password.')
        }
        if (raw !== trimmed) {
          throw new Error('Password cannot start or end with spaces.')
        }
        const current = users.find((u) => u.id === userId)
        if (!current) throw new Error('Your session expired. Sign in again.')
      },
    }
  }, [users, userId, liveAccount, loading])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
