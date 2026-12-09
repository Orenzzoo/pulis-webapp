// Pure state updates for announcements. When the API exists, the provider calls it first and
// dispatches the server's response through these actions.

export function announcementsReducer(state, action) {
  switch (action.type) {
    case 'announcement/post':
      return { ...state, announcements: [action.announcement, ...state.announcements] }

    // A department marks it read once; the first reader's time is kept.
    case 'announcement/read': {
      const target = state.announcements.find((a) => a.id === action.id)
      if (!target || target.readBy[action.dept]) return state
      return {
        ...state,
        announcements: state.announcements.map((a) =>
          a.id === action.id
            ? { ...a, readBy: { ...a.readBy, [action.dept]: { at: action.at, by: action.by } } }
            : a,
        ),
      }
    }

    default:
      return state
  }
}
