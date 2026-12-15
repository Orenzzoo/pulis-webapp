// Render tests for the Concept B inspector's attachment block. The JSX loads through Vite's SSR
// loader and renders to HTML, like tests/adminHomeRender.test.js.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createSsrServer } from './support/ssrServer.js'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
let vite
const load = (path) => vite.ssrLoadModule(path).then((mod) => mod.default ?? mod)

before(async () => {
  vite = await createSsrServer(root)
})
after(() => vite?.close())

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const at = '2026-12-01T01:00:00Z'
// Fictional records only.
const doc = (file, extra = {}) => ({
  id: 'DOC-900', title: 'Sample memo', type: 'memo', department: 'Inves Dept', uploadedBy: 'PCpl Sample',
  status: 'released', createdAt: at, updatedAt: at, history: [{ at, by: 'PCpl Sample', action: 'Uploaded' }], file, ...extra,
})
const stored = { name: 'sample.pdf', size: 2048, type: 'application/pdf', url: 'https://storage.example.test/sample.pdf' }
const local = { ...stored, url: 'blob:http://localhost/sample' }

test('the Concept B inspector shows the attachment with an inline preview', async () => {
  const DocumentDetail = await load('/src/components/DocumentDetail.jsx')
  const html = renderToStaticMarkup(h(DocumentDetail, { doc: doc(local), typeLabel: 'Memorandum', mine: 'Admin Dept', onClose() {} }))
  assert.match(html, /class="document-attachment"/)
  assert.match(text(html), /Preview/)
  assert.match(text(html), /Download/)
  assert.doesNotMatch(html, /docfile/)
})

test('a file the browser can\'t preview inline still opens in a new tab', async () => {
  const DocumentDetail = await load('/src/components/DocumentDetail.jsx')
  const html = renderToStaticMarkup(h(DocumentDetail, { doc: doc(stored), typeLabel: 'Memorandum', mine: 'Admin Dept', onClose() {} }))
  assert.match(html, /<a class="btn btn--ghost" href="https:\/\/storage\.example\.test\/sample\.pdf" target="_blank" rel="noreferrer">.*Open<\/a>/)
  assert.doesNotMatch(text(html), /Preview/)
})

test('a signed document links its unsigned original under the attachment', async () => {
  const DocumentDetail = await load('/src/components/DocumentDetail.jsx')
  const html = renderToStaticMarkup(h(DocumentDetail, { doc: doc(local, { originalFile: stored }), typeLabel: 'Memorandum', mine: 'Admin Dept', onClose() {} }))
  assert.match(text(html), /Signed by the Chief · unsigned original/)
})

test('a released request shows the released file through the same attachment block', async () => {
  const MyRequestDetail = await load('/src/components/MyRequestDetail.jsx')
  const request = {
    id: 'REQ-900', title: 'Sample certificate', to: 'Admin Dept', department: 'Inves Dept', requester: 'PCpl Sample',
    status: 'released', documentId: 'DOC-900', due: null, createdAt: at, history: [{ at, by: 'PCpl Sample', action: 'Sent request' }],
  }
  const html = renderToStaticMarkup(h(MyRequestDetail, { request, documents: [doc(local)], onClose() {} }))
  assert.match(html, /class="document-attachment"/)
  assert.match(text(html), /Sample memo/)
  assert.match(text(html), /Preview/)
})

// Reopening an inspector mid-action renders a new panel: it must show the action still running.
test('a reopened inspector shows the running action and disables every action button', async () => {
  const { runLocked } = await vite.ssrLoadModule('/src/utils/actionLocks.js')
  const RequestDetail = await load('/src/components/RequestDetail.jsx')
  const RoutePanel = await load('/src/components/RoutePanel.jsx')
  const IssuedPanel = await load('/src/components/IssuedPanel.jsx')
  const hold = []
  const lock = (key, name) => {
    let release
    hold.push(runLocked(key, name, () => new Promise((r) => { release = r })))
    return () => release()
  }
  const buttons = (html) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((m) => [text(m[1]).trim(), /disabled=""/.test(m[0])])

  const request = { id: 'REQ-950', title: 'Sample certificate', department: 'Inves Dept', to: 'Admin Dept', requester: 'PCpl Sample',
    status: 'pending', due: null, createdAt: at, history: [{ at, by: 'PCpl Sample', action: 'Sent request' }] }
  const store = { docTypes: [], startRequest() {}, releaseRequest() {}, declineRequest() {} }
  const freeRelease = lock('request:REQ-950', 'existing')
  const req = buttons(renderToStaticMarkup(h(RequestDetail, { request, documents: [], store, mine: 'Admin Dept', onClose() {} })))
  assert.deepEqual(req.filter(([label]) => label), [['Start preparing', true], ['Releasing…', true], ['Decline', true]])
  freeRelease()

  const routed = doc(local, { status: 'on_route', route: { round: 1, stops: [{ dept: 'Office of the Chief', state: 'current' }] }, department: 'Admin Dept' })
  const freeSign = lock('document:DOC-900', 'sign')
  const route = buttons(renderToStaticMarkup(h(RoutePanel, { doc: routed, mine: 'Office of the Chief', onApprove() {}, onSignOff() {}, onReturn() {} })))
  assert.deepEqual(route.filter(([label]) => label), [['Signing…', true], ['Return to sender', true]])
  freeSign()

  const issued = doc(local, { id: 'DOC-901', recipients: [{ dept: 'Inves Dept' }] })
  const freeAck = lock('document:DOC-901', 'acknowledge')
  const ack = buttons(renderToStaticMarkup(h(IssuedPanel, { doc: issued, mine: 'Inves Dept', onAcknowledge() {} })))
  assert.deepEqual(ack, [['Acknowledging…', true]])
  freeAck()
  await Promise.all(hold)
})
