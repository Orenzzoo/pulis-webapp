import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilePlus2, FileText, Inbox, Search, Stamp, Upload } from 'lucide-react'
import ApprovalsTable from '../../components/ApprovalsTable.jsx'
import DocumentDetail from '../../components/DocumentDetail.jsx'
import UploadDocumentModal from '../../components/UploadDocumentModal.jsx'
import MyRequestDetail from './components/MyRequestDetail.jsx'
import RequestDocumentModal from './components/RequestDocumentModal.jsx'
import { useRecords } from '../../records/useRecords.js'
import { useSession } from '../../session/useSession.js'
import { displayName } from '../../utils/account.js'
import { fmtAgo, fmtDue, isOverdue } from '../../utils/date.js'
import { DOC_STATUS, DOC_TABS, matchesDocSearch } from '../../utils/documents.js'
import { isOpen, matchesSearch, REQUEST_STATUS, REQUEST_TABS } from '../../utils/requests.js'
import { routeProgress, waitingFor } from '../../utils/routes.js'
import './DeptDocuments.css'

// Documents page for every department role (Operations, PCR, …): upload your own files and
// follow Admin's review, and request documents from the Admin Dept, all in one place.
// `stationWide` is the Chief's view: every department's documents and requests, no upload or
// request buttons; the Chief signs off documents sent to them. Every version has "For our approval": documents waiting at this stop on a path.
export default function DeptDocumentsPage({ stationWide = false }) {
  const { documents, requests, docTypes, addDocument, createRequest, approveStop, signOff, returnDocument, resendDocument, markPrinted } = useRecords()
  const { account } = useSession()
  const mine = account.department
  const [params, setParams] = useSearchParams()
  const [docTab, setDocTab] = useState('all')
  const [reqTab, setReqTab] = useState('all')
  const [query, setQuery] = useState('')

  const view = ['requests', 'approvals'].includes(params.get('view')) ? params.get('view') : 'uploads'
  const go = (next) => setParams({ ...(view !== 'uploads' && { view }), ...next })

  const typeMap = useMemo(() => new Map(docTypes.map((t) => [t.id, t.label])), [docTypes])
  const typeLabel = useCallback((id) => typeMap.get(id) ?? id, [typeMap])
  const ourDocs = useMemo(() => (stationWide ? documents : documents.filter((d) => d.department === mine)), [stationWide, documents, mine])
  const ourRequests = useMemo(() => (stationWide ? requests : requests.filter((r) => r.department === mine)), [stationWide, requests, mine])
  const openRequestsCount = useMemo(() => ourRequests.filter(isOpen).length, [ourRequests])

  const waiting = useMemo(() => waitingFor(documents, mine), [documents, mine])
  // In "For our approval", keep a document open after approving it (it's no longer waiting).
  const onOurPath = (d) => d.route?.stops.some((s) => s.dept === mine)
  const selectedDoc =
    (view === 'uploads' && ourDocs.find((d) => d.id === params.get('id'))) ||
    (view === 'approvals' && documents.find((d) => d.id === params.get('id') && onOurPath(d)))
  const selectedReq = view === 'requests' && ourRequests.find((r) => r.id === params.get('id'))

  const { docCounts, docsShown } = useMemo(() => {
    if (view !== 'uploads') return { docCounts: {}, docsShown: [] }
    const counts = { all: 0 }
    const list = []
    for (const d of ourDocs) {
      if (!matchesDocSearch(d, query)) continue
      counts.all += 1
      counts[d.status] = (counts[d.status] ?? 0) + 1
      if (docTab === 'all' || d.status === docTab) list.push(d)
    }
    list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    return { docCounts: counts, docsShown: list }
  }, [view, ourDocs, query, docTab])
  const docCount = (id) => docCounts[id] ?? 0

  const { reqCounts, reqsShown } = useMemo(() => {
    if (view !== 'requests') return { reqCounts: {}, reqsShown: [] }
    const counts = { all: 0 }
    const list = []
    for (const r of ourRequests) {
      if (!matchesSearch(r, query)) continue
      counts.all += 1
      counts[r.status] = (counts[r.status] ?? 0) + 1
      if (reqTab === 'all' || r.status === reqTab) list.push(r)
    }
    // Open requests first (soonest needed), then closed ones (most recent first).
    list.sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
      return isOpen(a) ? new Date(a.due) - new Date(b.due) : new Date(b.createdAt) - new Date(a.createdAt)
    })
    return { reqCounts: counts, reqsShown: list }
  }, [view, ourRequests, query, reqTab])
  const reqCount = (id) => reqCounts[id] ?? 0

  async function upload(fields, file) {
    const doc = await addDocument(fields, file)
    setDocTab('all')
    setParams(doc?.id ? { id: doc.id } : {})
  }

  async function request(fields) {
    const req = await createRequest(fields, { note: 'Sent request' })
    setReqTab('all')
    setParams(req?.id ? { view: 'requests', id: req.id } : { view: 'requests' })
  }

  const hasDetail = selectedDoc || selectedReq

  return (
    <main className={`requests documents ${hasDetail ? 'has-detail' : ''}`}>
      <header className="page-head requests__head">
        <div>
          <h1>Documents</h1>
          <p>
            {stationWide
              ? "Every department's documents and requests, and where each one stands. Sign off what's sent to you."
              : `Upload ${mine}'s files for Admin to review, and request documents you need from the Admin Dept.`}
          </p>
        </div>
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

      <nav className="viewtabs documents__tabs" aria-label="Documents sections">
        <button className={view === 'uploads' ? 'is-active' : ''} onClick={() => setParams({})}>
          <FileText size={16} /> {stationWide ? 'All documents' : 'Our uploads'} <span>{ourDocs.length}</span>
        </button>
        <button className={view === 'requests' ? 'is-active' : ''} onClick={() => setParams({ view: 'requests' })}>
          <Inbox size={16} /> {stationWide ? 'All requests' : 'Our requests'} <span>{openRequestsCount} open</span>
        </button>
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
            onSelect={(d) => setParams({ view: 'approvals', id: d.id })}
          />
        </section>
      )}

      {view !== 'approvals' && <section className="card requests__main">
        <div className="toolbar">
          <nav className="segmented" aria-label="Filter by status">
            {(view === 'uploads' ? DOC_TABS : REQUEST_TABS).map((t) => {
              const active = (view === 'uploads' ? docTab : reqTab) === t.id
              return (
                <button
                  key={t.id}
                  className={active ? 'is-active' : ''}
                  onClick={() => (view === 'uploads' ? setDocTab(t.id) : setReqTab(t.id))}
                >
                  {t.label}
                  <span>{view === 'uploads' ? docCount(t.id) : reqCount(t.id)}</span>
                </button>
              )
            })}
          </nav>
          <label className="search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={view === 'uploads' ? 'Search title or ref no.' : 'Search request or name'}
              aria-label="Search"
            />
          </label>
        </div>

        {view === 'uploads' && (docsShown.length === 0 ? (
          <div className="empty">
            <FileText size={28} />
            <p>{ourDocs.length ? 'No uploads match.' : 'Nothing uploaded yet.'}</p>
          </div>
        ) : (
          <div className="reqtable" role="table" aria-label="Our uploads">
            <div className="reqtable__head" role="row">
              <span role="columnheader">Document</span>
              <span role="columnheader">Uploaded by</span>
              <span role="columnheader">Updated</span>
              <span role="columnheader">Status</span>
            </div>
            {docsShown.map((d) => (
              <button
                key={d.id}
                role="row"
                className={`reqtable__row ${d.id === selectedDoc?.id ? 'is-selected' : ''}`}
                onClick={() => setParams({ id: d.id })}
              >
                <span className="reqtable__main" role="cell">
                  <strong>{d.title}</strong>
                  <small>{d.refNo || d.id} · {typeLabel(d.type)}{d.route ? ` · ${routeProgress(d)}` : ''}</small>
                </span>
                <span className="reqtable__dept" role="cell">{stationWide ? `${d.department} · ${d.uploadedBy}` : d.uploadedBy}</span>
                <span className="reqtable__due" role="cell">{fmtAgo(d.updatedAt)}</span>
                <span role="cell">
                  <span className={`status status--${d.status}`}>{DOC_STATUS[d.status]}</span>
                </span>
              </button>
            ))}
          </div>
        ))}

        {view === 'requests' && (reqsShown.length === 0 ? (
          <div className="empty">
            <Inbox size={28} />
            <p>{ourRequests.length ? 'No requests match.' : 'No requests sent yet.'}</p>
          </div>
        ) : (
          <div className="reqtable" role="table" aria-label="Our requests">
            <div className="reqtable__head" role="row">
              <span role="columnheader">Request</span>
              <span role="columnheader">Requested by</span>
              <span role="columnheader">Needed by</span>
              <span role="columnheader">Status</span>
            </div>
            {reqsShown.map((r) => (
              <button
                key={r.id}
                role="row"
                className={`reqtable__row ${r.id === selectedReq?.id ? 'is-selected' : ''}`}
                onClick={() => setParams({ view: 'requests', id: r.id })}
              >
                <span className="reqtable__main" role="cell">
                  <strong>{r.title}</strong>
                  <small>
                    {r.id}
                    {r.urgent && isOpen(r) && <span className="tag tag--warn">Urgent</span>}
                  </small>
                </span>
                <span className="reqtable__dept" role="cell">{stationWide ? `${r.department} · ${r.requester}` : r.requester}</span>
                <span className={`reqtable__due ${isOverdue(r) ? 'is-overdue' : ''}`} role="cell">
                  {fmtDue(r.due)}
                  {isOverdue(r) && <small>Overdue</small>}
                </span>
                <span role="cell">
                  <span className={`status status--${r.status}`}>{REQUEST_STATUS[r.status]}</span>
                </span>
              </button>
            ))}
          </div>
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
          onClose={() => go({})}
        />
      )}
      {selectedReq && (
        <MyRequestDetail key={selectedReq.id} request={selectedReq} documents={documents} onClose={() => go({})} />
      )}

      {!stationWide && params.get('new') === 'upload' && (
        <UploadDocumentModal department={mine} docTypes={docTypes} onUpload={upload} onClose={() => go({})} />
      )}
      {!stationWide && params.get('new') === 'request' && (
        <RequestDocumentModal
          department={mine}
          requester={displayName(account)}
          onCreate={request}
          onClose={() => go({})}
        />
      )}
    </main>
  )
}
