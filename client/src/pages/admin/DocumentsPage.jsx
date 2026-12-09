import { lazy, useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilePen, FileText, Inbox, Plus, Search, Stamp, Upload } from 'lucide-react'
import ApprovalsTable from '../../components/ApprovalsTable.jsx'
import DocumentDetail from '../../components/DocumentDetail.jsx'
import LazyModal from '../../components/LazyModal.jsx'
import FormsView from './components/FormsView.jsx'
import RequestsView from './components/RequestsView.jsx'
import UploadDocumentModal from '../../components/UploadDocumentModal.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { fmtAgo } from '../../utils/date.js'
import { DOC_STATUS, DOC_TABS, matchesDocSearch } from '../../utils/documents.js'
import { isOpen } from '../../utils/requests.js'
import { routeProgress, waitingFor } from '../../utils/routes.js'
import './Requests.css' // shared toolbar, table, status pill and detail panel styles
import './Documents.css'

const FormFillModal = lazy(() => import('./components/FormFillModal.jsx'))

const MINE = '__mine'
const OTHERS = '__others'

export default function DocumentsPage() {
  const store = useAdminStore()
  const { documents, requests, docTypes, departments, formTemplates, formCategories, department } = store
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [scope, setScope] = useState('')
  const [query, setQuery] = useState('')

  // Four tabs: all documents, documents waiting at Admin's stop on a path, requests from
  // departments, and fillable forms.
  const view = ['forms', 'requests', 'approvals'].includes(params.get('view')) ? params.get('view') : 'documents'
  const selectedId = params.get('id')
  const selected = ['documents', 'approvals'].includes(view) && documents.find((d) => d.id === selectedId)
  const selectedRequest = view === 'requests' && requests.some((r) => r.id === selectedId)
  const uploading = params.get('upload') === '1'
  const template = formTemplates.find((t) => t.id === params.get('form'))

  const typeMap = useMemo(() => new Map(docTypes.map((t) => [t.id, t.label])), [docTypes])
  const typeLabel = useCallback((id) => typeMap.get(id) ?? id, [typeMap])
  const mine = department
  const waiting = useMemo(() => waitingFor(documents, mine), [documents, mine])
  const openRequestsCount = useMemo(() => requests.filter(isOpen).length, [requests])

  const { counts, shown } = useMemo(() => {
    const countsByStatus = { all: 0 }
    const filtered = []
    for (const d of documents) {
      const inScope =
        !scope || (scope === MINE ? d.department === mine : scope === OTHERS ? d.department !== mine : d.department === scope)
      if (!inScope || !matchesDocSearch(d, query)) continue
      countsByStatus.all += 1
      countsByStatus[d.status] = (countsByStatus[d.status] ?? 0) + 1
      if (tab === 'all' || d.status === tab) filtered.push(d)
    }
    filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    return { counts: countsByStatus, shown: filtered }
  }, [documents, scope, mine, query, tab])
  const count = (id) => counts[id] ?? 0

  const go = (next) => setParams(next)

  async function upload(fields, file) {
    const doc = await store.addDocument(fields, file)
    setTab('all')
    go(doc?.id ? { id: doc.id } : {})
  }

  return (
    <main className={`requests documents ${selected || selectedRequest ? 'has-detail' : ''}`}>
      <header className="page-head requests__head">
        <div>
          <h1>Documents</h1>
          <p>Review what departments upload, handle their document requests, and fill out station forms.</p>
        </div>
        <div className="page-head__actions">
          <button className="btn btn--ghost" onClick={() => go({ view: 'requests', new: '1' })}>
            <Plus size={16} /> Log request
          </button>
          <button className="btn btn--ghost" onClick={() => go({ view: 'forms' })}>
            <FilePen size={16} /> Fill a form
          </button>
          <button className="btn btn--primary" onClick={() => go({ ...(view !== 'documents' && { view }), upload: '1' })}>
            <Upload size={16} /> Upload
          </button>
        </div>
      </header>

      <nav className="viewtabs documents__tabs" aria-label="Documents sections">
        <button className={view === 'documents' ? 'is-active' : ''} onClick={() => go({})}>
          <FileText size={16} /> All documents <span>{documents.length}</span>
        </button>
        <button className={view === 'approvals' ? 'is-active' : ''} onClick={() => go({ view: 'approvals' })}>
          <Stamp size={16} /> For our approval <span className={waiting.length ? 'is-alert' : ''}>{waiting.length}</span>
        </button>
        <button className={view === 'requests' ? 'is-active' : ''} onClick={() => go({ view: 'requests' })}>
          <Inbox size={16} /> Requests <span>{openRequestsCount} open</span>
        </button>
        <button className={view === 'forms' ? 'is-active' : ''} onClick={() => go({ view: 'forms' })}>
          <FilePen size={16} /> Forms <span>{formTemplates.length}</span>
        </button>
      </nav>

      {view === 'requests' && <RequestsView />}

      {view === 'approvals' && (
        <section className="card requests__main">
          <ApprovalsTable
            documents={waiting}
            selectedId={selected?.id}
            typeLabel={typeLabel}
            onSelect={(d) => go({ view: 'approvals', id: d.id })}
          />
        </section>
      )}

      {view === 'documents' && (
        <section className="card requests__main">
          <div className="toolbar">
            <nav className="segmented" aria-label="Filter by status">
              {DOC_TABS.map((t) => (
                <button key={t.id} className={tab === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
                  {t.label}
                  <span>{count(t.id)}</span>
                </button>
              ))}
            </nav>
            <div className="toolbar__filters">
              <select className="select" value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Department">
                <option value="">All departments</option>
                <option value={MINE}>Mine ({mine})</option>
                <option value={OTHERS}>Other departments</option>
                <optgroup label="Department">
                  {departments.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </optgroup>
              </select>
              <label className="search">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, ref no., department"
                  aria-label="Search documents"
                />
              </label>
            </div>
          </div>

          {shown.length === 0 ? (
            <div className="empty">
              <FileText size={28} />
              <p>No documents match.</p>
            </div>
          ) : (
            <div className="reqtable" role="table" aria-label="Documents">
              <div className="reqtable__head" role="row">
                <span role="columnheader">Document</span>
                <span role="columnheader">Department</span>
                <span role="columnheader">Updated</span>
                <span role="columnheader">Status</span>
              </div>
              {shown.map((d) => (
                <button
                  key={d.id}
                  role="row"
                  className={`reqtable__row ${d.id === selectedId ? 'is-selected' : ''}`}
                  onClick={() => go({ id: d.id })}
                >
                  <span className="reqtable__main" role="cell">
                    <strong>{d.title}</strong>
                    <small>
                      {d.refNo || d.id} · {typeLabel(d.type)}
                      {d.route && ` · ${routeProgress(d)}`}
                    </small>
                  </span>
                  <span className="reqtable__dept" role="cell">
                    {d.department}
                    <small>
                      {d.uploadedBy}
                      {d.department === mine && <span className="tag tag--info">Yours</span>}
                    </small>
                  </span>
                  <span className="reqtable__due" role="cell">
                    {fmtAgo(d.updatedAt)}
                  </span>
                  <span role="cell">
                    <span className={`status status--${d.status}`}>{DOC_STATUS[d.status]}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {view === 'forms' && (
        <FormsView
          templates={formTemplates}
          categories={formCategories}
          typeLabel={typeLabel}
          onOpen={(id) => go({ view: 'forms', form: id })}
        />
      )}

      {selected && (
        <DocumentDetail
          key={selected.id}
          doc={selected}
          typeLabel={typeLabel(selected.type)}
          onAdvance={() => store.advanceDocument(selected.id)}
          onDecline={(reason) => store.declineDocument(selected.id, reason)}
          mine={mine}
          routeActions={{
            onApprove: () => store.approveStop(selected.id),
            onReturn: (reason) => store.returnDocument(selected.id, reason),
            onResend: () => store.resendDocument(selected.id),
            onPrinted: () => store.markPrinted(selected.id),
          }}
          onClose={() => go(view === 'approvals' ? { view } : {})}
        />
      )}

      {uploading && (
        <UploadDocumentModal
          department={mine}
          docTypes={docTypes}
          onUpload={upload}
          onClose={() => go(view === 'documents' ? {} : { view })}
        />
      )}

      {template && (
        <LazyModal onClose={() => go({ view: 'forms' })}>
          <FormFillModal
            key={template.id}
            template={template}
            onSave={upload}
            onClose={() => go({ view: 'forms' })}
          />
        </LazyModal>
      )}
    </main>
  )
}
