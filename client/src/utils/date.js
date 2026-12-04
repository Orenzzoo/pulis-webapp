const DAY = 24 * 60 * 60 * 1000

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function dayDiff(iso) {
  return Math.round((startOfDay(iso) - startOfDay(new Date())) / DAY)
}

function time(d) {
  return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
}

function shortDate(d) {
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
}

// "Today, 3:00 PM" / "Tomorrow" / "Yesterday" / "Nov 25"
export function fmtDue(iso) {
  const d = new Date(iso)
  const diff = dayDiff(iso)
  if (diff === 0) return `Today, ${time(d)}`
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return shortDate(d)
}

// "Nov 23, 9:00 AM" for history entries
export function fmtWhen(iso) {
  const d = new Date(iso)
  return `${shortDate(d)}, ${time(d)}`
}

// "10 min ago" / "3 hrs ago" / "Yesterday" / "Nov 20"
export function fmtAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso)) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  if (dayDiff(iso) === 0) return `${Math.round(mins / 60)} hr${mins < 90 ? '' : 's'} ago`
  if (dayDiff(iso) === -1) return 'Yesterday'
  return shortDate(new Date(iso))
}

export function isOverdue(request) {
  const open = request.status === 'pending' || request.status === 'in_progress'
  return open && new Date(request.due) < new Date()
}

// For <input type="date"> values ("2026-11-23") -> ISO at 5 PM local time
export function dateInputToIso(value) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d, 17).toISOString()
}

export function todayInput() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// "3:05 PM" for message times
export function fmtTime(iso) {
  return time(new Date(iso))
}

// "Today" / "Yesterday" / "Mon, Dec 1" for the day separators in a conversation
export function fmtDay(iso) {
  const diff = dayDiff(iso)
  if (diff === 0) return 'Today'
  if (diff === -1) return 'Yesterday'
  return new Date(iso).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' })
}
