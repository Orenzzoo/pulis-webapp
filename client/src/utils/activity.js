// What's new in Documents, and where each document came from. Pure functions over the records
// every page already has, so the top bar, the "New" strip and the tables agree.

import { isIssued, recipientOf } from './issuances.js'

const CHIEF = 'Office of the Chief'

export function lastEntry(item) {
  return item.history?.at(-1) ?? null
}

// New = someone else did the last thing to it (`last`, a history entry), after this account
// last opened it.
export function isNew(id, last, seen, me) {
  if (!seen || !last || last.by === me) return false
  return new Date(last.at) > new Date(seen.items[id] ?? seen.since)
}

// The last action, worded for the person reading it.
export function activityLabel(entry) {
  const action = entry?.action ?? ''
  if (/^(Sent request|Logged( walk-in)? request)$/.test(action)) return 'New request'
  if (action === 'Uploaded') return 'New upload'
  if (action.startsWith('Uploaded and released')) return 'Released to you'
  if (/^Shared with .* in Messages$/.test(action)) return 'Shared with you'
  if (action.startsWith('Issued to')) return 'Issued to you'
  if (action.startsWith('Sent along a path')) return 'Sent on a path'
  if (action.startsWith('Returned')) return 'Returned'
  if (action.startsWith('Declined')) return 'Declined'
  return action.split(':')[0]
}

// Where a document came from, from `mine`'s side: { dept, how }.
export function docOrigin(doc, mine, requests = []) {
  if (doc.department === mine) return { dept: mine, how: `${isIssued(doc) ? 'Issued' : 'Uploaded'} by ${doc.uploadedBy || 'us'}` }
  if (recipientOf(doc, mine)) return { dept: doc.department, how: `Issued by ${doc.uploadedBy}` }
  const req = requests.find((r) => r.documentId === doc.id && r.department === mine)
  if (req) return { dept: doc.department, how: `Released for ${req.id}` }
  if (doc.route?.stops.some((s) => s.dept === mine)) return { dept: doc.department, how: 'Sent on a path to us' }
  const share = [...(doc.history ?? [])].reverse().find((h) => h.action === `Shared with ${mine} in Messages`)
  if (share) return { dept: doc.department, how: `Shared in Messages by ${share.by}` }
  return { dept: doc.department, how: `Uploaded by ${doc.uploadedBy}` }
}

// Documents other departments sent this one: released to its requests, shared in Messages,
// on a path through it, or issued to it by the Chief.
export function receivedBy(documents, requests, mine) {
  const released = new Set(requests.filter((r) => r.department === mine && r.documentId).map((r) => r.documentId))
  return documents.filter(
    (d) =>
      d.department !== mine &&
      (released.has(d.id) ||
        d.route?.stops.some((s) => s.dept === mine) ||
        recipientOf(d, mine) ||
        d.history?.some((h) => h.action === `Shared with ${mine} in Messages`)),
  )
}

// A document released to one of our requests arrived when the request was released, which is
// in the request's history, not the document's.
function arrival(doc, mine, requests) {
  const own = lastEntry(doc)
  const req = requests.find((r) => r.documentId === doc.id && r.department === mine)
  const release = req?.history?.findLast((h) => h.action === `Released with ${doc.id}`)
  if (!release || (own && new Date(own.at) > new Date(release.at))) return own
  return { ...release, action: 'Released to you' }
}

// Everything this account follows in Documents, with the tab each one opens in and the last
// thing that happened to it: { id, kind: 'document' | 'request', item, view, last }. Admin follows every document and its own
// requests; the Chief follows documents on its path; a department its uploads, what it
// received, and the requests it sent or was asked for.
export function followed(documents, requests, mine) {
  return following(documents, requests, mine).map((f) => ({
    ...f,
    last: f.view === 'received' ? arrival(f.item, mine, requests) : lastEntry(f.item),
  }))
}

function following(documents, requests, mine) {
  if (mine === CHIEF) {
    // What's waiting for the Chief's signature, and the memos and orders it issued (to see
    // acknowledgements come in).
    return documents.flatMap((d) => {
      if (d.department === CHIEF && isIssued(d)) return [{ id: d.id, kind: 'document', item: d, view: 'issued' }]
      if (d.route?.stops.some((s) => s.dept === CHIEF)) return [{ id: d.id, kind: 'document', item: d, view: 'approvals' }]
      return []
    })
  }
  const reqs = requests
    .filter((r) => r.department === mine || r.to === mine)
    .map((r) => ({ id: r.id, kind: 'request', item: r, view: r.to === mine && mine !== 'Admin Dept' ? 'asked' : 'requests' }))
  if (mine === 'Admin Dept') {
    return [...documents.map((d) => ({ id: d.id, kind: 'document', item: d, view: '' })), ...reqs]
  }
  const own = documents.filter((d) => d.department === mine).map((d) => ({ id: d.id, kind: 'document', item: d, view: '' }))
  const got = receivedBy(documents, requests, mine).map((d) => ({ id: d.id, kind: 'document', item: d, view: 'received' }))
  return [...own, ...got, ...reqs]
}

// The followed items that are new, newest first.
export function newItems(documents, requests, mine, seen, me) {
  return followed(documents, requests, mine)
    .filter((f) => isNew(f.id, f.last, seen, me))
    .sort((a, b) => new Date(b.last.at) - new Date(a.last.at))
}

// The other department in a followed item, for its badge: who asked or was asked, who sent
// the document, or (for your own upload) who last acted on it.
export function partyOf(f, mine) {
  const { item } = f
  if (f.kind === 'request') return item.to === mine ? item.department : item.to
  if (item.department !== mine) return item.department
  if (isIssued(item)) {
    const ack = item.recipients.filter((r) => r.acknowledgedAt).sort((a, b) => new Date(b.acknowledgedAt) - new Date(a.acknowledgedAt))[0]
    return ack?.dept ?? item.recipients[0].dept
  }
  const acted = (item.route?.stops ?? []).filter((s) => s.at).sort((a, b) => new Date(b.at) - new Date(a.at))[0]
  return acted?.dept ?? 'Admin Dept'
}
