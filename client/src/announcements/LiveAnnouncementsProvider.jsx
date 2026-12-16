import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { AnnouncementsContext } from './context.js'
import {
  loadAnnouncements,
  markAnnouncementRead,
  postAnnouncement,
  watchAnnouncements,
} from './liveAnnouncementsApi.js'
import { useSession } from '../session/useSession.js'
import '../styles/records.css'

const EMPTY = { userId: null, announcements: [] }

// Station announcements from Supabase, with live updates for banners and Chief read receipts.
// post() throws on server failure so the compose form keeps its text and shows why.
export default function LiveAnnouncementsProvider({ children }) {
  const { account } = useSession()
  const userId = account?.id ?? null
  const mine = account?.department ?? ''
  const [data, setData] = useState(EMPTY)
  const [notice, setNotice] = useState({ userId: null, text: '' })
  const latest = useRef(EMPTY)
  const reading = useRef(new Set())

  const refresh = useCallback(async () => {
    if (!userId) return []
    const announcements = await loadAnnouncements()
    const next = { userId, announcements }
    latest.current = next
    setData(next)
    return announcements
  }, [userId])

  useEffect(() => {
    if (!userId) {
      latest.current = EMPTY
      return
    }
    let alive = true
    const run = () => {
      loadAnnouncements()
        .then((announcements) => {
          if (!alive) return
          const next = { userId, announcements }
          latest.current = next
          setData(next)
        })
        .catch((err) => {
          if (alive) setNotice({ userId, text: err?.message || "Couldn't load announcements." })
        })
    }
    run()
    const stop = watchAnnouncements(run)
    return () => {
      alive = false
      stop()
    }
  }, [userId])

  const actions = useMemo(() => ({
    async post({ title, body, priority, audience }) {
      const dbId = await postAnnouncement({
        title: title.trim(),
        body: body.trim(),
        priority,
        audience,
      })
      const list = await refresh()
      return list.find((a) => a.dbId === dbId) ?? { id: dbId, dbId }
    },
    async markRead(id) {
      const target = latest.current.announcements.find((a) => a.id === id)
      if (!target || target.readBy[mine] || reading.current.has(target.dbId)) return
      reading.current.add(target.dbId)
      try {
        await markAnnouncementRead(target.dbId)
        await refresh()
      } catch (err) {
        setNotice({ userId, text: err?.message || "Couldn't mark announcement as read." })
      } finally {
        reading.current.delete(target.dbId)
      }
    },
  }), [mine, refresh, userId])

  const announcements = data.userId === userId ? data.announcements : EMPTY.announcements
  const visibleNotice = userId && notice.userId === userId ? notice.text : ''
  const value = useMemo(() => ({ announcements, mine, ...actions }), [announcements, mine, actions])

  return (
    <AnnouncementsContext.Provider value={value}>
      {children}
      {visibleNotice && (
        <div className="records-notice" role="alert">
          <span>{visibleNotice}</span>
          <button type="button" onClick={() => setNotice({ userId: null, text: '' })} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </AnnouncementsContext.Provider>
  )
}
