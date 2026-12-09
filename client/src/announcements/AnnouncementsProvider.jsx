import { useEffect, useMemo, useReducer, useRef } from 'react'
import { AnnouncementsContext } from './context.js'
import { announcementsReducer } from './reducer.js'
import { ANNOUNCEMENTS } from './mockAnnouncements.js'
import { displayName } from '../utils/account.js'
import { useSession } from '../session/useSession.js'

function nextId(items) {
  const max = Math.max(0, ...items.map((a) => Number(a.id.split('-')[1]) || 0))
  return `ANN-${String(max + 1).padStart(4, '0')}`
}

// Lives above every role's pages (like Messages), so what the Chief posts shows up for the
// departments after switching accounts in the same tab (until reload).
export default function AnnouncementsProvider({ children }) {
  const [state, dispatch] = useReducer(announcementsReducer, { announcements: ANNOUNCEMENTS })
  const { account } = useSession()
  const mine = account?.department ?? ''
  const me = account ? displayName(account) : ''

  const listRef = useRef(state.announcements)
  useEffect(() => {
    listRef.current = state.announcements
  }, [state.announcements])

  const actions = useMemo(() => ({
    // Only the Chief's pages call this; the backend must check the role too.
    post({ title, body, priority, audience }) {
      const announcement = {
        id: nextId(listRef.current),
        title: title.trim(),
        body: body.trim(),
        priority,
        audience,
        postedBy: me,
        postedAt: new Date().toISOString(),
        readBy: {},
      }
      listRef.current = [announcement, ...listRef.current]
      dispatch({ type: 'announcement/post', announcement })
      return announcement
    },
    markRead: (id) => dispatch({ type: 'announcement/read', id, dept: mine, by: me, at: new Date().toISOString() }),
  }), [mine, me])

  const value = useMemo(() => ({ ...state, mine, ...actions }), [state, mine, actions])
  return <AnnouncementsContext.Provider value={value}>{children}</AnnouncementsContext.Provider>
}
