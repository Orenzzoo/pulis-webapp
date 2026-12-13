import { useEffect, useMemo, useReducer, useRef } from 'react'
import { MessagesContext } from './context.js'
import MessageToast from './MessageToast.jsx'
import { useMessageAlerts } from './useMessageAlerts.js'
import { messagesReducer } from './reducer.js'
import { MESSAGE_THREADS } from './mockMessages.js'
import { displayName } from '../utils/account.js'
import { threadKey, unreadIn } from '../utils/messages.js'
import { useSession } from '../session/useSession.js'
import '../styles/records.css'

// Highest MSG number so far, so new IDs keep counting up (MSG-0021 -> MSG-0022).
function nextId(threads) {
  const nums = Object.values(threads).flatMap((t) => t.messages.map((m) => Number(m.id.split('-')[1]) || 0))
  return `MSG-${String(Math.max(0, ...nums) + 1).padStart(4, '0')}`
}

// Lives above every role's pages, like RecordsProvider, so a message sent as one department
// shows up for the other after switching accounts in the same tab (until reload).
export default function MockMessagesProvider({ children }) {
  const [state, dispatch] = useReducer(messagesReducer, { threads: MESSAGE_THREADS })
  const { account } = useSession()
  const mine = account?.department ?? ''
  const sender = account ? displayName(account) : ''
  const { alertsEnabled, notificationPermission, toggleAlerts, toast, openChat, dismissToast } = useMessageAlerts(account)

  const threadsRef = useRef(state.threads)
  useEffect(() => {
    threadsRef.current = state.threads
  }, [state.threads])

  const actions = useMemo(() => ({
    // attachments: [{ kind: 'document', documentId }] or [{ kind: 'file', file: File }]
    send(toDept, body, attachments = []) {
      const key = threadKey(mine, toDept)
      const message = {
        id: nextId(threadsRef.current),
        from: mine,
        sender,
        at: new Date().toISOString(),
        body: body.trim(),
        // Mock upload: the file lives in memory as an object URL until reload.
        attachments: attachments.map((a) =>
          a.kind === 'file'
            ? { kind: 'file', name: a.file.name, size: a.file.size, type: a.file.type, url: URL.createObjectURL(a.file) }
            : a,
        ),
      }
      const existing = threadsRef.current[key]
      threadsRef.current = {
        ...threadsRef.current,
        [key]: {
          departments: existing?.departments ?? [mine, toDept],
          lastRead: existing?.lastRead ?? {},
          messages: [...(existing?.messages ?? []), message],
        },
      }
      dispatch({ type: 'message/send', key, departments: [mine, toDept], message })
    },
    markRead(otherDept) {
      const key = threadKey(mine, otherDept)
      // Skip the update when nothing is unread, so opening a thread doesn't re-render in a loop.
      if (unreadIn(threadsRef.current[key], mine) > 0) {
        dispatch({ type: 'thread/read', key, dept: mine, at: new Date().toISOString() })
      }
    },
    setTyping() {},
  }), [mine, sender])

  const value = useMemo(
    () => ({ ...state, mine, ...actions, typingByDept: {}, alertsEnabled, notificationPermission, toggleAlerts }),
    [state, mine, actions, alertsEnabled, notificationPermission, toggleAlerts],
  )
  return (
    <MessagesContext.Provider value={value}>
      {children}
      <MessageToast toast={toast} onOpen={openChat} onDismiss={dismissToast} />
    </MessagesContext.Provider>
  )
}
