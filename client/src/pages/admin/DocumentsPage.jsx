import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { FilePen, FileText, Inbox, Plus, Search, Stamp, Upload } from 'lucide-react'
import ApprovalsTable from '../../components/ApprovalsTable.jsx'
import DocumentDetail from '../../components/DocumentDetail.jsx'
import FormFillModal from './components/FormFillModal.jsx'
import RequestsView from './components/RequestsView.jsx'
import UploadDocumentModal from '../../components/UploadDocumentModal.jsx'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import WorkspacePage, { WorkspaceSearch } from '../../components/WorkspacePage.jsx'
import WorkspaceDocumentLibrary from './components/WorkspaceDocumentLibrary.jsx'
import WorkspaceTemplates from './components/WorkspaceTemplates.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { fmtAgo } from '../../utils/date.js'
import { DOC_STATUS, DOC_TABS, matchesDocSearch } from '../../utils/documents.js'
import { isOpen } from '../../utils/requests.js'
import { routeProgress, waitingFor } from '../../utils/routes.js'
import { workspaceDestination, workspaceSearch, usesWorkspace } from '../../utils/workspaceNavigation.js'
import './Requests.css' // shared toolbar, table, status pill and detail panel styles
import './Documents.css'

const MINE = '__mine'
const OTHERS = '__others'

export default function DocumentsPage() {
  const store = useAdminStore()
  const { documents, requests, docTypes, departments, formTemplates, formCategories, department } = store
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [scope, setScope] = useState('')
  const [query, setQuery] = useState('')
  const [uploadNotice, setUploadNotice] = useState(null)

  const workspace = usesWorkspace(params)
  // Four tabs: all documents, documents waiting at Admin's stop on a path, requests from
  // departments, and fillable forms.
  const view = ['forms', 'requests', 'approvals'].includes(params.get('view')) ? params.get('view') : 'documents'
  const selectedId = params.get('id')
  const selected = ['documents', 'approvals'].includes(view) && documents.find((d) => d.id === selectedId)
  const selectedRequest = view === 'requests' && requests.some((r) => r.id === selectedId)
  const uploading = params.get('upload') === '1'
  const template = formTemplates.find((t) => t.id === params.get('form'))

  const typeLabel = (id) => docTypes.find((t) => t.id === id)?.label ?? id
  const mine = department
  const waiting = waitingFor(documents, mine)

  const inScope = (d) =>
    !scope || (scope === MINE ? d.department === mine : scope === OTHERS ? d.department !== mine : d.department === scope)
  const scoped = documents.filter((d) => inScope(d) && matchesDocSearch(d, query))
  const count = (id) => (id === 'all' ? scoped.length : scoped.filter((d) => d.status === id).length)
  const shown = scoped
    .filter((d) => tab === 'all' || d.status === tab)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))

  const go = (next) => setParams(workspaceSearch(next, workspace))

  function upload(fields, file, message = 'Demo document uploaded.') {
    const doc = store.addDocument(fields, file)
    if (workspace) setUploadNotice({ id: doc.id, message })
    setTab('all')
    go({ id: doc.id })
  }

  function resetFilters() {
    setQuery('')
    setScope('')
    setTab('all')
  }

  const uploadAction = (
    <button className={`btn btn--primary${workspace ? ' workspace-toolbar-action' : ''}`} title={workspace ? 'Upload document' : undefined} onClick={() => go({
      ...(view !== 'documents' && { view }),
      ...(workspace && selectedId && { id: selectedId }),
      upload: '1',
    })}>
      <Upload size={16} aria-hidden="true" /> {workspace ? <span>Upload document</span> : 'Upload'}
    </button>
  )
  const departmentOptions = (
    <>
      <option value="">All departments</option>
      <option value={MINE}>Mine ({mine})</option>
      <option value={OTHERS}>Other departments</option>
      <optgroup label="Department">
        {departments.map((d) => <option key={d}>{d}</option>)}
      </optgroup>
    </>
  )
  const detail = selected && (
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
      workspace={workspace}
    />
  )
  const dialogs = (
    <>
      {uploading && (
        <UploadDocumentModal
          department={mine}
          docTypes={docTypes}
          onUpload={upload}
          onClose={() => go(view !== 'documents' ? { view } : workspace && selectedId ? { id: selectedId } : {})}
          workspace={workspace}
        />
      )}
      {template && (
        <FormFillModal
          key={template.id}
          template={template}
          onSave={(fields, file) => upload(fields, file, 'Demo PDF saved to Documents.')}
          onClose={() => go({ view: 'forms' })}
          workspace={workspace}
        />
      )}
    </>
  )

  if (workspace) {
    // The workspace view gives requests their own page.
    if (view === 'requests') {
      const next = Object.fromEntries(params)
      delete next.view
      return <Navigate to={workspaceDestination('/admin/requests', true, next)} replace />
    }
    return (
      <WorkspacePage
        title={view === 'forms' ? 'Forms' : 'Documents'}
        search={view === 'documents' && <WorkspaceSearch label="Search documents" value={query} onChange={setQuery} />}
        searchActive={Boolean(query)}
        hideSearchOnMobile={Boolean(selected)}
        actions={uploadAction}
        footer={view === 'documents' && <span>{shown.length} {shown.length === 1 ? 'document' : 'documents'}</span>}
        feedback={selected && selected.id === uploadNotice?.id && selected.status === 'in_review' ? uploadNotice.message : ''}
      >
        <div className="workspace-documents">
          <nav className="document-view-nav" aria-label="Documents sections">
            <Link to={{ search: workspaceSearch({}, true).toString() }} aria-current={view === 'documents' ? 'page' : undefined}>
              <FileText size={16} aria-hidden="true" /> Library
            </Link>
            <Link to={{ search: workspaceSearch({ view: 'approvals' }, true).toString() }} aria-current={view === 'approvals' ? 'page' : undefined}>
              <Stamp size={16} aria-hidden="true" /> For our approval{waiting.length > 0 && ` (${waiting.length})`}
            </Link>
            <Link to={{ search: workspaceSearch({ view: 'forms' }, true).toString() }} aria-current={view === 'forms' ? 'page' : undefined}>
              <FilePen size={16} aria-hidden="true" /> Form templates
            </Link>
          </nav>
          {view === 'documents' ? (
            <WorkspaceDocumentLibrary
              shown={shown}
              selected={selected}
              selectedId={selectedId}
              focusSelection={Boolean(selected && selected.id === uploadNotice?.id)}
              tab={tab}
              onTab={setTab}
              count={count}
              scope={scope}
              onScope={setScope}
              departmentOptions={departmentOptions}
              query={query}
              onReset={resetFilters}
              department={department}
              typeLabel={typeLabel}
              onSelect={(id) => go(id ? { id } : {})}
            >
              {detail}
            </WorkspaceDocumentLibrary>
          ) : view === 'approvals' ? (
            // Minimal for now: the same table and detail as Classic, until the workspace
            // approvals section is built.
            <section className="card requests__main">
              <ApprovalsTable
                documents={waiting}
                selectedId={selected?.id}
                typeLabel={typeLabel}
                onSelect={(d) => go({ view: 'approvals', id: d.id })}
              />
              {detail}
            </section>
          ) : (
            <WorkspaceTemplates templates={formTemplates} typeLabel={typeLabel} onChoose={(form) => go({ view: 'forms', form })} />
          )}
        </div>
        {dialogs}
      </WorkspacePage>
    )
  }

  return (
    <main className={`requests documents ${selected || selectedRequest ? 'has-detail' : ''}`}>
      <header className="page-head requests__head">
        <div>
          <h1>Documents</h1>
          <p>Review what departments upload, handle their document requests, and fill out station forms.</p>
        </div>
        <div className="page-head__actions">
          <WorkspaceViewLink toWorkspace />
          <button className="btn btn--ghost" onClick={() => go({ view: 'requests', new: '1' })}>
            <Plus size={16} aria-hidden="true" /> Log request
          </button>
          <button className="btn btn--ghost" onClick={() => go({ view: 'forms' })}>
            <FilePen size={16} aria-hidden="true" /> Fill a form
          </button>
          {uploadAction}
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
          <Inbox size={16} /> Requests <span>{requests.filter(isOpen).length} open</span>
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
                {departmentOptions}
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
        <section className="requests__main formgroups" aria-label="Forms">
          {formCategories.map((category) => (
            <div key={category} className="formgroup">
              <h2 className="formgroup__title">{category}</h2>
              <div className="formgrid">
                {formTemplates.filter((t) => t.category === category).map((t) => (
                  <article key={t.id} className="card formcard">
                    <span className="formcard__icon">
                      <FilePen size={20} />
                    </span>
                    <div>
                      <h3>{t.name}</h3>
                      <p>{t.description}</p>
                      <small>{typeLabel(t.docType)} · {t.fields.filter((f) => f.type !== 'section').length} fields</small>
                    </div>
                    <button className="btn btn--primary btn--sm" onClick={() => go({ view: 'forms', form: t.id })}>
                      Fill out
                    </button>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {detail}
      {dialogs}
    </main>
  )
}
