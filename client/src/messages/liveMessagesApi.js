import { supabase } from '../lib/supabase.js'
import { friendlyError, safeFileName } from '../records/mapRows.js'
import { filePaths, mapThreads } from './mapMessages.js'

// Reads and writes for messages on Supabase. Sending goes through send_message()
// (supabase/migrations/007_messages_live.sql), which checks the sender and what they attach.

const BUCKET = 'message-attachments'
const URL_TTL = 60 * 60 // signed file links last an hour; the provider reloads before that

const THREAD_SELECT = `
  id,
  dept_a:departments!message_threads_dept_a_id_fkey(name),
  dept_b:departments!message_threads_dept_b_id_fkey(name),
  reads:thread_reads(last_read_at, department:departments(name)),
  messages(
    id, body, created_at, sender_name,
    sender:departments!messages_sender_dept_id_fkey(name),
    attachments:message_attachments(kind, file_path, file_name, mime, size_bytes, document:documents(doc_no))
  )`

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

const SIGN_BATCH = 100

// Every conversation the signed-in department is in; row-level security does the filtering.
export async function loadThreads() {
  const rows = check(await supabase.from('message_threads').select(THREAD_SELECT))
  const unique = [...new Set(filePaths(rows))]
  const urls = new Map()
  for (let i = 0; i < unique.length; i += SIGN_BATCH) {
    const chunk = unique.slice(i, i + SIGN_BATCH)
    const signed = check(await supabase.storage.from(BUCKET).createSignedUrls(chunk, URL_TTL))
    for (const item of signed) if (item.signedUrl) urls.set(item.path, item.signedUrl)
  }
  return mapThreads(rows, urls)
}

// Files go under the department's own folder; storage only accepts uploads there.
async function uploadAttachment(departmentId, file) {
  const path = `${departmentId}/${crypto.randomUUID()}/${safeFileName(file.name)}`
  check(await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false }))
  return { path, name: file.name, mime: file.type, size: file.size }
}

// `documentIds`: database ids of the documents to share. `files`: File objects to upload.
export async function sendMessage({ departmentId, to, body, documentIds, files }) {
  const uploaded = await Promise.all(files.map((file) => uploadAttachment(departmentId, file)))
  return check(await supabase.rpc('send_message', { p_to: to, p_body: body, p_documents: documentIds, p_files: uploaded }))
}

export async function markThreadRead(other) {
  check(await supabase.rpc('mark_thread_read', { p_with: other }))
}

// Calls `onChange` when a message arrives or the other side reads ("Seen"), and `onTyping`
// when another department broadcasts typing status over the same Realtime channel.
export function watchMessages(onChange, onTyping) {
  const channel = supabase
    .channel('messages', { config: { broadcast: { self: false } } })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'thread_reads' }, onChange)
    .on('broadcast', { event: 'typing' }, ({ payload }) => onTyping?.(payload))
    .subscribe()
  return {
    sendTyping(payload) {
      channel.send({ type: 'broadcast', event: 'typing', payload }).catch(() => {})
    },
    stop() {
      supabase.removeChannel(channel)
    },
  }
}
