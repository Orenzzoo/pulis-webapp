import { useEffect, useMemo, useState } from 'react'
import { isSupabaseEnabled, supabase } from '../lib/supabase.js'
import { SessionContext } from './context.js'
import { USERS } from './mockUsers.js'
import { mapProfileRow, toAuthEmail } from './profileMap.js'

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
  return mapProfileRow(data)
}

export default function SessionProvider({ children }) {
  const [users, setUsers] = useState(USERS)
  const [userId, setUserId] = useState(readSaved)
  const [liveAccount, setLiveAccount] = useState(null)
  const [loading, setLoading] = useState(isSupabaseEnabled)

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
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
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

          setLiveAccount(profile)
          return profile
        },
        async signOut() {
          await supabase.auth.signOut()
          setLiveAccount(null)
        },
        async updateAccount(fields) {
          if (!liveAccount) return
          const patch = {}
          if (fields.rank !== undefined) patch.rank = fields.rank
          if (fields.firstName !== undefined) patch.first_name = fields.firstName
          if (fields.lastName !== undefined) patch.last_name = fields.lastName
          if (fields.username !== undefined) patch.username = fields.username
          if (fields.email !== undefined) patch.email = fields.email
          if (fields.mobile !== undefined) patch.mobile = fields.mobile

          const { error } = await supabase.from('profiles').update(patch).eq('id', liveAccount.id)
          if (error) throw new Error(error.message)
          setLiveAccount((prev) => (prev ? { ...prev, ...fields } : prev))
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
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, ...fields } : u)))
      },
    }
  }, [users, userId, liveAccount, loading])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
