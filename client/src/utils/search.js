// Top bar search. Every searchable thing becomes an item:
// { key, group, title, meta, where: ['Documents', 'For our approval'], to, text }
// `where` tells the user which page and tab it lives on; `to` is the link that opens it there;
// `text` is everything the query is matched against.

import { forDept } from './announcements.js'
import { conversationsFor, threadKey } from './messages.js'
import { receivedBy } from './activity.js'

// Result groups, in the order they're shown.
export const SEARCH_GROUPS = [
  { id: 'pages', label: 'Pages' },
  { id: 'personnel', label: 'Personnel' },
  { id: 'documents', label: 'Documents' },
  { id: 'requests', label: 'Requests' },
  { id: 'forms', label: 'Forms' },
  { id: 'reports', label: 'Reports' },
  { id: 'messages', label: 'Messages' },
  { id: 'announcements', label: 'Announcements' },
]

const PER_GROUP = 5

const norm = (s) => String(s ?? '').toLowerCase()
const haystack = (...parts) => parts.flat().filter(Boolean).join(' ').toLowerCase()
const withQuery = (path, params) => `${path}?${new URLSearchParams(params)}`

// Every word typed must appear somewhere; title matches rank first. The group with the best match
// comes first (typing a department's name puts its conversation above people in that unit), ties
// keep SEARCH_GROUPS order. At most PER_GROUP per group.
export function searchItems(items, query) {
  const q = norm(query).trim()
  if (!q) return []
  const words = q.split(/\s+/)
  const order = Object.fromEntries(SEARCH_GROUPS.map((g, i) => [g.id, i]))

  const scored = []
  const best = {}
  for (const item of items) {
    if (!words.every((w) => item.text.includes(w))) continue
    const title = norm(item.title)
    const score =
      title === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : words.every((w) => title.includes(w)) ? 3 : 4
    scored.push({ item, score })
    best[item.group] = Math.min(best[item.group] ?? 9, score)
  }
  const rank = (g) => best[g] * 100 + order[g]
  scored.sort((a, b) => rank(a.item.group) - rank(b.item.group) || a.score - b.score)

  const shown = {}
  return scored
    .filter(({ item }) => (shown[item.group] = (shown[item.group] ?? 0) + 1) <= PER_GROUP)
    .map(({ item }) => item)
}

// Groups for display, in the order searchItems ranked them.
export function groupResults(results) {
  const ids = [...new Set(results.map((r) => r.group))]
  return ids.map((id) => ({ ...SEARCH_GROUPS.find((g) => g.id === id), items: results.filter((r) => r.group === id) }))
}

// ---------- Builders (one per kind of record) ----------

// The top bar's own links, so "attendance" or "messages" finds the page itself.
export function pageItems(nav) {
  return nav
    .filter((n) => n.to)
    .map((n) => ({ key: `page:${n.to}`, group: 'pages', title: n.label, where: ['Menu'], to: n.to, text: haystack(n.label) }))
}

// Admin and the Chief see every department's documents; a department sees its own uploads,
// the ones waiting on (or passed through) its stop on a path, and what other departments sent
// it (`received`: ids from receivedBy()) — the same lists its pages show.
export function documentItems(documents, { mine, seesAll, docsPath, typeLabel, received = new Set() }) {
  return documents.flatMap((d) => {
    const own = d.department === mine
    const onPath = d.route?.stops.some((s) => s.dept === mine)
    let tab
    let to
    if (seesAll || own) {
      tab = seesAll ? 'All documents' : 'Our uploads'
      to = withQuery(docsPath, { id: d.id })
    } else if (onPath) {
      tab = 'For our approval'
      to = withQuery(docsPath, { view: 'approvals', id: d.id })
    } else if (received.has(d.id)) {
      tab = 'Received'
      to = withQuery(docsPath, { view: 'received', id: d.id })
    } else return []
    return [{
      key: `doc:${d.id}`,
      group: 'documents',
      title: d.title,
      meta: `${d.id}${d.refNo ? ` · ${d.refNo}` : ''} · ${d.department}`,
      where: ['Documents', tab],
      to,
      text: haystack(d.id, d.title, d.refNo, d.department, d.uploadedBy, typeLabel(d.type), d.file?.name),
    }]
  })
}

// The Chief sees every request. Everyone else sees the ones they sent and the ones they were
// asked for. With a Requests page (`requestsPath`) a result opens there, in the box it is in;
// without one it opens the old Documents tab, which redirects.
export function requestItems(requests, { mine, seesAll, docsPath, requestsPath }) {
  const isAdmin = mine === 'Admin Dept'
  const isChief = seesAll && !isAdmin
  return requests
    .filter((r) => isChief || r.department === mine || r.to === mine)
    .map((r) => {
      const asked = r.to === mine
      const view = isChief || isAdmin || !asked ? 'requests' : 'asked'
      const us = isAdmin ? 'Admin' : 'us'
      const tab = requestsPath
        ? (isChief ? 'All requests' : asked ? `Asked of ${us}` : `Sent by ${us}`)
        : (isChief ? 'All requests' : isAdmin ? 'Requests' : asked ? 'Asked of us' : 'Our requests')
      return {
        key: `req:${r.id}`,
        group: 'requests',
        title: r.title,
        meta: `${r.id} · ${r.department} → ${r.to} · ${r.requester}`,
        where: [requestsPath ? 'Requests' : 'Documents', tab],
        to: requestsPath ? withQuery(requestsPath, { id: r.id }) : withQuery(docsPath, { view, id: r.id }),
        text: haystack(r.id, r.title, r.department, r.to, r.requester),
      }
    })
}

// One item per conversation (find "Inves") and one per message (find what was said).
export function messageItems(threads, parties, mine, messagesPath) {
  return conversationsFor(threads, parties, mine).flatMap(({ dept }) => {
    const to = withQuery(messagesPath, { with: dept })
    const thread = threads[threadKey(mine, dept)]
    const conversation = { key: `conv:${dept}`, group: 'messages', title: dept, meta: 'Conversation', where: ['Messages'], to, text: haystack(dept) }
    const said = (thread?.messages ?? [])
      .filter((m) => m.body)
      .map((m) => ({
        key: `msg:${m.id}`,
        group: 'messages',
        title: m.body.length > 80 ? `${m.body.slice(0, 80)}…` : m.body,
        meta: `${m.sender ?? m.from}`,
        where: ['Messages', dept],
        to,
        text: haystack(m.body, m.sender, (m.attachments ?? []).map((a) => a.name ?? a.title)),
      }))
    return [conversation, ...said]
  })
}

export function announcementItems(announcements, { mine, isChief, announcementsPath }) {
  const list = isChief ? announcements : forDept(announcements, mine)
  return list.map((a) => ({
    key: `ann:${a.id}`,
    group: 'announcements',
    title: a.title,
    meta: a.postedBy,
    where: ['Announcements'],
    // the Chief's page lists everything sent and has no single-announcement view
    to: isChief ? announcementsPath : withQuery(announcementsPath, { id: a.id }),
    text: haystack(a.id, a.title, a.body, a.postedBy),
  }))
}

export function personnelItems(personnel, shifts, attendancePath) {
  return personnel.map((p) => {
    const shift = shifts.find((s) => s.id === p.shiftId)
    return {
      key: `person:${p.id}`,
      group: 'personnel',
      title: `${p.rank} ${p.name}`,
      meta: `${p.id} · ${p.unit}`,
      where: ['Attendance', shift?.name ?? 'No batch'],
      to: withQuery(attendancePath, { ...(p.shiftId && { batch: p.shiftId }), person: p.id }),
      text: haystack(p.id, p.rank, p.name, p.unit, shift?.name),
    }
  })
}

export function formItems(templates, docsPath) {
  return templates.map((t) => ({
    key: `form:${t.id}`,
    group: 'forms',
    title: t.name,
    meta: t.category,
    where: ['Documents', 'Forms'],
    to: withQuery(docsPath, { view: 'forms', form: t.id }),
    text: haystack(t.name, t.description, t.category),
  }))
}

export function interventionItems(interventions, reportsPath, label) {
  return interventions.map((i) => ({
    key: `int:${i.id}`,
    group: 'reports',
    title: `${i.activity} – ${i.location}`,
    meta: `${i.id} · ${i.teamLeader}`,
    where: [label, 'Intervention reports'],
    to: withQuery(reportsPath, { id: i.id }),
    text: haystack(i.id, i.activity, i.location, i.teamLeader, i.commander, i.dutyGroup, i.patrollers, i.mobile, i.remarks),
  }))
}

export function pcrReportItems(reports, reportsPath, label) {
  return reports.map((r) => ({
    key: `pcr:${r.id}`,
    group: 'reports',
    title: `Daily activity report – ${r.date}`,
    meta: `${r.id} · ${r.preparedBy}`,
    where: [label, 'Daily activity reports'],
    to: withQuery(reportsPath, { id: r.id }),
    text: haystack(
      r.id, r.date, r.preparedBy, r.notedBy,
      (r.activities ?? []).map((a) => [a.type, a.topic, a.venue, a.details, a.personnel]),
    ),
  }))
}

// Everything one role can search, from the same data its own pages list: pages (`nav` is
// [{ label, to }]), documents and requests (only when the role has a Documents page), its own
// conversations and the announcements sent to it. Pure so the visibility rules can be tested.
export function buildSearchItems({ nav, account, documents, requests, docTypes, chatParties, threads, mine, announcements }) {
  const path = (label) => nav.find((n) => n.label === label && n.to)?.to
  const docsPath = path('Documents')
  const requestsPath = path('Requests')
  const messagesPath = path('Messages')
  const announcementsPath = path('Announcements')
  const isChief = account.role === 'Chief'
  const typeMap = new Map(docTypes.map((t) => [t.id, t.label]))
  const scope = {
    mine: account.department,
    seesAll: account.role === 'Admin' || isChief,
    docsPath,
    requestsPath,
    typeLabel: (id) => typeMap.get(id) ?? id,
    received: new Set(receivedBy(documents, requests, account.department).map((d) => d.id)),
  }

  return [
    ...pageItems(nav),
    ...(docsPath ? [...documentItems(documents, scope), ...requestItems(requests, scope)] : []),
    ...(messagesPath ? messageItems(threads, chatParties, mine, messagesPath) : []),
    ...(announcementsPath ? announcementItems(announcements, { mine: account.department, isChief, announcementsPath }) : []),
  ]
}

// What a screen reader hears when the results list changes.
export function resultsSummary({ showing, results, query }) {
  if (!showing) return ''
  if (results.length === 0) return `No results for ${query.trim()}.`
  return `${results.length} ${results.length === 1 ? 'result' : 'results'}. Use the up and down arrow keys, then Enter.`
}
