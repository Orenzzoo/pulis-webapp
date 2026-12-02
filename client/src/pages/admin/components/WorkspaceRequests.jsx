import { useEffect, useRef } from 'react'
import { ArrowLeft, Plus } from 'lucide-react'
import { fmtDue, isOverdue } from '../../../utils/date.js'
import { isOpen, REQUEST_STATUS, REQUEST_TABS } from '../../../utils/requests.js'
import WorkspacePage, { WorkspaceSearch } from '../../../components/WorkspacePage.jsx'
import '../WorkspaceRequests.css'
import '../WorkspaceRecords.css'

function RequestRow({ request, active, onOpen }) {
  const overdue = isOverdue(request)
  const urgent = request.urgent && isOpen(request)
  const due = fmtDue(request.due)
  const status = REQUEST_STATUS[request.status]
  const label = [request.title, request.department, request.id, `Due ${due}`, status, overdue && 'Overdue', urgent && 'Urgent']
    .filter(Boolean).join(', ')

  return (
    <li>
      <button
        type="button"
        className="workspace-row record-row"
        id={`workspace-row-${request.id}`}
        aria-label={label}
        aria-current={active || undefined}
        aria-controls={active ? 'workspace-request-detail' : undefined}
        onClick={onOpen}
      >
        <span className="workspace-row-title record-copy">
          <strong className="record-title">{request.title}</strong>
          <small className="record-meta">{request.department} · <span className="record-reference">{request.id}</span></small>
        </span>
        <span className="workspace-row-due">
          <time dateTime={request.due}><span className="workspace-row-due-label">Due </span>{due}</time>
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

export default function WorkspaceRequests({
  requests, selected, creating, missing, count, tab, query, onTab, onQuery, onSelect, onNew, newButton, feedback, children,
}) {
  const queue = useRef(null)
  const inspector = useRef(null)
  const heading = useRef(null)
  const previous = useRef(null)
  const previousCreating = useRef(false)
  const keyboardSelection = useRef(false)
  const selectedId = selected?.id

  useEffect(() => {
    const prior = previous.current
    const cameFromCreation = previousCreating.current
    previous.current = selectedId
    previousCreating.current = creating

    if (creating) return
    if (selectedId && selectedId !== prior) {
      if (inspector.current) inspector.current.scrollTop = 0
      if (cameFromCreation || keyboardSelection.current || window.matchMedia('(max-width: 47.5rem)').matches) {
        inspector.current?.querySelector('h2')?.focus({ preventScroll: true })
      }
    } else if (!selectedId && prior && !creating) {
      const row = document.getElementById(`workspace-row-${prior}`)
      if (row && queue.current?.contains(row)) row.focus()
      else heading.current?.focus()
    }
    keyboardSelection.current = false
  }, [creating, selectedId])

  function open(request, event) {
    if (request.id === selectedId) {
      if (event.detail === 0) inspector.current?.querySelector('h2')?.focus()
      return
    }
    keyboardSelection.current = event.detail === 0
    onSelect(request.id)
  }

  return (
    <WorkspacePage
      title="Document requests"
      headingRef={heading}
      search={<WorkspaceSearch label="Search requests" value={query} onChange={onQuery} />}
      searchActive={Boolean(query)}
      hideSearchOnMobile={Boolean(selected)}
      actions={
        <button className="btn btn--primary workspace-toolbar-action" title="New request" ref={newButton} onClick={onNew}>
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" /> <span>New request</span>
        </button>
      }
      footer={<span className="workspace-count">{requests.length} {requests.length === 1 ? 'request' : 'requests'}</span>}
      feedback={feedback}
    >
      <div className={`workspace-records${selected ? ' has-inspector' : ''}`}>
        <section className="workspace-queue workspace-record-list" ref={queue} aria-label="Request queue">
          <div className="workspace-queue-tools">
            <div className="record-filters" role="group" aria-label="Filter by status">
              {REQUEST_TABS.map(({ id, label }) => (
                <button key={id} aria-pressed={tab === id} onClick={() => onTab(id)}>
                  {label} <span>{count(id)}</span>
                </button>
              ))}
            </div>
          </div>

          {missing && <p className="workspace-notice" role="status">This request is unavailable. Demo changes reset when you reload.</p>}
          <div className="record-columns" aria-hidden="true">
            <span>Request</span><span>Due</span><span>Status</span>
          </div>
          <div className="record-list-scroll">
            {requests.length ? (
              <ul className="record-list" aria-label="Matching requests">
                {requests.map((request) => (
                  <RequestRow
                    key={request.id}
                    request={request}
                    active={selectedId === request.id}
                    onOpen={(event) => open(request, event)}
                  />
                ))}
              </ul>
            ) : (
              <div className="workspace-empty">
                <h2>{query.trim() ? 'No matching requests' : 'No requests in this view'}</h2>
                <p>{query.trim() ? 'Try a different title, ID, department, or name.' : 'Choose another status or log a new request.'}</p>
              </div>
            )}
          </div>
        </section>

        {selected && (
          <section className="record-inspector" id="workspace-request-detail" ref={inspector} aria-label="Request details">
            <button type="button" className="record-back" onClick={() => onSelect(null)}>
              <ArrowLeft size={16} aria-hidden="true" /> Back to requests
            </button>
            {children}
          </section>
        )}
      </div>
    </WorkspacePage>
  )
}
