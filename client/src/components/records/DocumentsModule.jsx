import { lazy, useCallback, useMemo, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { CheckCircle2, FilePen, FileText, Send, Upload } from 'lucide-react'
import DocumentDetail from '../DocumentDetail.jsx'
import LazyModal from '../LazyModal.jsx'
import UploadDocumentModal from '../UploadDocumentModal.jsx'
import FormsView from '../../pages/admin/components/FormsView.jsx'
import RecordLayout from './RecordLayout.jsx'
import { EmptyList, NewSinceBanner, PageHead, RecordToolbar, SectionTabs } from './RecordParts.jsx'
import { DocumentRows } from './RecordRows.jsx'
import { useActivity, useSeenWhileOpen } from '../../records/useActivity.js'
import { useRecords } from '../../records/useRecords.js'
import { useSession } from '../../session/useSession.js'
import { docOrigin } from '../../utils/activity.js'
import { DOC_TABS } from '../../utils/documents.js'
import {
  approvalQueue, arrivedAt, documentLists, documentSection, filterDocuments, legacyRequestsTarget, MINE, OTHERS,
  selectableDocument, uploadFeedback,
} from '../../utils/recordViews.js'
import '../../pages/admin/Requests.css'
import '../../pages/admin/Documents.css'

const FormFillModal = lazy(() => import('../../pages/admin/components/FormFillModal.jsx'))
// Only the Chief issues memos: load the dialog and its form filler when it opens.
const IssueDocumentModal = lazy(() => import('../../pages/chief/components/IssueDocumentModal.jsx'))

const LABELS = {
  admin: { documents: 'All documents', approvals: 'For our approval', forms: 'Forms' },
  department: { uploads: 'Our uploads', received: 'Received', approvals: 'For our approval' },
  chief: { documents: 'All documents', issued: 'Memos and orders', approvals: 'For your signature' },
}

const INTRO = {
  admin: 'Review what departments upload, approve what reaches Admin on a path, and fill out station forms.',
  department: 'Upload your files for review or along a path, see what other departments sent you, and approve what reaches you.',
  chief: "Every department's documents and where each one stands. Sign off what's sent to you and issue memos or orders.",
}

const EMPTY = {
  documents: 'No documents yet.',
  uploads: 'Nothing uploaded yet.',
  received: 'Nothing received from other departments yet.',
  issued: 'No memos or orders issued yet.',
}

// Concept B Documents for every role. `kind` is 'admin', 'department' or 'chief'; `admin` is the
// Admin store (forms and the review steps). Requests have their own page now: old
// ?view=requests / ?view=asked links redirect there with the same record.
export default function DocumentsModule({ kind, admin = null }) {
  const records = useRecords()
  const { documents, requests, departments, docTypes } = records
  const { account } = useSession()
  const mine = account.department
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState('all')
  const [scope, setScope] = useState('')
  const [query, setQuery] = useState('')
  const [feedback, setFeedback] = useState('')
  const { fresh, newFor, markSeen } = useActivity()

  const section = documentSection(kind, params.get('view'))
  const lists = useMemo(() => documentLists(kind, { documents, requests, mine }), [kind, documents, requests, mine])
  const selected = selectableDocument(section, lists, documents, params.get('id'), mine)
  useSeenWhileOpen(selected)

  const typeMap = useMemo(() => new Map(docTypes.map((t) => [t.id, t.label])), [docTypes])
  const typeLabel = useCallback((id) => typeMap.get(id) ?? id, [typeMap])
  const list = useMemo(() => (section === 'forms' ? [] : lists[section]), [section, lists])
  const { counts, shown } = useMemo(
    () => (section === 'approvals'
      ? { counts: {}, shown: approvalQueue(list) }
      : filterDocuments(list, { status, scope: kind === 'admin' ? scope : '', query, mine })),
    [section, list, status, scope, kind, query, mine],
  )
  const freshDocs = fresh.filter((f) => f.kind === 'document')
  const freshIn = (items) => items.filter(newFor).length

  const go = useCallback((next = {}, view = section) => {
    setParams({ ...(view !== documentSection(kind, '') && { view }), ...next })
  }, [kind, section, setParams])
  const close = useCallback(() => go(), [go])

  const legacy = legacyRequestsTarget(kind, location)
  if (legacy) return <Navigate to={legacy} replace />

  function openSection(view) {
    setStatus('all')
    setFeedback('')
    go({}, view)
  }

  // Admin files its own uploads and forms as released (nobody above Admin reviews them); one sent
  // along a path still goes through each stop. Departments' uploads start in Admin's review.
  async function upload(fields, file) {
    const routed = fields.path?.length > 0
    const doc = kind === 'admin'
      ? await records.addDocument(fields, file, routed ? undefined : { status: 'released', note: 'Uploaded and filed' })
      : await records.addDocument(fields, file)
    setStatus('all')
    setQuery('')
    setFeedback(uploadFeedback(kind, routed))
    go(doc?.id ? { id: doc.id } : {}, documentSection(kind, ''))
  }

  async function issue(fields, file, to) {
    const doc = await records.issueDocument(fields, file, to)
    setStatus('all')
    setFeedback('Memo or order issued.')
    go(doc?.id ? { id: doc.id } : {}, 'issued')
  }

  const id = selected?.id
  const inspector = selected && (
    <DocumentDetail
      key={selected.id}
      doc={selected}
      typeLabel={typeLabel(selected.type)}
      mine={mine}
      onAdvance={kind === 'admin' ? () => admin.advanceDocument(id) : undefined}
      onDecline={kind === 'admin' ? (reason) => admin.declineDocument(id, reason) : undefined}
      routeActions={{
        onApprove: () => records.approveStop(id),
        // Only the Chief signs off; Admin's page never offered it.
        ...(kind !== 'admin' && { onSignOff: (file) => records.signOff(id, file) }),
        onReturn: (reason) => records.returnDocument(id, reason),
        onResend: () => records.resendDocument(id),
        onPrinted: () => records.markPrinted(id),
      }}
      onAcknowledge={() => records.acknowledgeDocument(id)}
      onClose={close}
    />
  )

  const sections = Object.entries(LABELS[kind]).map(([view, label]) => ({
    id: view,
    label,
    count: view === 'forms' ? admin.formTemplates.length : lists[view].length,
    alert: view === 'approvals' && lists.approvals.length > 0,
    fresh: view === 'approvals' || view === 'forms' ? 0 : freshIn(lists[view]),
  }))

  const head = (
    <PageHead title="Documents" intro={INTRO[kind]}>
      {kind === 'chief' ? (
        <button type="button" className="btn btn--primary" onClick={() => go({ new: 'issue' })}>
          <Send size={16} aria-hidden="true" /> Issue memo or order
        </button>
      ) : (
        <>
          {kind === 'admin' && section !== 'forms' && (
            <button type="button" className="btn btn--ghost" onClick={() => openSection('forms')}>
              <FilePen size={16} aria-hidden="true" /> Fill a form
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={() => go(kind === 'admin' ? { upload: '1' } : { new: 'upload' })}>
            <Upload size={16} aria-hidden="true" /> Upload
          </button>
        </>
      )}
    </PageHead>
  )

  const banner = (
    <>
      <NewSinceBanner count={freshDocs.length} onMarkAll={() => markSeen(freshDocs.map((f) => f.id))} />
      {feedback && <p className="recmod__feedback" role="status">{feedback}</p>}
    </>
  )

  const template = admin?.formTemplates.find((t) => t.id === params.get('form'))
  const uploading = kind === 'admin' ? params.get('upload') === '1' : kind === 'department' && params.get('new') === 'upload'

  return (
    <>
      <RecordLayout
        head={head}
        banner={banner}
        inspector={inspector}
        selectedId={id ?? null}
        onClose={close}
        listLabel={LABELS[kind][section]}
        empty={<><strong>No document selected</strong>Pick one from the list to see its file, progress and next step.</>}
      >
        <SectionTabs label="Documents sections" active={section} onChange={openSection} tabs={sections} />
        {section === 'forms' ? (
          <FormsView templates={admin.formTemplates} categories={admin.formCategories} typeLabel={typeLabel} onOpen={(form) => go({ form })} />
        ) : (
          <>
            {section !== 'approvals' && (
              <RecordToolbar
                filters={DOC_TABS}
                active={status}
                counts={counts}
                onFilter={setStatus}
                query={query}
                onQuery={setQuery}
                placeholder="Search title, ref no. or department"
                searchLabel="Search documents"
              >
                {kind === 'admin' && (
                  <select className="select recmod__scope" value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Department">
                    <option value="">All departments</option>
                    <option value={MINE}>Mine ({mine})</option>
                    <option value={OTHERS}>Other departments</option>
                    <optgroup label="Department">
                      {departments.map((d) => <option key={d}>{d}</option>)}
                    </optgroup>
                  </select>
                )}
              </RecordToolbar>
            )}
            {shown.length === 0 ? (
              section === 'approvals'
                ? <EmptyList Icon={CheckCircle2}>Nothing is waiting for your {kind === 'chief' ? 'signature' : 'approval'}.</EmptyList>
                : <EmptyList Icon={FileText}>{list.length ? 'No documents match.' : EMPTY[section]}</EmptyList>
            ) : (
              <DocumentRows
                documents={shown}
                selectedId={id}
                typeLabel={typeLabel}
                origin={(d) => docOrigin(d, mine, requests)}
                newFor={newFor}
                waitingSince={section === 'approvals' ? arrivedAt : undefined}
                label={LABELS[kind][section]}
                onSelect={(d) => {
                  setFeedback('')
                  go({ id: d.id })
                }}
              />
            )}
          </>
        )}
      </RecordLayout>

      {uploading && <UploadDocumentModal department={mine} docTypes={docTypes} onUpload={upload} onClose={close} />}
      {kind === 'chief' && params.get('new') === 'issue' && (
        <LazyModal onClose={close}>
          <IssueDocumentModal departments={departments} docTypes={docTypes} onIssue={issue} onClose={close} />
        </LazyModal>
      )}
      {template && (
        <LazyModal onClose={() => go({}, 'forms')}>
          <FormFillModal key={template.id} template={template} onSave={upload} onClose={() => go({}, 'forms')} />
        </LazyModal>
      )}
    </>
  )
}
