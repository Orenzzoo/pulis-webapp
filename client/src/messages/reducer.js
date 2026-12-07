// Pure state updates for messages. `threads` maps threadKey(a, b) to
// { departments: [a, b], messages: [...], lastRead: { [department]: iso } }.
// When the API exists, the provider calls it first and dispatches the server's response.

export function messagesReducer(state, action) {
  switch (action.type) {
    case 'message/send': {
      const thread = state.threads[action.key] ?? { departments: action.departments, messages: [], lastRead: {} }
      const { message } = action
      return {
        ...state,
        threads: {
          ...state.threads,
          // Sending counts as reading: the sender's side is caught up.
          [action.key]: {
            ...thread,
            messages: [...thread.messages, message],
            lastRead: { ...thread.lastRead, [message.from]: message.at },
          },
        },
      }
    }

    case 'thread/read': {
      const thread = state.threads[action.key]
      if (!thread) return state
      return {
        ...state,
        threads: { ...state.threads, [action.key]: { ...thread, lastRead: { ...thread.lastRead, [action.dept]: action.at } } },
      }
    }

    default:
      return state
  }
}
