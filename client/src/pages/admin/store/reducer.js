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

    default:
      return state
  }
}
