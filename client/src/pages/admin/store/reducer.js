// Pure state updates for Admin-only state. Documents and requests are in records/reducer.js.

function appendHistory(account, action, by, at) {
  return { ...account, history: [...account.history, { action, by, at }] }
}

function fullName(firstName, lastName) {
  return `${firstName} ${lastName}`.trim()
}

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

    case 'account/create': {
      const { account } = action
      const newPerson = {
        id: account.personnelId,
        rank: account.rank || 'Pat',
        name: fullName(account.firstName, account.lastName),
        unit: account.department,
        status: 'on-duty',
        shiftId: state.shifts[0]?.id ?? 'alpha',
      }
      return {
        ...state,
        accounts: [account, ...state.accounts],
        personnel: [...state.personnel, newPerson],
      }
    }

    case 'account/update': {
      const { id, fields, by, at } = action
      const target = state.accounts.find((a) => a.id === id)
      if (!target) return state
      const updated = appendHistory({ ...target, ...fields }, 'Account info updated', by, at)
      return {
        ...state,
        accounts: state.accounts.map((a) => (a.id === id ? updated : a)),
        personnel: state.personnel.map((p) =>
          p.id === updated.personnelId
            ? { ...p, rank: updated.rank || p.rank, name: fullName(updated.firstName, updated.lastName), unit: updated.department }
            : p,
        ),
      }
    }

    case 'account/reset-password': {
      const { id, by, at } = action
      return {
        ...state,
        accounts: state.accounts.map((a) =>
          a.id === id && a.status === 'active'
            ? appendHistory({ ...a, mustReset: true }, 'Temporary password issued', by, at)
            : a,
        ),
      }
    }

    case 'account/toggle-status': {
      const { id, by, at } = action
      const target = state.accounts.find((a) => a.id === id)
      if (!target || target.isSelf) return state
      const enabling = target.status !== 'active'
      const nextStatus = enabling ? 'active' : 'inactive'
      const note = enabling ? 'Account turned back on' : 'Account disabled'
      const updated = appendHistory({ ...target, status: nextStatus }, note, by, at)

      // Keep Home's active personnel list aligned with active accounts.
      let personnel = state.personnel
      if (!enabling) {
        personnel = personnel.filter((p) => p.id !== target.personnelId)
      } else if (!personnel.some((p) => p.id === target.personnelId)) {
        personnel = [
          ...personnel,
          {
            id: target.personnelId,
            rank: target.rank || 'Pat',
            name: fullName(target.firstName, target.lastName),
            unit: target.department,
            status: 'on-duty',
            shiftId: state.shifts[0]?.id ?? 'alpha',
          },
        ]
      }

      return {
        ...state,
        accounts: state.accounts.map((a) => (a.id === id ? updated : a)),
        personnel,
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
