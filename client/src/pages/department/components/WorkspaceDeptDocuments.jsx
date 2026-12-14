import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FileText, FilePlus2, Inbox, Stamp, Upload } from 'lucide-react'
import DocumentDetail from '../../../components/DocumentDetail.jsx'
import UploadDocumentModal from '../../../components/UploadDocumentModal.jsx'
import WorkspacePage, { WorkspaceSearch } from '../../../components/WorkspacePage.jsx'
import { useRecords } from '../../../records/useRecords.js'
import { useSession } from '../../../session/useSession.js'
import { displayName } from '../../../utils/account.js'
import { DOC_TABS, matchesDocSearch } from '../../../utils/documents.js'
import { matchesSearch, REQUEST_TABS } from '../../../utils/requests.js'
import {
  mergeParams, ownDocuments, ownRequests, selectableApproval, selectableRequest, selectableUpload, statusCount,
  uploadMessage, visibleDocs, visibleRequests, waitingQueue,
} from '../utils/records.js'
import MyRequestDetail from '../../../components/MyRequestDetail.jsx'
import RequestDocumentModal from '../../../components/RequestDocumentModal.jsx'
import WorkspaceDeptList from './WorkspaceDeptList.jsx'
import '../../admin/WorkspaceDocuments.css'
import '../WorkspaceDeptDocuments.css'

// Workspace version of the department Documents page. Filters and search are local state; the URL
// holds the section (view), the selected record (id) and an open dialog (new=upload|request).
export default function WorkspaceDeptDocuments() {
  const {
    documents, departments, requests, docTypes, addDocument, createRequest, approveStop, signOff, returnDocument, resendDocument, markPrinted,
  } = useRecords()
  const { account } = useSession()
  const mine = account.department
  const [params, setParams] = useSearchParams()
  const [docTab, setDocTab] = useState('all')
  const [reqTab, setReqTab] = useState('all')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState(null)
  const heading = useRef(null)
  const opener = useRef(null)
  const submitted = useRef(false)
  const wasOpen = useRef(false)

  const view = params.get('view')
  const section = ['requests', 'approvals'].includes(view) ? view : 'uploads'
  const uploads = section === 'uploads'
  const approvals = section === 'approvals'
  const requestsView = section === 'requests'
  const id = params.get('id')
  const dialog = params.get('new')

  // Records come only from this department's own lists or its path, never from the global ones, so
  // another department's id can't open anything here (see utils/records.js).
  const ourDocs = ownDocuments(documents, mine)
  const ourRequests = ownRequests(requests, mine)
  const waiting = waitingQueue(documents, mine)
  const selected = approvals ? selectableApproval(documents, mine, id)
    : uploads ? selectableUpload(documents, mine, id) : selectableRequest(requests, mine, id)
  const tab = uploads ? docTab : reqTab
  const shown = approvals ? waiting.filter((d) => matchesDocSearch(d, query))
    : uploads ? visibleDocs(ourDocs, query, docTab) : visibleRequests(ourRequests, query, reqTab)
  const count = (status) => uploads
    ? statusCount(ourDocs, query, matchesDocSearch, status)
    : statusCount(ourRequests, query, matchesSearch, status)
  // Same wiring as the Classic page: owners resend and mark printed, stops approve or return.
  const routeActions = selected && !requestsView ? {
    onApprove: () => approveStop(selected.id),
    onSignOff: (file) => signOff(selected.id, file),
    onReturn: (reason) => returnDocument(selected.id, reason),
    onResend: () => resendDocument(selected.id),
    onPrinted: () => markPrinted(selected.id),
  } : undefined

  const typeLabel = (typeId) => docTypes.find((t) => t.id === typeId)?.label ?? typeId
  const write = (changes, options) => setParams(mergeParams(params, changes), options)
  const select = (next) => {
    setNotice(null)
    write({ id: next })
  }
  const focusHeading = useCallback(() => heading.current?.focus(), [])
  const sectionSearch = (view) => mergeParams(params, { view, id: null, new: null }).toString()

  // Replace, so Back doesn't reopen the dialog. Focus is restored by the effect below.
  const closeDialog = () => write({ new: null }, { replace: true })

  // One place restores focus after any dismissal (Cancel, X, Escape, backdrop, Back). It runs after
  // React has removed the dialog, so the native modal no longer blocks focus. A successful submit
  // skips it because the list moves focus to the new record's inspector.
  useEffect(() => {
    if (dialog) {
      wasOpen.current = true
      return
    }
    if (!wasOpen.current) return
    wasOpen.current = false
    const trigger = opener.current
    opener.current = null
    if (submitted.current) {
      submitted.current = false
      // The list focuses the new record's inspector; if it isn't there, don't drop focus to BODY.
      if (!document.querySelector('#dept-inspector h2')) heading.current?.focus()
      return
    }
    const target = trigger?.isConnected ? trigger
      : (document.querySelector('#dept-inspector h2') ?? heading.current)
    target?.focus()
  }, [dialog])

  function openDialog(event, kind) {
    opener.current = event.currentTarget
    write({ new: kind })
  }

  // A new record switches to its section, resets filters, and replaces the dialog's history entry.
  function created(view, record, message) {
    submitted.current = true
    setDocTab('all')
    setReqTab('all')
    setQuery('')
    setNotice({ id: record.id, message })
    write({ view, id: record.id, new: null }, { replace: true })
  }

  async function upload(fields, file) {
    const doc = await addDocument(fields, file)
    created(null, doc, uploadMessage(doc))
  }

  async function request(fields) {
    created('requests', await createRequest(fields, { note: 'Sent request' }), 'Request sent.')
  }

  const uploadAction = (
    <button type="button" title="Upload document"
      className={`btn ${requestsView ? 'btn--ghost' : 'btn--primary'} workspace-toolbar-action`} onClick={(e) => openDialog(e, 'upload')}>
      <Upload size={15} strokeWidth={1.8} aria-hidden="true" /> <span>Upload document</span>
    </button>
  )
  const requestAction = (
    <button type="button" title="Request a document"
      className={`btn ${requestsView ? 'btn--primary' : 'btn--ghost'} workspace-toolbar-action`} onClick={(e) => openDialog(e, 'request')}>
      <FilePlus2 size={15} strokeWidth={1.8} aria-hidden="true" /> <span>Request a document</span>
    </button>
  )

  return (
    <WorkspacePage
      title={requestsView ? 'Document requests' : 'Documents'}
      className="dept-documents"
      headingRef={heading}
      search={<WorkspaceSearch label={approvals ? 'Search approvals' : uploads ? 'Search uploads' : 'Search requests'} value={query} onChange={setQuery} />}
      searchActive={Boolean(query.trim() || (!approvals && tab !== 'all'))}
      hideSearchOnMobile={Boolean(selected)}
      actions={requestsView ? <>{uploadAction}{requestAction}</> : <>{requestAction}{uploadAction}</>}
      footer={<span className="workspace-count">{shown.length} {approvals ? 'waiting' : uploads ? (shown.length === 1 ? 'upload' : 'uploads') : (shown.length === 1 ? 'request' : 'requests')}</span>}
      feedback={selected && selected.id === notice?.id ? notice.message : ''}
    >
      <div className="workspace-documents">
        <nav className="document-view-nav" aria-label="Documents sections">
          <Link to={{ search: sectionSearch(null) }} aria-current={uploads ? 'page' : undefined}>
            <FileText size={16} aria-hidden="true" /> Our uploads
          </Link>
          <Link to={{ search: sectionSearch('requests') }} aria-current={requestsView ? 'page' : undefined}>
            <Inbox size={16} aria-hidden="true" /> Our requests
          </Link>
          <Link to={{ search: sectionSearch('approvals') }} aria-current={approvals ? 'page' : undefined}>
            <Stamp size={16} aria-hidden="true" /> For our approval{waiting.length > 0 && ` (${waiting.length})`}
          </Link>
        </nav>
        <WorkspaceDeptList
          section={section}
          shown={shown}
          total={approvals ? waiting.length : uploads ? ourDocs.length : ourRequests.length}
          tabs={approvals ? [] : uploads ? DOC_TABS : REQUEST_TABS}
          tab={tab}
          count={count}
          onTab={uploads ? setDocTab : setReqTab}
          selected={selected}
          onSelect={select}
          typeLabel={typeLabel}
          onFocusHeading={focusHeading}
          missing={Boolean(id) && !selected}
          onClearMissing={() => {
            select(null)
            focusHeading()
          }}
        >
          {selected && !requestsView && (
            <DocumentDetail key={selected.id} doc={selected} typeLabel={typeLabel(selected.type)} mine={mine}
              routeActions={routeActions} onClose={() => select(null)} workspace />
          )}
          {selected && requestsView && (
            <MyRequestDetail key={selected.id} request={selected} documents={documents} onClose={() => select(null)} workspace />
          )}
        </WorkspaceDeptList>
      </div>

      {dialog === 'upload' && (
        <UploadDocumentModal department={mine} docTypes={docTypes} onUpload={upload} onClose={closeDialog} workspace />
      )}
      {dialog === 'request' && (
        <RequestDocumentModal department={mine} requester={displayName(account)} choices={departments.filter((name) => name !== mine && name !== 'Chief of Police')} onCreate={request}
          onClose={closeDialog} workspace />
      )}
    </WorkspacePage>
  )
}
