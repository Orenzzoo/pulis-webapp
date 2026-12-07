// Pure state updates for Admin-only state. Documents and requests are in records/reducer.js.
export function adminReducer(state, action) {
  switch (action.type) {
    case 'shift/save': {
      const { shiftId, start, end, assign } = action
      return {
        ...state,
        shifts: state.shifts.map((s) => (s.id === shiftId ? { ...s, start, end } : s)),
        personnel: state.personnel.map((p) => (p.id in assign ? { ...p, shiftId: assign[p.id] } : p)),
      }
    }

    // One person's status and/or note for a date. Either may be left out to keep the old one.
    case 'attendance/mark': {
      const { date, personnelId, status, note, by, at } = action
      const day = state.attendance[date] ?? {}
      const prev = day[personnelId] ?? {}
      const entry = { status: status ?? prev.status, note: note ?? prev.note ?? '', markedBy: by, markedAt: at }
      return { ...state, attendance: { ...state.attendance, [date]: { ...day, [personnelId]: entry } } }
    }

    // Roll call shortcut: everyone without a status yet gets this one. Existing marks stay.
    case 'attendance/markAll': {
      const { date, personnelIds, status, by, at } = action
      const day = { ...(state.attendance[date] ?? {}) }
      for (const id of personnelIds) {
        if (day[id]?.status) continue
        day[id] = { note: '', ...day[id], status, markedBy: by, markedAt: at }
      }
      return { ...state, attendance: { ...state.attendance, [date]: day } }
    }

    default:
      return state
  }
}
