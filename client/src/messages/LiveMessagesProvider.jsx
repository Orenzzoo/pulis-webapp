import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { MessagesContext } from './context.js'
import MessageToast from './MessageToast.jsx'
import { useMessageAlerts } from './useMessageAlerts.js'
import { loadThreads, markThreadRead, sendMessage, watchMessages } from './liveMessagesApi.js'
import { useRecords } from '../records/useRecords.js'
import { useSession } from '../session/useSession.js'
import { threadKey, unreadIn } from '../utils/messages.js'
import { findNewIncoming } from '../utils/notifications.js'
import '../styles/records.css'

const EMPTY = { userId: null, threads: {} }
const RELOAD_MS = 45 * 60 * 1000 // before the hour-long file links run out

// Conversations from Supabase, with the same actions as the mock store. New messages and
// "Seen" arrive live. send() throws so the composer can keep the text and say why.
export default function LiveMessagesProvider({ children }) {
  const { account } = useSession()
  const { documents } = useRecords()
  const userId = account?.id ?? null
  const departmentId = account?.departmentId ?? null
  const mine = account?.department ?? ''
  const [data, setData] = useState(EMPTY)
  const [notice, setNotice] = useState('')
  const latest = useRef(EMPTY)
  const docs = useRef(documents)
  const reading = useRef(new Set()) // conversations with a mark-read call in flight
  const seededFor = useRef(null) // suppresses alerts on initial load for a signed-in user
  const {
    alertsEnabled,
    notificationPermission,
    toggleAlerts,
    toast,
    openChat,
    dismissToast,
    notifyIncoming,
  } = useMessageAlerts(account)
  const notifyRef = useRef(notifyIncoming)

  useEffect(() => {
    docs.current = documents
  }, [documents])

  useEffect(() => {
    notifyRef.current = notifyIncoming
  }, [notifyIncoming])

  useEffect(() => {
    if (!userId) {
      seededFor.current = null
      latest.current = EMPTY
    }
  }, [userId])

  const refresh = useCallback(async () => {
    const prev = latest.current
    const next = { userId, threads: await loadThreads() }
    latest.current = next
    setData(next)
    if (seededFor.current === userId && prev.userId === userId) {
      const incoming = findNewIncoming(prev.threads, next.threads, mine)
      if (incoming.length) notifyRef.current(incoming)
    } else if (userId) {
      seededFor.current = userId
    }
  }, [userId, mine])

  useEffect(() => {
    if (!userId) return undefined
    let timer = null
    const load = () => refresh().catch((err) => setNotice(err.message))
    // A message with attachments and the sender's read mark arrive together; reload once.
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(load, 300)
    }
    load()
    const stop = watchMessages(soon)
    const reload = setInterval(load, RELOAD_MS)
    return () => {
      stop()
      clearTimeout(timer)
      clearInterval(reload)
    }
  }, [userId, refresh])

  const actions = useMemo(() => ({
    // attachments: [{ kind: 'document', documentId: 'DOC-0001' }] or [{ kind: 'file', file: File }]
    async send(toDept, body, attachments = []) {
      const dbId = (code) => docs.current.find((d) => d.id === code)?.dbId
      await sendMessage({
        departmentId,
        to: toDept,
        body: body.trim(),
        documentIds: attachments.filter((a) => a.kind === 'document').map((a) => dbId(a.documentId)).filter(Boolean),
        files: attachments.filter((a) => a.kind === 'file').map((a) => a.file),
      })
      await refresh()
    },
    markRead(otherDept) {
      const key = threadKey(mine, otherDept)
      // Only when something is unread, and once at a time, so an open thread doesn't loop.
      if (reading.current.has(key) || unreadIn(latest.current.threads[key], mine) === 0) return
      reading.current.add(key)
      markThreadRead(otherDept)
        .then(refresh)
        .catch((err) => setNotice(err.message))
        .finally(() => reading.current.delete(key))
    },
  }), [departmentId, mine, refresh])

  // After sign-out (or before the first load) show nothing from the previous account.
  const threads = data.userId === userId ? data.threads : EMPTY.threads
  const value = useMemo(
    () => ({ threads, mine, ...actions, alertsEnabled, notificationPermission, toggleAlerts }),
    [threads, mine, actions, alertsEnabled, notificationPermission, toggleAlerts],
  )

  return (
    <MessagesContext.Provider value={value}>
      {children}
      <MessageToast toast={toast} onOpen={openChat} onDismiss={dismissToast} />
      {notice && (
        <div className="records-notice" role="alert">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </MessagesContext.Provider>
  )
}
