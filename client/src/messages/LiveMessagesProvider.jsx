import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { MessagesContext } from './context.js'
import MessageToast from './MessageToast.jsx'
import { useMessageAlerts } from './useMessageAlerts.js'
import { loadThreads, markThreadRead, sendMessage, watchMessages } from './liveMessagesApi.js'
import { useRecords } from '../records/useRecords.js'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'
import { threadKey, unreadIn } from '../utils/messages.js'
import { findNewIncoming } from '../utils/notifications.js'
import '../styles/records.css'

const EMPTY = { userId: null, threads: {} }
const EMPTY_TYPING = {}
const RELOAD_MS = 45 * 60 * 1000 // before the hour-long file links run out
const TYPING_THROTTLE_MS = 2000
const TYPING_EXPIRE_MS = 4500

// Conversations from Supabase, with the same actions as the mock store. New messages and
// "Seen" arrive live. send() throws so the composer can keep the text and say why.
export default function LiveMessagesProvider({ children }) {
  const { account } = useSession()
  const { documents } = useRecords()
  const userId = account?.id ?? null
  const departmentId = account?.departmentId ?? null
  const mine = account?.department ?? ''
  const sender = account ? displayName(account) : ''
  const [data, setData] = useState(EMPTY)
  const [typing, setTyping] = useState({ userId: null, byDept: EMPTY_TYPING })
  const [notice, setNotice] = useState({ userId: null, text: '' })
  const latest = useRef(EMPTY)
  const activeUserRef = useRef(userId)
  const showNotice = useCallback((text) => setNotice({ userId, text }), [userId])
  const docs = useRef(documents)
  const reading = useRef(new Set()) // conversations with a mark-read call in flight
  const seededFor = useRef(null) // suppresses alerts on initial load for a signed-in user
  const watcherRef = useRef(null)
  const typingSentAt = useRef(new Map()) // toDept -> last broadcast timestamp
  const typingTimers = useRef(new Map()) // fromDept -> auto-clear timeout ID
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

  const clearTypingDept = useCallback((dept) => {
    clearTimeout(typingTimers.current.get(dept))
    typingTimers.current.delete(dept)
    setTyping((prev) => {
      if (!(dept in prev.byDept)) return prev
      const rest = { ...prev.byDept }
      delete rest[dept]
      return { ...prev, byDept: rest }
    })
  }, [])

  useEffect(() => {
    activeUserRef.current = userId
    if (!userId) {
      seededFor.current = null
      latest.current = EMPTY
      typingSentAt.current.clear()
      for (const id of typingTimers.current.values()) clearTimeout(id)
      typingTimers.current.clear()
    }
  }, [userId])

  const refresh = useCallback(async () => {
    if (!userId) return
    const prev = latest.current
    const threads = await loadThreads()
    if (activeUserRef.current !== userId) return
    const next = { userId, threads }
    latest.current = next
    setData(next)
    if (seededFor.current === userId && prev.userId === userId) {
      const incoming = findNewIncoming(prev.threads, next.threads, mine)
      if (incoming.length) {
        for (const m of incoming) clearTypingDept(m.from)
        notifyRef.current(incoming)
      }
    } else if (userId) {
      seededFor.current = userId
    }
  }, [userId, mine, clearTypingDept])

  useEffect(() => {
    if (!userId) return undefined
    let alive = true
    let timer = null
    const timers = typingTimers.current
    const sentAt = typingSentAt.current
    const load = () => {
      if (!alive) return
      refresh().catch((err) => {
        if (alive) showNotice(err?.message || "Couldn't load messages.")
      })
    }
    // A message with attachments and the sender's read mark arrive together; reload once.
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(load, 300)
    }
    const onTyping = (payload) => {
      if (!alive || !payload || payload.to !== mine || !payload.from || payload.from === mine) return
      if (!payload.typing) {
        clearTypingDept(payload.from)
        return
      }
      const label = (payload.sender || payload.from).trim()
      setTyping((prev) => ({
        userId,
        byDept: { ...(prev.userId === userId ? prev.byDept : {}), [payload.from]: label },
      }))
      clearTimeout(timers.get(payload.from))
      timers.set(payload.from, setTimeout(() => clearTypingDept(payload.from), TYPING_EXPIRE_MS))
    }
    load()
    const watcher = watchMessages(soon, onTyping)
    watcherRef.current = watcher
    const reload = setInterval(load, RELOAD_MS)
    return () => {
      alive = false
      watcher.stop()
      watcherRef.current = null
      sentAt.clear()
      for (const id of timers.values()) clearTimeout(id)
      timers.clear()
      clearTimeout(timer)
      clearInterval(reload)
    }
  }, [userId, mine, refresh, clearTypingDept, showNotice])

  const setTypingStatus = useCallback((toDept, isTyping) => {
    const watcher = watcherRef.current
    if (!watcher || !mine || !toDept || toDept === mine) return
    const now = Date.now()
    if (!isTyping) {
      if (!typingSentAt.current.has(toDept)) return
      typingSentAt.current.delete(toDept)
      watcher.sendTyping({ to: toDept, from: mine, sender, typing: false })
      return
    }
    const last = typingSentAt.current.get(toDept) ?? 0
    if (now - last < TYPING_THROTTLE_MS) return
    typingSentAt.current.set(toDept, now)
    watcher.sendTyping({ to: toDept, from: mine, sender, typing: true })
  }, [mine, sender])

  const actions = useMemo(() => ({
    // attachments: [{ kind: 'document', documentId: 'DOC-0001' }] or [{ kind: 'file', file: File }]
    async send(toDept, body, attachments = []) {
      setTypingStatus(toDept, false)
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
        .catch((err) => {
          if (activeUserRef.current === userId) showNotice(err?.message || "Couldn't mark messages as read.")
        })
        .finally(() => reading.current.delete(key))
    },
    setTyping: setTypingStatus,
  }), [departmentId, mine, refresh, setTypingStatus, showNotice, userId])

  // After sign-out (or before the first load) show nothing from the previous account.
  const threads = data.userId === userId ? data.threads : EMPTY.threads
  const typingByDept = typing.userId === userId ? typing.byDept : EMPTY_TYPING
  const visibleNotice = userId && notice.userId === userId ? notice.text : ''
  const value = useMemo(
    () => ({ threads, mine, ...actions, typingByDept, alertsEnabled, notificationPermission, toggleAlerts }),
    [threads, mine, actions, typingByDept, alertsEnabled, notificationPermission, toggleAlerts],
  )

  return (
    <MessagesContext.Provider value={value}>
      {children}
      <MessageToast toast={toast} onOpen={openChat} onDismiss={dismissToast} />
      {visibleNotice && (
        <div className="records-notice" role="alert">
          <span>{visibleNotice}</span>
          <button type="button" onClick={() => setNotice({ userId: null, text: '' })} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </MessagesContext.Provider>
  )
}
