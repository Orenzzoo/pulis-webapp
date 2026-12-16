import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MessagesSquare } from 'lucide-react'
import ConversationList from './components/ConversationList.jsx'
import Conversation from './components/Conversation.jsx'
import { useMessages } from '../../messages/useMessages.js'
import { useRecords } from '../../records/useRecords.js'
import { attachableDocuments, conversationsFor, threadKey } from '../../utils/messages.js'
import { withConversation } from './utils/records.js'
// Status pills live in the admin stylesheets; the department layouts load them, Admin's doesn't.
import '../admin/Requests.css'
import '../admin/Documents.css'
import './Messages.css'

// Messages page for every department (Admin, Operations, PCR, and the rest once they get
// logins). One conversation per pair of departments, shared by everyone in each department.
export default function MessagesPage() {
  const { threads, mine, send, markRead, setTyping, typingByDept = {}, alertsEnabled, notificationPermission, toggleAlerts } = useMessages()
  const { chatParties, documents, requests, docTypes } = useRecords()
  const [params, setParams] = useSearchParams()

  const conversations = conversationsFor(threads, chatParties, mine)
  const wanted = params.get('with')
  const selected = conversations.some((c) => c.dept === wanted) ? wanted : null
  const thread = selected ? threads[threadKey(mine, selected)] : null

  // Opening a conversation marks what the other department sent as read, but only while
  // this tab is visible and focused so background tabs don't send "Seen" prematurely.
  useEffect(() => {
    if (!selected) return undefined
    const markIfVisible = () => {
      if (!document.hidden && document.hasFocus()) markRead(selected)
    }
    markIfVisible()
    document.addEventListener('visibilitychange', markIfVisible)
    window.addEventListener('focus', markIfVisible)
    return () => {
      document.removeEventListener('visibilitychange', markIfVisible)
      window.removeEventListener('focus', markIfVisible)
    }
  }, [selected, thread, markRead])

  // Only `with` changes, so `from=workspace` (the way back to the workspace) and any other
  // parameters survive picking, switching and leaving a conversation.
  const openConversation = (dept) => setParams((current) => withConversation(current, dept))
  const closeConversation = () => setParams((current) => withConversation(current, null))

  const typeLabel = (id) => docTypes.find((t) => t.id === id)?.label ?? id

  return (
    // A chat app fills the screen: no page title, the list says "Chats" and each thread names
    // who can see it.
    <main className={`messages ${selected ? 'has-thread' : ''}`}>
      <h1 className="sr-only">Messages</h1>
      <div className="messages__panes">
        <ConversationList
          items={conversations}
          selected={selected}
          mine={mine}
          typingByDept={typingByDept}
          onPick={openConversation}
          alertsEnabled={alertsEnabled}
          notificationPermission={notificationPermission}
          onToggleAlerts={toggleAlerts}
        />

        {selected ? (
          <Conversation
            key={selected}
            dept={selected}
            mine={mine}
            thread={thread}
            documents={documents}
            attachable={attachableDocuments(documents, requests, mine)}
            typeLabel={typeLabel}
            typingSender={typingByDept[selected] ?? ''}
            onTyping={(isTyping) => setTyping?.(selected, isTyping)}
            onSend={(body, attachments) => send(selected, body, attachments)}
            onBack={closeConversation}
          />
        ) : (
          <div className="messages__placeholder">
            <span className="messages__placeholder-icon"><MessagesSquare size={30} /></span>
            <strong>Select a chat</strong>
            <p>Pick a department on the left to read or start a conversation.</p>
          </div>
        )}
      </div>
    </main>
  )
}
