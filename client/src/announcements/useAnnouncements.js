import { useContext } from 'react'
import { AnnouncementsContext } from './context.js'
import { unreadFor } from '../utils/announcements.js'

export function useAnnouncements() {
  const store = useContext(AnnouncementsContext)
  if (!store) throw new Error('useAnnouncements must be used inside <AnnouncementsProvider>')
  return store
}

// Unread announcements for the signed-in department, shown on the Announcements tab.
export function useUnreadAnnouncements() {
  const { announcements, mine } = useAnnouncements()
  return unreadFor(announcements, mine).length
}
