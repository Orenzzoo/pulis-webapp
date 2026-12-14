import { lazy, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { FilePen, FileText, Stamp, Upload } from 'lucide-react'
import { uploadMessage, waitingQueue } from '../department/utils/records.js'
import DocumentDetail from '../../components/DocumentDetail.jsx'
import LazyModal from '../../components/LazyModal.jsx'
import UploadDocumentModal from '../../components/UploadDocumentModal.jsx'
import WorkspacePage, { WorkspaceSearch } from '../../components/WorkspacePage.jsx'
import WorkspaceDocumentLibrary from './components/WorkspaceDocumentLibrary.jsx'
import WorkspaceTemplates from './components/WorkspaceTemplates.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { matchesDocSearch } from '../../utils/documents.js'
import { waitingFor } from '../../utils/routes.js'
import { workspaceDestination, workspaceSearch, usesWorkspace } from '../../utils/workspaceNavigation.js'
import './Requests.css' // shared toolbar, table, status pill and detail panel styles
import './Documents.css'

// Same as Classic: the form editor and its definitions load only when a form is opened.
const FormFillModal = lazy(() => import('./components/FormFillModal.jsx'))

const MINE = '__mine'
const OTHERS = '__others'

export default function WorkspaceDocumentsPage() {
  const store = useAdminStore()
  const { documents, docTypes, departments, formTemplates, department } = store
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
  const uploading = params.get('upload') === '1'
  const template = formTemplates.find((t) => t.id === params.get('form'))

  const typeLabel = (id) => docTypes.find((t) => t.id === id)?.label ?? id
  const mine = department
  const waiting = waitingFor(documents, mine)
  const queue = waitingQueue(documents, mine)

  const inScope = (d) =>
    !scope || (scope === MINE ? d.department === mine : scope === OTHERS ? d.department !== mine : d.department === scope)
  const scoped = documents.filter((d) => inScope(d) && matchesDocSearch(d, query))
  const count = (id) => (id === 'all' ? scoped.length : scoped.filter((d) => d.status === id).length)
  const shown = scoped
    .filter((d) => tab === 'all' || d.status === tab)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))

  const go = (next) => setParams(workspaceSearch(next, workspace))

  async function upload(fields, file, message) {
    const doc = await store.addDocument(fields, file, fields.path?.length ? undefined : { status: 'released', note: 'Uploaded and filed' })
    // A routed upload is sent along its path, so say so instead of "uploaded".
    if (workspace) setUploadNotice({ id: doc.id, message: doc.status === 'on_route' ? uploadMessage(doc) : message ?? 'Document uploaded.' })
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
        onSignOff: (file) => store.signOff(selected.id, file),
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
        <LazyModal onClose={() => go({ view: 'forms' })}>
          <FormFillModal
            key={template.id}
            template={template}
            onSave={(fields, file) => upload(fields, file, 'PDF saved to Documents.')}
            onClose={() => go({ view: 'forms' })}
            workspace={workspace}
          />
        </LazyModal>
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
        feedback={selected && selected.id === uploadNotice?.id && ['in_review', 'on_route'].includes(selected.status) ? uploadNotice.message : ''}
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
          {view === 'documents' || view === 'approvals' ? (
            <WorkspaceDocumentLibrary
              approvals={view === 'approvals'}
              shown={view === 'approvals' ? queue : shown}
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
              onSelect={(id) => go({ ...(view === 'approvals' && { view }), ...(id && { id }) })}
            >
              {detail}
            </WorkspaceDocumentLibrary>
          ) : (
            <WorkspaceTemplates templates={formTemplates} typeLabel={typeLabel} onChoose={(form) => go({ view: 'forms', form })} />
          )}
        </div>
        {dialogs}
      </WorkspacePage>
    )
  }

  return null
}
