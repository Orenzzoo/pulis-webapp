import { useEffect, useMemo } from 'react'
import { useRecords } from './useRecords.js'
import { useSeen } from './seen.js'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'
import { lastEntry, newItems } from '../utils/activity.js'

// What's new in Documents for the signed-in account: `fresh` (newest first), `newFor(item)`
// (its entry in `fresh`, or undefined) for the tables, and `markSeen(ids)`.
export function useActivity() {
  const { account } = useSession()
  const { documents, requests } = useRecords()
  const { seen, markSeen } = useSeen(account?.id)
  const me = account ? displayName(account) : ''
  const mine = account?.department ?? ''

  return useMemo(() => {
    const fresh = newItems(documents, requests, mine, seen, me)
    const byId = new Map(fresh.map((f) => [f.id, f]))
    return { fresh, newFor: (item) => byId.get(item.id), markSeen }
  }, [documents, requests, mine, seen, me, markSeen])
}

// Marks a record seen while its panel is open, again whenever something new happens to it.
export function useSeenWhileOpen(item) {
  const { account } = useSession()
  const { markSeen } = useSeen(account?.id)
  const id = item?.id ?? null
  const at = item ? lastEntry(item)?.at : null
  useEffect(() => {
    if (id) markSeen([id])
  }, [id, at, markSeen])
}
