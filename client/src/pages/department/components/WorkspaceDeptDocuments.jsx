import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FileText, FilePlus2, Inbox, Upload } from 'lucide-react'
import DocumentDetail from '../../../components/DocumentDetail.jsx'
import UploadDocumentModal from '../../../components/UploadDocumentModal.jsx'
import WorkspacePage, { WorkspaceSearch } from '../../../components/WorkspacePage.jsx'
import { useRecords } from '../../../records/useRecords.js'
import { useSession } from '../../../session/useSession.js'
import { displayName } from '../../../utils/account.js'
import { DOC_TABS, matchesDocSearch } from '../../../utils/documents.js'
import { matchesSearch, REQUEST_TABS } from '../../../utils/requests.js'
import { mergeParams, statusCount, visibleDocs, visibleRequests } from '../utils/records.js'
import MyRequestDetail from './MyRequestDetail.jsx'
import RequestDocumentModal from './RequestDocumentModal.jsx'
import WorkspaceDeptList from './WorkspaceDeptList.jsx'
import '../../admin/WorkspaceDocuments.css'
import '../WorkspaceDeptDocuments.css'

// Workspace version of the department Documents page. Filters and search are local state; the URL
// holds the section (view), the selected record (id) and an open dialog (new=upload|request).
export default function WorkspaceDeptDocuments() {
  const { documents, requests, docTypes, addDocument, createRequest } = useRecords()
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

  const section = params.get('view') === 'requests' ? 'requests' : 'uploads'
  const uploads = section === 'uploads'
  const id = params.get('id')
  const dialog = params.get('new')

  // Records come only from this department's own lists, never from the global ones, so another
  // department's id can't open anything here.
  const ourDocs = documents.filter((d) => d.department === mine)
  const ourRequests = requests.filter((r) => r.department === mine)
  const selected = (uploads ? ourDocs : ourRequests).find((r) => r.id === id)
  const tab = uploads ? docTab : reqTab
  const shown = uploads ? visibleDocs(ourDocs, query, docTab) : visibleRequests(ourRequests, query, reqTab)
  const count = (status) => uploads
    ? statusCount(ourDocs, query, matchesDocSearch, status)
    : statusCount(ourRequests, query, matchesSearch, status)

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

  function upload(fields, file) {
    created(null, addDocument(fields, file), 'Document uploaded.')
  }

  function request(fields) {
    created('requests', createRequest(fields, { note: 'Sent request' }), 'Request sent.')
  }

  const uploadAction = (
    <button type="button" title="Upload document"
      className={`btn ${uploads ? 'btn--primary' : 'btn--ghost'} workspace-toolbar-action`} onClick={(e) => openDialog(e, 'upload')}>
      <Upload size={15} strokeWidth={1.8} aria-hidden="true" /> <span>Upload document</span>
    </button>
  )
  const requestAction = (
    <button type="button" title="Request a document"
      className={`btn ${uploads ? 'btn--ghost' : 'btn--primary'} workspace-toolbar-action`} onClick={(e) => openDialog(e, 'request')}>
      <FilePlus2 size={15} strokeWidth={1.8} aria-hidden="true" /> <span>Request a document</span>
    </button>
  )

  return (
    <WorkspacePage
      title={uploads ? 'Documents' : 'Document requests'}
      className="dept-documents"
      headingRef={heading}
      search={<WorkspaceSearch label={uploads ? 'Search uploads' : 'Search requests'} value={query} onChange={setQuery} />}
      searchActive={Boolean(query.trim() || tab !== 'all')}
      hideSearchOnMobile={Boolean(selected)}
      actions={uploads ? <>{requestAction}{uploadAction}</> : <>{uploadAction}{requestAction}</>}
      footer={<span className="workspace-count">{shown.length} {uploads ? (shown.length === 1 ? 'upload' : 'uploads') : (shown.length === 1 ? 'request' : 'requests')}</span>}
      feedback={selected && selected.id === notice?.id ? notice.message : ''}
    >
      <div className="workspace-documents">
        <nav className="document-view-nav" aria-label="Documents sections">
          <Link to={{ search: sectionSearch(null) }} aria-current={uploads ? 'page' : undefined}>
            <FileText size={16} aria-hidden="true" /> Our uploads
          </Link>
          <Link to={{ search: sectionSearch('requests') }} aria-current={uploads ? undefined : 'page'}>
            <Inbox size={16} aria-hidden="true" /> Our requests
          </Link>
        </nav>
        <WorkspaceDeptList
          section={section}
          shown={shown}
          total={uploads ? ourDocs.length : ourRequests.length}
          tabs={uploads ? DOC_TABS : REQUEST_TABS}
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
          {selected && uploads && (
            <DocumentDetail key={selected.id} doc={selected} typeLabel={typeLabel(selected.type)} onClose={() => select(null)} workspace />
          )}
          {selected && !uploads && (
            <MyRequestDetail key={selected.id} request={selected} documents={documents} onClose={() => select(null)} workspace />
          )}
        </WorkspaceDeptList>
      </div>

      {dialog === 'upload' && (
        <UploadDocumentModal department={mine} docTypes={docTypes} onUpload={upload} onClose={closeDialog} workspace />
      )}
      {dialog === 'request' && (
        <RequestDocumentModal department={mine} requester={displayName(account)} onCreate={request}
          onClose={closeDialog} workspace />
      )}
    </WorkspacePage>
  )
}
