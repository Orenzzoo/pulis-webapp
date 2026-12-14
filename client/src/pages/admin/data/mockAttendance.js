// Placeholder roll calls until the backend is ready: today and the six days before it.
// Fixed rules instead of random numbers, so the data looks the same after every reload.
import { ABSENT_INDEXES, AWOL_INDEXES, SHIFTS } from './mockAdmin.js'
import { addDays } from '../utils/attendance.js'

const MARKERS = ['PSSg Reyes', 'PMSg Aquino'] // made-up duty officers

// Roll call is taken a few minutes after the batch starts, station time (UTC+8).
function markedAt(date, shiftId) {
  const start = SHIFTS.find((s) => s.id === shiftId)?.start ?? 8
  return new Date(`${date}T${String(start).padStart(2, '0')}:07:00+08:00`).toISOString()
}

function entry(date, person, status, note, k) {
  return { status, note, markedBy: MARKERS[k % 2], markedAt: markedAt(date, person.shiftId) }
}

// `shiftOn(date, person)` is the person's shift that day from the duty schedule, or null on a
// day off; only people on a shift get a roll call entry.
export function seedAttendance(personnel, today, shiftOn = (_date, p) => p.shiftId) {
  const attendance = {}

  // Today: 4 absent and 2 AWOL as on the mockup. The night batch (Charlie) hasn't had its roll
  // call yet, apart from the two already reported, so "Mark all on duty" has something to do.
  attendance[today] = {}
  personnel.forEach((p, i) => {
    const shift = shiftOn(today, p)
    if (!shift) return
    let status = 'on-duty'
    let note = ''
    if (ABSENT_INDEXES.includes(i)) [status, note] = ['absent', 'Called in sick']
    else if (AWOL_INDEXES.includes(i)) [status, note] = ['awol', 'No call, no show']
    else if (shift === 'charlie') return
    attendance[today][p.id] = entry(today, p, status, note, 0)
  })

  for (let k = 1; k <= 6; k++) {
    const date = addDays(today, -k)
    attendance[date] = {}
    personnel.forEach((p, i) => {
      if (!shiftOn(date, p)) return
      let status = 'on-duty'
      let note = ''
      if ((i + k * 5) % 23 === 0) [status, note] = ['absent', 'Sick']
      else if ((i + k * 3) % 29 === 0) [status, note] = ['on-leave', 'Vacation leave, form filed']
      else if ((i + k * 7) % 31 === 0) status = 'off-duty'
      attendance[date][p.id] = entry(date, p, status, note, k)
    })
  }
  return attendance
}
