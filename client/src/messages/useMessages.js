import { useContext } from 'react'
import { MessagesContext } from './context.js'
import { totalUnread } from '../utils/messages.js'

export function useMessages() {
  const messages = useContext(MessagesContext)
  if (!messages) throw new Error('useMessages must be used inside <MessagesProvider>')
  return messages
}

// Unread count for the signed-in department, shown on the Messages tab.
export function useUnreadMessages() {
  const { threads, mine } = useMessages()
  return totalUnread(threads, mine)
}
