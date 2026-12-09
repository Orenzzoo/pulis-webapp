import { useMemo, useReducer } from 'react'
import { MessagesContext } from './context.js'
import { messagesReducer } from './reducer.js'
import { MESSAGE_THREADS } from './mockMessages.js'
import { displayName } from '../utils/account.js'
import { threadKey, unreadIn } from '../utils/messages.js'
import { useSession } from '../session/useSession.js'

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

  const actions = useMemo(() => ({
    // attachments: [{ kind: 'document', documentId }] or [{ kind: 'file', file: File }]
    send(toDept, body, attachments = []) {
      const message = {
        id: nextId(state.threads),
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
      dispatch({ type: 'message/send', key: threadKey(mine, toDept), departments: [mine, toDept], message })
    },
    markRead(otherDept) {
      const key = threadKey(mine, otherDept)
      // Skip the update when nothing is unread, so opening a thread doesn't re-render in a loop.
      if (unreadIn(state.threads[key], mine) > 0) {
        dispatch({ type: 'thread/read', key, dept: mine, at: new Date().toISOString() })
      }
    },
  }), [state.threads, mine, sender])

  const value = useMemo(() => ({ ...state, mine, ...actions }), [state, mine, actions])
  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>
}
