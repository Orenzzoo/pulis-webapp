import { useMemo } from 'react'
import { useSession } from '../session/useSession.js'
import { useRecords } from '../records/useRecords.js'
import { useMessages } from '../messages/useMessages.js'
import { useAnnouncements } from '../announcements/useAnnouncements.js'
import { receivedBy } from '../utils/activity.js'
import {
  announcementItems,
  documentItems,
  messageItems,
  pageItems,
  requestItems,
} from '../utils/search.js'

const NONE = []

// For TopBar's default: roles with nothing extra to search.
export function useNoExtraSearch() {
  return NONE
}

// What every role can search: its pages, documents, requests, messages and announcements.
// Paths come from the role's own top bar links, so a result always opens a page this role has.
export function useSearchItems(nav) {
  const { account } = useSession()
  const { documents, requests, docTypes, chatParties } = useRecords()
  const { threads, mine } = useMessages()
  const { announcements } = useAnnouncements()

  return useMemo(() => {
    const path = (label) => nav.find((n) => n.label === label && n.to)?.to
    const docsPath = path('Documents')
    const messagesPath = path('Messages')
    const announcementsPath = path('Announcements')
    const isChief = account.role === 'Chief'
    const scope = {
      mine: account.department,
      seesAll: account.role === 'Admin' || isChief,
      docsPath,
      typeLabel: (id) => docTypes.find((t) => t.id === id)?.label ?? id,
      received: new Set(receivedBy(documents, requests, account.department).map((d) => d.id)),
    }

    return [
      ...pageItems(nav),
      ...(docsPath ? [...documentItems(documents, scope), ...requestItems(requests, scope)] : []),
      ...(messagesPath ? messageItems(threads, chatParties, mine, messagesPath) : []),
      ...(announcementsPath ? announcementItems(announcements, { mine: account.department, isChief, announcementsPath }) : []),
    ]
  }, [nav, account, documents, requests, docTypes, chatParties, threads, mine, announcements])
}
