import { docCode } from '../records/mapRows.js'
import { threadKey } from '../utils/messages.js'

// Turns Supabase conversation rows into the shape the Messages pages already read (the same
// as mockMessages.js): threads keyed threadKey(a, b) with
// { departments: [a, b], messages: [...oldest first], lastRead: { [department]: iso } }.

const one = (v) => (Array.isArray(v) ? v[0] ?? null : v ?? null)

function mapAttachment(row, urls) {
  if (row.kind === 'document') {
    const doc = one(row.document)
    return { kind: 'document', documentId: doc ? docCode(doc.doc_no) : null }
  }
  return {
    kind: 'file',
    name: row.file_name,
    size: row.size_bytes ?? 0,
    type: row.mime,
    url: urls.get(row.file_path) ?? null,
    path: row.file_path,
  }
}

// `urls` maps a stored file path to a signed link.
export function mapThreads(rows, urls) {
  const threads = {}
  for (const row of rows) {
    const a = one(row.dept_a)?.name
    const b = one(row.dept_b)?.name
    if (!a || !b) continue
    const messages = (row.messages ?? [])
      .map((m) => ({
        id: m.id,
        from: one(m.sender)?.name ?? '',
        sender: m.sender_name,
        at: m.created_at,
        body: m.body ?? '',
        attachments: (m.attachments ?? []).map((att) => mapAttachment(att, urls)),
      }))
      .sort((x, y) => new Date(x.at) - new Date(y.at))
    const lastRead = {}
    for (const r of row.reads ?? []) {
      const dept = one(r.department)?.name
      if (dept) lastRead[dept] = r.last_read_at
    }
    threads[threadKey(a, b)] = { departments: [a, b], messages, lastRead }
  }
  return threads
}

// Stored paths of every attached file, to sign in one call.
export function filePaths(rows) {
  return rows.flatMap((t) => (t.messages ?? []).flatMap((m) => (m.attachments ?? []).map((a) => a.file_path))).filter(Boolean)
}
