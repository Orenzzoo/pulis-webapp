// Department-to-department messages. Each pair of departments has one conversation; anyone in
// either department reads and writes it, and every message keeps who sent it.

// Same key whichever side asks: "Admin Dept|Operations Dept".
export function threadKey(a, b) {
  return [a, b].sort().join('|')
}

export function otherDept(thread, mine) {
  return thread.departments.find((d) => d !== mine) ?? mine
}

// Messages from the other department that arrived after this department last opened the thread.
export function unreadIn(thread, mine) {
  if (!thread) return 0
  const seen = thread.lastRead?.[mine] ? new Date(thread.lastRead[mine]) : null
  return thread.messages.filter((m) => m.from !== mine && (!seen || new Date(m.at) > seen)).length
}

export function totalUnread(threads, mine) {
  return Object.values(threads)
    .filter((t) => t.departments.includes(mine))
    .reduce((sum, t) => sum + unreadIn(t, mine), 0)
}

// One row per other department, even with no messages yet, so any department can start a thread.
// Busiest first: latest message on top, then the quiet ones alphabetically.
export function conversationsFor(threads, departments, mine) {
  return departments
    .filter((d) => d !== mine)
    .map((dept) => {
      const thread = threads[threadKey(mine, dept)]
      const last = thread?.messages.at(-1) ?? null
      return { dept, last, unread: unreadIn(thread, mine) }
    })
    .sort((a, b) => {
      if (a.last && b.last) return new Date(b.last.at) - new Date(a.last.at)
      if (a.last || b.last) return a.last ? -1 : 1
      return a.dept.localeCompare(b.dept)
    })
}

// One-line summary for the conversation list.
export function preview(message, mine) {
  if (!message) return 'No messages yet'
  const who = message.from === mine ? 'You: ' : ''
  if (message.body) return who + message.body.split('\n')[0]
  const n = message.attachments.length
  // isImage is declared further down; function declarations are hoisted.
  if (message.attachments.every((a) => a.kind === 'file' && isImage(a))) return `${who}Sent ${n === 1 ? 'a photo' : `${n} photos`}`
  return `${who}Sent ${n} attachment${n === 1 ? '' : 's'}`
}

const GAP_MS = 10 * 60 * 1000

// Splits messages into days, and marks where to show the sender and time again: when the
// sender changes or after a 10-minute pause. Keeps a run of quick messages compact.
export function groupByDay(messages) {
  const days = []
  let prev = null
  for (const m of messages) {
    const day = new Date(m.at).toDateString()
    if (!days.length || days.at(-1).day !== day) {
      days.push({ day, at: m.at, items: [] })
      prev = null
    }
    const showMeta = !prev || prev.sender !== m.sender || new Date(m.at) - new Date(prev.at) > GAP_MS
    days.at(-1).items.push({ ...m, showMeta })
    prev = m
  }
  return days
}

// Documents a department may attach: Admin and the Chief's office can share every document;
// other departments can share their own uploads and anything Admin released to them.
// send_message() in supabase/migrations/007 enforces the same rule and logs each share.
export function attachableDocuments(documents, requests, mine) {
  if (mine === 'Admin Dept' || mine === 'Office of the Chief') return documents
  const releasedToUs = new Set(
    requests.filter((r) => r.department === mine && r.documentId).map((r) => r.documentId),
  )
  return documents.filter((d) => d.department === mine || releasedToUs.has(d.id))
}

export function matchesDept(dept, query) {
  return dept.toLowerCase().includes(query.trim().toLowerCase())
}

// Each department keeps one avatar colour everywhere (white text passes contrast on all).
const DEPT_COLORS = ['#1747a6', '#0f766e', '#b45309', '#7c3aed', '#be123c', '#0369a1', '#4d7c0f', '#a21caf', '#334155']

export function deptColor(dept) {
  let sum = 0
  for (const ch of dept) sum = (sum * 31 + ch.charCodeAt(0)) % 9973
  return DEPT_COLORS[sum % DEPT_COLORS.length]
}

// "Police Clearance Dept" -> "PC", "TOC Dept" -> "TO", "Office of the Chief" -> "OC"
export function deptInitials(dept) {
  const words = dept.replace(/ Dept$/, '').split(' ').filter((w) => /^[A-Z]/.test(w))
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase()
}

// A message we sent counts as seen once the other department opened the thread after it.
export function isSeen(message, thread, otherDept) {
  const seen = thread?.lastRead?.[otherDept]
  return Boolean(seen) && new Date(seen) >= new Date(message.at)
}

// Photos show inline in the chat; other files stay as download cards.
export function isImage(file) {
  return Boolean(file) && (/^image\//.test(file.type ?? '') || /\.(jpe?g|png|gif|webp)$/i.test(file.name ?? ''))
}

// Returns IDs of messages matching `query` (body, sender, file names, or shared doc title/ref).
export function searchMessages(messages, query, documents = []) {
  const needle = (query ?? '').trim().toLowerCase()
  if (!needle || !messages?.length) return []
  const byId = documents.length ? new Map(documents.map((d) => [d.id, d])) : null
  const hits = []
  for (const m of messages) {
    const inBody = (m.body ?? '').toLowerCase().includes(needle)
    const inSender = (m.sender ?? '').toLowerCase().includes(needle)
    const inAttach = (m.attachments ?? []).some((a) => {
      if (a.kind === 'file') return (a.name ?? '').toLowerCase().includes(needle)
      const doc = byId?.get(a.documentId)
      const label = [a.documentId, doc?.title, doc?.refNo].filter(Boolean).join(' ').toLowerCase()
      return label.includes(needle)
    })
    if (inBody || inSender || inAttach) hits.push(m.id)
  }
  return hits
}

export function formatTypingLabel(sender) {
  const name = (sender ?? '').trim()
  return name ? `${name} is typing…` : ''
}

// Splits text into plain and matched runs so React can highlight without innerHTML.
export function splitHighlight(text, query) {
  const needle = (query ?? '').trim()
  if (!needle || !text) return [{ text: text ?? '', match: false }]
  const lower = text.toLowerCase()
  const target = needle.toLowerCase()
  const parts = []
  let i = 0
  while (i < text.length) {
    const idx = lower.indexOf(target, i)
    if (idx === -1) {
      parts.push({ text: text.slice(i), match: false })
      break
    }
    if (idx > i) parts.push({ text: text.slice(i, idx), match: false })
    parts.push({ text: text.slice(idx, idx + needle.length), match: true })
    i = idx + needle.length
  }
  return parts
}
