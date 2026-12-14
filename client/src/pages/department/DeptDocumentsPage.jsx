import { useContext } from 'react'
import { WorkspaceShellContext } from '../../components/workspaceShellContext.js'
import { showsWorkspace } from '../../utils/workspaceNavigation.js'
import WorkspaceDeptDocuments from './components/WorkspaceDeptDocuments.jsx'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FileInput, FilePlus2, FileText, Inbox, MailOpen, ScrollText, Search, Send, Stamp, Upload } from 'lucide-react'
import ApprovalsTable from '../../components/ApprovalsTable.jsx'
import DocumentDetail from '../../components/DocumentDetail.jsx'
import DocumentsTable from '../../components/DocumentsTable.jsx'
import UploadDocumentModal from '../../components/UploadDocumentModal.jsx'
import MyRequestDetail from '../../components/MyRequestDetail.jsx'
import RequestDetail from '../../components/RequestDetail.jsx'
import RequestDocumentModal from '../../components/RequestDocumentModal.jsx'
import RequestsTable from '../../components/RequestsTable.jsx'
import WhatsNew from '../../components/WhatsNew.jsx'
import IssueDocumentModal from '../chief/components/IssueDocumentModal.jsx'
import { useActivity, useSeenWhileOpen } from '../../records/useActivity.js'
import { useRecords } from '../../records/useRecords.js'
import { useSession } from '../../session/useSession.js'
import { displayName } from '../../utils/account.js'
import { docOrigin, partyOf, receivedBy } from '../../utils/activity.js'
import { DOC_TABS, matchesDocSearch } from '../../utils/documents.js'
import { isIssued } from '../../utils/issuances.js'
import { askedOf, byUrgency, isOpen, matchesSearch, REQUEST_TABS, sentBy } from '../../utils/requests.js'
import { waitingFor } from '../../utils/routes.js'
import './DeptDocuments.css'

// Documents page for every department role (Operations, PCR, …): upload your own files and
// follow Admin's review, request documents from any department, and handle the requests
// other departments send you. "Received" holds what other departments sent you, and anything
// someone else changed since you last looked is marked New.
// `stationWide` is the Chief's view: every department's documents and requests, no upload or
// request buttons; the Chief signs off documents sent to them. Every version has "For our approval": documents waiting at this stop on a path.
export default function DeptDocumentsPage({ stationWide = false }) {
  const shell = useContext(WorkspaceShellContext)
  const [params] = useSearchParams()
  return showsWorkspace({ shell, params, stationWide }) ? <WorkspaceDeptDocuments /> : <ClassicDeptDocuments stationWide={stationWide} />
}

function ClassicDeptDocuments({ stationWide }) {
  const records = useRecords()
  const { documents, requests, departments, docTypes, addDocument, createRequest, approveStop, signOff, returnDocument, resendDocument, markPrinted, issueDocument, acknowledgeDocument } = records
  const { account } = useSession()
  const mine = account.department
  const [params, setParams] = useSearchParams()
  const [docTab, setDocTab] = useState('all')
  const [reqTab, setReqTab] = useState('all')
  const [query, setQuery] = useState('')
  const { fresh, newFor, markSeen } = useActivity()

  const views = stationWide ? ['issued', 'requests', 'approvals'] : ['received', 'requests', 'asked', 'approvals']
  const view = views.includes(params.get('view')) ? params.get('view') : 'uploads'
  const listsRequests = view === 'requests' || view === 'asked'
  const listsDocs = view === 'uploads' || view === 'received' || view === 'issued'
  const go = (next) => setParams({ ...(view !== 'uploads' && { view }), ...next })

  const typeMap = useMemo(() => new Map(docTypes.map((t) => [t.id, t.label])), [docTypes])
  const typeLabel = useCallback((id) => typeMap.get(id) ?? id, [typeMap])
  const ourDocs = useMemo(() => (stationWide ? documents : documents.filter((d) => d.department === mine)), [stationWide, documents, mine])
  const ourRequests = useMemo(() => (stationWide ? requests : sentBy(requests, mine)), [stationWide, requests, mine])
  const askedOfUs = useMemo(() => (stationWide ? [] : askedOf(requests, mine)), [stationWide, requests, mine])
  const openRequestsCount = useMemo(() => ourRequests.filter(isOpen).length, [ourRequests])
  const reqList = view === 'asked' ? askedOfUs : ourRequests
  const received = useMemo(() => (stationWide ? [] : receivedBy(documents, requests, mine)), [stationWide, documents, requests, mine])
  // The Chief's memos and orders.
  const issued = useMemo(() => (stationWide ? documents.filter((d) => d.department === mine && isIssued(d)) : []), [stationWide, documents, mine])
  const docList = view === 'received' ? received : view === 'issued' ? issued : ourDocs
  const newIn = (list) => list.filter(newFor).length

  const waiting = useMemo(() => waitingFor(documents, mine), [documents, mine])
  // In "For our approval", keep a document open after approving it (it's no longer waiting).
  const onOurPath = (d) => d.route?.stops.some((s) => s.dept === mine)
  const selectedDoc =
    (listsDocs && docList.find((d) => d.id === params.get('id'))) ||
    (view === 'approvals' && documents.find((d) => d.id === params.get('id') && onOurPath(d)))
  const selectedReq = listsRequests && reqList.find((r) => r.id === params.get('id'))
  useSeenWhileOpen(selectedDoc || selectedReq || null)

  const { docCounts, docsShown } = useMemo(() => {
    if (!listsDocs) return { docCounts: {}, docsShown: [] }
    const counts = { all: 0 }
    const list = []
    for (const d of docList) {
      if (!matchesDocSearch(d, query)) continue
      counts.all += 1
      counts[d.status] = (counts[d.status] ?? 0) + 1
      if (docTab === 'all' || d.status === docTab) list.push(d)
    }
    list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    return { docCounts: counts, docsShown: list }
  }, [listsDocs, docList, query, docTab])
  const docCount = (id) => docCounts[id] ?? 0

  const { reqCounts, reqsShown } = useMemo(() => {
    if (!listsRequests) return { reqCounts: {}, reqsShown: [] }
    const counts = { all: 0 }
    const list = []
    for (const r of reqList) {
      if (!matchesSearch(r, query)) continue
      counts.all += 1
      counts[r.status] = (counts[r.status] ?? 0) + 1
      if (reqTab === 'all' || r.status === reqTab) list.push(r)
    }
    list.sort(byUrgency)
    return { reqCounts: counts, reqsShown: list }
  }, [listsRequests, reqList, query, reqTab])
  const reqCount = (id) => reqCounts[id] ?? 0

  async function upload(fields, file) {
    const doc = await addDocument(fields, file)
    setDocTab('all')
    setParams(doc?.id ? { id: doc.id } : {})
  }

  async function issue(fields, file, to) {
    const doc = await issueDocument(fields, file, to)
    setDocTab('all')
    setParams({ view: 'issued', ...(doc && { id: doc.id }) })
  }

  async function request(fields) {
    const req = await createRequest(fields, { note: 'Sent request' })
    setReqTab('all')
    setParams(req?.id ? { view: 'requests', id: req.id } : { view: 'requests' })
  }

  const hasDetail = selectedDoc || selectedReq
  const tabNew = (n) => n > 0 && <em>{n} new</em>

  return (
    <main className={`requests documents ${hasDetail ? 'has-detail' : ''} ${fresh.length ? 'has-news' : ''}`}>
      <header className="page-head requests__head">
        <div>
          <h1>Documents</h1>
          <p>
            {stationWide
              ? "Every department's documents and requests, and where each one stands. Sign off what's sent to you."
              : `Upload ${mine}'s files for Admin to review, ask other departments for documents, and handle what they ask of you.`}
          </p>
        </div>
        {stationWide && (
          <div className="page-head__actions">
            <button className="btn btn--primary" onClick={() => go({ new: 'issue' })}>
              <Send size={16} /> Issue memo or order
            </button>
          </div>
        )}
        {!stationWide && (
          <div className="page-head__actions">
            <button className="btn btn--ghost" onClick={() => go({ new: 'request' })}>
              <FilePlus2 size={16} /> Request a document
            </button>
            <button className="btn btn--primary" onClick={() => go({ new: 'upload' })}>
              <Upload size={16} /> Upload
            </button>
          </div>
        )}
      </header>

      <WhatsNew
        fresh={fresh}
        party={(f) => partyOf(f, mine)}
        onOpen={(f) => setParams({ ...(f.view && { view: f.view }), id: f.id })}
        onMarkAll={() => markSeen(fresh.map((f) => f.id))}
      />

      <nav className="viewtabs documents__tabs" aria-label="Documents sections">
        <button className={view === 'uploads' ? 'is-active' : ''} onClick={() => setParams({})}>
          <FileText size={16} /> {stationWide ? 'All documents' : 'Our uploads'} <span>{ourDocs.length}</span>
          {!stationWide && tabNew(newIn(ourDocs))}
        </button>
        {!stationWide && (
          <button className={view === 'received' ? 'is-active' : ''} onClick={() => setParams({ view: 'received' })}>
            <FileInput size={16} /> Received <span>{received.length}</span> {tabNew(newIn(received))}
          </button>
        )}
        {stationWide && (
          <button className={view === 'issued' ? 'is-active' : ''} onClick={() => setParams({ view: 'issued' })}>
            <ScrollText size={16} /> Memos and orders <span>{issued.length}</span> {tabNew(newIn(issued))}
          </button>
        )}
        <button className={view === 'requests' ? 'is-active' : ''} onClick={() => setParams({ view: 'requests' })}>
          <Inbox size={16} /> {stationWide ? 'All requests' : 'Our requests'} <span>{openRequestsCount} open</span>
          {!stationWide && tabNew(newIn(ourRequests))}
        </button>
        {!stationWide && (
          <button className={view === 'asked' ? 'is-active' : ''} onClick={() => setParams({ view: 'asked' })}>
            <MailOpen size={16} /> Asked of us{' '}
            <span className={askedOfUs.some(isOpen) ? 'is-alert' : ''}>{askedOfUs.filter(isOpen).length} open</span>
            {tabNew(newIn(askedOfUs))}
          </button>
        )}
        <button className={view === 'approvals' ? 'is-active' : ''} onClick={() => setParams({ view: 'approvals' })}>
          <Stamp size={16} /> {stationWide ? 'For your signature' : 'For our approval'}{' '}
          <span className={waiting.length ? 'is-alert' : ''}>{waiting.length}</span>
        </button>
      </nav>

      {view === 'approvals' && (
        <section className="card requests__main">
          <ApprovalsTable
            documents={waiting}
            selectedId={selectedDoc?.id}
            typeLabel={typeLabel}
            newFor={newFor}
            onSelect={(d) => setParams({ view: 'approvals', id: d.id })}
          />
        </section>
      )}

      {view !== 'approvals' && <section className="card requests__main">
        <div className="toolbar">
          <nav className="segmented" aria-label="Filter by status">
            {(listsDocs ? DOC_TABS : REQUEST_TABS).map((t) => {
              const active = (listsDocs ? docTab : reqTab) === t.id
              return (
                <button
                  key={t.id}
                  className={active ? 'is-active' : ''}
                  onClick={() => (listsDocs ? setDocTab(t.id) : setReqTab(t.id))}
                >
                  {t.label}
                  <span>{listsDocs ? docCount(t.id) : reqCount(t.id)}</span>
                </button>
              )
            })}
          </nav>
          <label className="search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={listsDocs ? 'Search title, ref no. or department' : 'Search request or name'}
              aria-label="Search"
            />
          </label>
        </div>

        {listsDocs && (docsShown.length === 0 ? (
          <div className="empty">
            <FileText size={28} />
            <p>
              {docList.length ? 'No documents match.' : view === 'received' ? 'Nothing received from other departments yet.' : view === 'issued' ? 'No memos or orders issued yet.' : 'Nothing uploaded yet.'}
            </p>
          </div>
        ) : (
          <DocumentsTable
            documents={docsShown}
            selectedId={selectedDoc?.id}
            typeLabel={typeLabel}
            origin={(d) => docOrigin(d, mine, requests)}
            newFor={newFor}
            label={{ received: 'Received', issued: 'Memos and orders' }[view] ?? (stationWide ? 'All documents' : 'Our uploads')}
            onSelect={(d) => setParams({ ...(view !== 'uploads' && { view }), id: d.id })}
          />
        ))}

        {listsRequests && (reqsShown.length === 0 ? (
          <div className="empty">
            <Inbox size={28} />
            <p>{reqList.length ? 'No requests match.' : view === 'asked' ? 'No department has asked you for anything yet.' : 'No requests sent yet.'}</p>
          </div>
        ) : (
          <RequestsTable
            requests={reqsShown}
            selectedId={selectedReq?.id}
            party={stationWide ? 'both' : view === 'asked' ? 'from' : 'to'}
            label={view === 'asked' ? 'Asked of us' : 'Our requests'}
            newFor={newFor}
            onSelect={(r) => setParams({ view, id: r.id })}
          />
        ))}
      </section>}

      {selectedDoc && (
        <DocumentDetail
          key={selectedDoc.id}
          doc={selectedDoc}
          typeLabel={typeLabel(selectedDoc.type)}
          mine={mine}
          routeActions={{
            onApprove: () => approveStop(selectedDoc.id),
            onSignOff: (file) => signOff(selectedDoc.id, file),
            onReturn: (reason) => returnDocument(selectedDoc.id, reason),
            onResend: () => resendDocument(selectedDoc.id),
            onPrinted: () => markPrinted(selectedDoc.id),
          }}
          onAcknowledge={() => acknowledgeDocument(selectedDoc.id)}
          onClose={() => go({})}
        />
      )}
      {selectedReq && view === 'asked' && (
        <RequestDetail key={selectedReq.id} request={selectedReq} documents={documents} store={records} mine={mine} onClose={() => go({})} />
      )}
      {selectedReq && view === 'requests' && (
        <MyRequestDetail key={selectedReq.id} request={selectedReq} documents={documents} onClose={() => go({})} />
      )}

      {stationWide && params.get('new') === 'issue' && (
        <IssueDocumentModal departments={departments} docTypes={docTypes} onIssue={issue} onClose={() => go({})} />
      )}
      {!stationWide && params.get('new') === 'upload' && (
        <UploadDocumentModal department={mine} docTypes={docTypes} onUpload={upload} onClose={() => go({})} />
      )}
      {!stationWide && params.get('new') === 'request' && (
        <RequestDocumentModal
          department={mine}
          requester={displayName(account)}
          choices={departments.filter((d) => d !== mine)}
          onCreate={request}
          onClose={() => go({})}
        />
      )}
    </main>
  )
}
