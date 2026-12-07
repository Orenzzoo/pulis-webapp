import { useEffect, useRef } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import { fmtAgo, fmtDue, fmtWhen, isOverdue } from '../../../utils/date.js'
import { DOC_STATUS } from '../../../utils/documents.js'
import { routeProgress } from '../../../utils/routes.js'
import { isOpen, REQUEST_STATUS } from '../../../utils/requests.js'
import '../../admin/WorkspaceRecords.css'
import '../../admin/WorkspaceRequests.css'

const rowId = (id) => `dept-row-${id}`

function UploadRow({ doc, typeLabel, active, from, onOpen }) {
  const label = `${doc.title}, ${doc.refNo || doc.id}, ${typeLabel}, uploaded by ${doc.uploadedBy}, updated ${fmtAgo(doc.updatedAt)}, ${DOC_STATUS[doc.status]}${doc.route ? `, ${routeProgress(doc)}` : ''}`
  return (
    <li>
      <button type="button" id={rowId(doc.id)} className="workspace-row record-row" aria-label={label}
        aria-current={active || undefined} aria-controls={active ? 'dept-inspector' : undefined} onClick={onOpen}>
        <span className="dept-row__name">
          <FileText size={17} strokeWidth={1.6} aria-hidden="true" />
          <span className="record-copy">
            <strong className="record-title">{doc.title}</strong>
            <small className="record-meta">
              <span className="record-reference">{doc.refNo || doc.id}</span> · {typeLabel}{doc.route && ` · ${routeProgress(doc)}`}
            </small>
          </span>
        </span>
        <span className="dept-row__who">{from ? `${doc.department} · ${doc.uploadedBy}` : doc.uploadedBy}</span>
        <time className="dept-row__when" dateTime={doc.updatedAt} title={fmtWhen(doc.updatedAt)}>{fmtAgo(doc.updatedAt)}</time>
        <span className={`status status--${doc.status}`}>{DOC_STATUS[doc.status]}</span>
      </button>
    </li>
  )
}

function RequestRow({ request, active, onOpen }) {
  const overdue = isOverdue(request)
  const urgent = request.urgent && isOpen(request)
  const due = fmtDue(request.due)
  const status = REQUEST_STATUS[request.status]
  const label = [request.title, request.id, `requested by ${request.requester}`, `needed by ${due}`, status, overdue && 'Overdue', urgent && 'Urgent']
    .filter(Boolean).join(', ')
  return (
    <li>
      <button type="button" id={rowId(request.id)} className="workspace-row record-row" aria-label={label}
        aria-current={active || undefined} aria-controls={active ? 'dept-inspector' : undefined} onClick={onOpen}>
        <span className="record-copy">
          <strong className="record-title">{request.title}</strong>
          <small className="record-meta"><span className="record-reference">{request.id}</span></small>
        </span>
        <span className="dept-row__who">{request.requester}</span>
        <span className="workspace-row-due dept-row__when">
          <time dateTime={request.due}>{due}</time>
          {(overdue || urgent) && (
            <span className="workspace-row-flags">
              {overdue && <small className="record-meta workspace-overdue">Overdue</small>}
              {urgent && <small className="record-meta workspace-urgent">Urgent</small>}
            </span>
          )}
        </span>
        <span className={`status status--${request.status}`}>{status}</span>
      </button>
    </li>
  )
}

const COPY = {
  uploads: {
    columns: ['Document', 'Uploaded by', 'Updated', 'Status'],
    list: 'Matching uploads',
    back: 'Back to uploads',
    inspector: 'Document details',
    none: ['No uploads yet', 'Upload a file for Admin to review.'],
    noMatch: ['No uploads match', 'Try another status or search.'],
  },
  approvals: {
    columns: ['Document', 'From', 'Updated', 'Status'],
    list: 'Documents waiting for approval',
    back: 'Back to approvals',
    inspector: 'Document details',
    none: ['Nothing is waiting', 'Documents sent to this department for approval appear here.'],
    noMatch: ['No documents match', 'Try another search.'],
  },
  requests: {
    columns: ['Request', 'Requested by', 'Needed by', 'Status'],
    list: 'Matching requests',
    back: 'Back to requests',
    inspector: 'Request details',
    none: ['No requests yet', 'Request a document from the Admin Dept.'],
    noMatch: ['No requests match', 'Try another status or search.'],
  },
}

const LISTS = { uploads: 'Our uploads', requests: 'Our requests', approvals: 'For our approval' }

// The filtered list plus the side inspector for one section (uploads or requests). It owns focus:
// selecting moves it to the inspector heading, closing returns it to the row.
export default function WorkspaceDeptList({
  section, shown, total, tabs, tab, count, onTab, selected, onSelect, typeLabel, onFocusHeading, onClearMissing, missing, children,
}) {
  const text = COPY[section]
  const list = useRef(null)
  const inspector = useRef(null)
  const previous = useRef({ id: selected?.id, section })
  const activeId = selected?.id

  useEffect(() => {
    const prior = previous.current
    previous.current = { id: activeId, section }
    if (activeId === prior.id) return
    if (activeId) {
      if (inspector.current) inspector.current.scrollTop = 0
      inspector.current?.querySelector('h2')?.focus({ preventScroll: true })
    } else if (section === prior.section) {
      // Leave focus alone when the user switched sections; the old row is gone anyway.
      const row = document.getElementById(rowId(prior.id))
      if (row && list.current?.contains(row)) row.focus()
      else onFocusHeading()
    }
  }, [activeId, section, onFocusHeading])

  // Records exist but the status filter or search hides them all.
  const [emptyTitle, emptyText] = total ? text.noMatch : text.none

  return (
    <div className={`workspace-records${selected ? ' has-inspector' : ''}`}>
      <section className="workspace-record-list dept-list" ref={list} aria-label={LISTS[section]}>
        {tabs.length > 0 && <div className="dept-list__tools">
          <div className="record-filters" role="group" aria-label="Filter by status">
            {tabs.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>
                {label} <span>{count(id)}</span>
              </button>
            ))}
          </div>
        </div>}

        {missing && (
          <p className="workspace-notice" role="alert">
            <span>{section === 'requests' ? "This request isn't available." : "This document isn't available."}</span>
            <button type="button" className="btn btn--ghost" onClick={onClearMissing}>Clear</button>
          </p>
        )}
        <div className="record-columns" aria-hidden="true">
          {text.columns.map((c) => <span key={c}>{c}</span>)}
        </div>
        <div className="record-list-scroll">
          {shown.length ? (
            <ul className="record-list" aria-label={text.list}>
              {shown.map((r) => section !== 'requests' ? (
                <UploadRow key={r.id} doc={r} typeLabel={typeLabel(r.type)} active={r.id === activeId} from={section === 'approvals'} onOpen={() => onSelect(r.id)} />
              ) : (
                <RequestRow key={r.id} request={r} active={r.id === activeId} onOpen={() => onSelect(r.id)} />
              ))}
            </ul>
          ) : (
            <div className="workspace-empty">
              <h2>{emptyTitle}</h2>
              <p>{emptyText}</p>
            </div>
          )}
        </div>
      </section>

      {selected && (
        <section className="record-inspector" id="dept-inspector" ref={inspector} aria-label={text.inspector}>
          <button type="button" className="record-back" onClick={() => onSelect(null)}>
            <ArrowLeft size={16} aria-hidden="true" /> {text.back}
          </button>
          {children}
        </section>
      )}
    </div>
  )
}
