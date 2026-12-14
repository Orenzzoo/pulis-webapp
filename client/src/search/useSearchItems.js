import { useMemo } from 'react'
import { useSession } from '../session/useSession.js'
import { useRecords } from '../records/useRecords.js'
import { useMessages } from '../messages/useMessages.js'
import { useAnnouncements } from '../announcements/useAnnouncements.js'
import { buildSearchItems } from '../utils/search.js'

const NONE = []

// For TopBar's default: roles with nothing extra to search.
export function useNoExtraSearch() {
  return NONE
}

// What every role can search: its pages, documents, requests, messages and announcements.
// Paths come from the role's own top bar links, so a result always opens a page this role has.
// Skips building the search haystacks while the search box is idle.
export function useSearchItems(nav, enabled = true) {
  const { account } = useSession()
  const { documents, requests, docTypes, chatParties } = useRecords()
  const { threads, mine } = useMessages()
  const { announcements } = useAnnouncements()

  return useMemo(
    () => (enabled
      ? buildSearchItems({ nav, account, documents, requests, docTypes, chatParties, threads, mine, announcements })
      : NONE),
    [enabled, nav, account, documents, requests, docTypes, chatParties, threads, mine, announcements],
  )
}
