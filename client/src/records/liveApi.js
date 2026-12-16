import { supabase } from '../lib/supabase.js'
import { friendlyError, groupHistory, mapDocument, mapRequest, safeFileName } from './mapRows.js'

// Reads and writes for documents and requests on Supabase. Every change goes through a database
// function (supabase/migrations/005 and 006) that checks who may do it.

const BUCKET = 'documents'
const URL_TTL = 60 * 60 // signed file links last an hour; the provider reloads before that

const PERSON = 'rank, first_name, last_name'
const DOC_SELECT = `
  id, doc_no, type, title, ref_no, notes, status, decline_reason, created_at, updated_at,
  file_path, original_file_path, file_name, mime, size_bytes,
  department:departments!documents_department_id_fkey(name),
  uploader:profiles(${PERSON}),
  recipients:document_recipients(acknowledged_at, department:departments!document_recipients_department_id_fkey(name), acknowledger:profiles(${PERSON})),
  route:document_routes(round, stops:document_route_stops(
    position, state, acted_at, note, department:departments(name), actor:profiles(${PERSON})
  ))`
const REQ_SELECT = `
  id, req_no, requester_name, item_requested, purpose, due_date, is_urgent, status,
  decline_reason, released_document_id, released_physically, created_at,
  department:departments!document_requests_department_id_fkey(name),
  to_department:departments!document_requests_to_department_id_fkey(name)`

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

const SIGN_BATCH = 100

async function signedUrls(paths) {
  const urls = new Map()
  const unique = [...new Set(paths)]
  for (let i = 0; i < unique.length; i += SIGN_BATCH) {
    const chunk = unique.slice(i, i + SIGN_BATCH)
    const data = check(await supabase.storage.from(BUCKET).createSignedUrls(chunk, URL_TTL))
    for (const item of data) if (item.signedUrl) urls.set(item.path, item.signedUrl)
  }
  return urls
}

// Everything the signed-in account may see; row-level security does the filtering.
export async function loadRecords() {
  const [docRows, reqRows, historyRows] = await Promise.all([
    supabase.from('documents').select(DOC_SELECT).is('archived_at', null).order('updated_at', { ascending: false }).then(check),
    supabase.from('document_requests').select(REQ_SELECT).order('created_at', { ascending: false }).then(check),
    supabase.from('record_history').select('entity_type, entity_id, action, actor_name, created_at').then(check),
  ])
  const paths = docRows.flatMap((d) => [d.file_path, d.original_file_path]).filter(Boolean)
  const urls = await signedUrls(paths)
  const history = groupHistory(historyRows)
  const documents = docRows.map((row) => mapDocument(row, history, urls))
  const docCodes = new Map(documents.map((d) => [d.dbId, d.id]))
  const requests = reqRows.map((row) => mapRequest(row, history, docCodes))
  return { documents, requests }
}

// Files go under the department's own folder; storage only accepts uploads there.
export async function uploadFile(departmentId, file) {
  const path = `${departmentId}/${crypto.randomUUID()}/${safeFileName(file.name)}`
  check(await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false }))
  return path
}

export async function call(fn, args) {
  return check(await supabase.rpc(fn, args))
}

// Calls `onChange` whenever a document or request changes anywhere the account can see
// (every change writes a history row). Returns the unsubscribe function.
export function watchRecords(onChange) {
  const channel = supabase
    .channel('records')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'record_history' }, onChange)
    .subscribe()
  return () => supabase.removeChannel(channel)
}
