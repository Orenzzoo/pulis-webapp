import { useContext, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilePlus2, FileText, Inbox, Search, Upload } from 'lucide-react'
import DocumentDetail from '../../components/DocumentDetail.jsx'
import UploadDocumentModal from '../../components/UploadDocumentModal.jsx'
import { WorkspaceShellContext } from '../../components/workspaceShellContext.js'
import MyRequestDetail from './components/MyRequestDetail.jsx'
import RequestDocumentModal from './components/RequestDocumentModal.jsx'
import WorkspaceDeptDocuments from './components/WorkspaceDeptDocuments.jsx'
import { useRecords } from '../../records/useRecords.js'
import { useSession } from '../../session/useSession.js'
import { displayName } from '../../utils/account.js'
import { fmtAgo, fmtDue, isOverdue } from '../../utils/date.js'
import { DOC_STATUS, DOC_TABS, matchesDocSearch } from '../../utils/documents.js'
import { isOpen, matchesSearch, REQUEST_STATUS, REQUEST_TABS } from '../../utils/requests.js'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import './DeptDocuments.css'

// Documents page for every department role (Operations, PCR, …). It shows the workspace view only
// inside a workspace shell with layout=workspace; PCR has no shell yet, so it stays Classic.
export default function DeptDocumentsPage() {
  const shell = useContext(WorkspaceShellContext)
  const [params] = useSearchParams()
  const workspace = Boolean(shell) && usesWorkspace(params)
  return workspace ? <WorkspaceDeptDocuments /> : <ClassicDeptDocuments />
}

// Classic page: upload your own files and follow Admin's review, and request documents from the
// Admin Dept, all in one place.
function ClassicDeptDocuments() {
  const { documents, requests, docTypes, addDocument, createRequest } = useRecords()
  const { account } = useSession()
  const mine = account.department
  const [params, setParams] = useSearchParams()
  const [docTab, setDocTab] = useState('all')
  const [reqTab, setReqTab] = useState('all')
  const [query, setQuery] = useState('')

  const view = params.get('view') === 'requests' ? 'requests' : 'uploads'
  const go = (next) => setParams({ ...(view === 'requests' && { view }), ...next })

  const typeLabel = (id) => docTypes.find((t) => t.id === id)?.label ?? id
  const ourDocs = documents.filter((d) => d.department === mine)
  const ourRequests = requests.filter((r) => r.department === mine)

  const selectedDoc = view === 'uploads' && ourDocs.find((d) => d.id === params.get('id'))
  const selectedReq = view === 'requests' && ourRequests.find((r) => r.id === params.get('id'))

  const docsFound = ourDocs.filter((d) => matchesDocSearch(d, query))
  const docCount = (id) => (id === 'all' ? docsFound.length : docsFound.filter((d) => d.status === id).length)
  const docsShown = docsFound
    .filter((d) => docTab === 'all' || d.status === docTab)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))

  const reqsFound = ourRequests.filter((r) => matchesSearch(r, query))
  const reqCount = (id) => (id === 'all' ? reqsFound.length : reqsFound.filter((r) => r.status === id).length)
  // Open requests first (soonest needed), then closed ones (most recent first).
  const reqsShown = reqsFound
    .filter((r) => reqTab === 'all' || r.status === reqTab)
    .sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
      return isOpen(a) ? new Date(a.due) - new Date(b.due) : new Date(b.createdAt) - new Date(a.createdAt)
    })

  function upload(fields, file) {
    const doc = addDocument(fields, file)
    setDocTab('all')
    setParams({ id: doc.id })
  }

  function request(fields) {
    const req = createRequest(fields, { note: 'Sent request' })
    setReqTab('all')
    setParams({ view: 'requests', id: req.id })
  }

  const hasDetail = selectedDoc || selectedReq

  return (
    <main className={`requests documents ${hasDetail ? 'has-detail' : ''}`}>
      <header className="page-head requests__head">
        <div>
          <h1>Documents</h1>
          <p>Upload {mine}'s files for Admin to review, and request documents you need from the Admin Dept.</p>
        </div>
        <div className="page-head__actions">
          <button className="btn btn--ghost" onClick={() => go({ new: 'request' })}>
            <FilePlus2 size={16} /> Request a document
          </button>
          <button className="btn btn--primary" onClick={() => go({ new: 'upload' })}>
            <Upload size={16} /> Upload
          </button>
        </div>
      </header>

      <nav className="viewtabs documents__tabs" aria-label="Documents sections">
        <button className={view === 'uploads' ? 'is-active' : ''} onClick={() => setParams({})}>
          <FileText size={16} /> Our uploads <span>{ourDocs.length}</span>
        </button>
        <button className={view === 'requests' ? 'is-active' : ''} onClick={() => setParams({ view: 'requests' })}>
          <Inbox size={16} /> Our requests <span>{ourRequests.filter(isOpen).length} open</span>
        </button>
      </nav>

      <section className="card requests__main">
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
                  <small>{d.refNo || d.id} · {typeLabel(d.type)}</small>
                </span>
                <span className="reqtable__dept" role="cell">{d.uploadedBy}</span>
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
                <span className="reqtable__dept" role="cell">{r.requester}</span>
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
      </section>

      {selectedDoc && (
        <DocumentDetail key={selectedDoc.id} doc={selectedDoc} typeLabel={typeLabel(selectedDoc.type)} onClose={() => go({})} />
      )}
      {selectedReq && (
        <MyRequestDetail key={selectedReq.id} request={selectedReq} documents={documents} onClose={() => go({})} />
      )}

      {params.get('new') === 'upload' && (
        <UploadDocumentModal department={mine} docTypes={docTypes} onUpload={upload} onClose={() => go({})} />
      )}
      {params.get('new') === 'request' && (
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
