import { useMemo, useState } from 'react'
import { SessionContext } from './context.js'
import { USERS } from './mockUsers.js'

const KEY = 'pulis.userId'

// Survive a page reload in dev; cleared when the tab closes. Storage can be blocked, so guard it.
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

// Mock sign-in. When the API lands, signIn posts to /api/auth/login and account comes from the server.
export default function SessionProvider({ children }) {
  const [users, setUsers] = useState(USERS)
  const [userId, setUserId] = useState(readSaved)

  const value = useMemo(() => {
    const account = users.find((u) => u.id === userId) ?? null
    const findDemoUser = (username) => users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase())
    return {
      account,
      demoAccounts: users.map(({ role, username }) => ({ role, username })),
      demoRoleFor: (username) => findDemoUser(username)?.role ?? null,
      // No password check until the backend exists. Unknown usernames fall back to the first user (Admin).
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
      // Mock: password changes are not stored anywhere.
      updateAccount(fields) {
        setUsers((list) => list.map((u) => (u.id === userId ? { ...u, ...fields } : u)))
      },
    }
  }, [users, userId])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
