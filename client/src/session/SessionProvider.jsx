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
  // Prevents onAuthStateChange('USER_UPDATED') from overwriting state before must_reset clears.
  const resettingRef = useRef(false)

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
      if ((event === 'USER_UPDATED' || event === 'SIGNED_IN') && resettingRef.current) return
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
          const { data, error } = await supabase.auth.signInWithPassword({ email, password })
          if (error) throw new Error('Invalid username or password.')

          const profile = await fetchProfile(data.user.id)
          if (!profile) {
            await supabase.auth.signOut()
            throw new Error('This account is disabled or missing a profile.')
          }

          supabase
            .from('profiles')
            .update({ last_login_at: new Date().toISOString() })
            .eq('id', data.user.id)
            .then(() => {})
          logAuditEvent('auth.login')

          setLiveAccount(profile)
          return profile
        },
        async signOut() {
          await logAuditEvent('auth.logout')
          await supabase.auth.signOut()
          setLiveAccount(null)
        },
        async updateAccount(fields) {
          if (!liveAccount) return
          const { username: _lockedUsername, ...safeFields } = fields ?? {}
          void _lockedUsername
          const patch = buildSelfProfilePatch(safeFields)
          if (Object.keys(patch).length > 0) {
            const { error } = await supabase.from('profiles').update(patch).eq('id', liveAccount.id)
            if (error) throw new Error(error.message)
          }
          setLiveAccount((prev) => (prev ? { ...prev, ...safeFields } : prev))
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
          const trimmed = (newPassword ?? '').trim()
          if (trimmed.length < MIN_PASSWORD) {
            throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
          }
          resettingRef.current = true
          try {
            const { error: authErr } = await supabase.auth.updateUser({ password: trimmed })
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
            resettingRef.current = false
          }
        },
        async changePassword(currentPassword, newPassword) {
          if (!liveAccount) throw new Error('Your session expired. Sign in again.')
          if (!currentPassword) throw new Error('Enter your current password.')
          const trimmed = (newPassword ?? '').trim()
          if (trimmed.length < MIN_PASSWORD) {
            throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
          }
          if (trimmed === currentPassword) {
            throw new Error('New password must be different from your current password.')
          }

          const { data: userData } = await supabase.auth.getUser()
          const authEmail = userData?.user?.email || toAuthEmail(liveAccount.username)
          if (!authEmail) throw new Error('Your session expired. Sign in again.')

          resettingRef.current = true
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

            const { error: authErr } = await supabase.auth.updateUser({ password: trimmed })
            if (authErr) throw new Error(authErr.message)

            logAuditEvent('auth.password_changed')
          } finally {
            resettingRef.current = false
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
        const { username: _lockedUsername, ...safeFields } = fields ?? {}
        void _lockedUsername
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, ...safeFields } : u)))
      },
      async saveSignature(signatureData) {
        if (!isValidSignatureDataUrl(signatureData)) {
          throw new Error('Draw a valid signature first.')
        }
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, signature: signatureData } : u)))
      },
      async completePasswordReset(newPassword) {
        const trimmed = (newPassword ?? '').trim()
        if (trimmed.length < MIN_PASSWORD) {
          throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
        }
        const current = users.find((u) => u.id === userId)
        if (!current) throw new Error('Your session expired. Sign in again.')
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, mustReset: false } : u)))
        return { ...current, mustReset: false }
      },
      async changePassword(currentPassword, newPassword) {
        if (!currentPassword) throw new Error('Enter your current password.')
        const trimmed = (newPassword ?? '').trim()
        if (trimmed.length < MIN_PASSWORD) {
          throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`)
        }
        if (trimmed === currentPassword) {
          throw new Error('New password must be different from your current password.')
        }
        const current = users.find((u) => u.id === userId)
        if (!current) throw new Error('Your session expired. Sign in again.')
      },
    }
  }, [users, userId, liveAccount, loading])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
