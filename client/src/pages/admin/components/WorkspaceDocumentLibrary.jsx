import { useEffect, useRef } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import { fmtAgo, fmtWhen } from '../../../utils/date.js'
import { DOC_STATUS, DOC_TABS } from '../../../utils/documents.js'
import { routeProgress } from '../../../utils/routes.js'
import '../WorkspaceDocuments.css'
import '../WorkspaceRecords.css'

export default function WorkspaceDocumentLibrary({
  shown, selected, selectedId, focusSelection, tab, onTab, count, scope, onScope, departmentOptions,
  query, onReset, department, typeLabel, onSelect, approvals = false, children,
}) {
  const library = useRef(null)
  const inspector = useRef(null)
  const previous = useRef(null)
  const focusInspector = useRef(false)
  const activeId = selected?.id

  useEffect(() => {
    const prior = previous.current
    previous.current = activeId
    if (activeId && activeId !== prior) {
      if (inspector.current) inspector.current.scrollTop = 0
      if (focusSelection || focusInspector.current || window.matchMedia('(max-width: 47.5rem)').matches) {
        inspector.current?.querySelector('h2')?.focus({ preventScroll: true })
      }
    } else if (!activeId && prior) {
      const row = document.getElementById(`document-row-${prior}`)
      if (row && library.current?.contains(row)) row.focus()
      else library.current?.focus()
    }
    focusInspector.current = false
  }, [activeId, focusSelection])

  function open(id, event) {
    if (id === activeId) {
      if (event.detail === 0) inspector.current?.querySelector('h2')?.focus()
      return
    }
    focusInspector.current = event.detail === 0
    onSelect(id)
  }

  return (
    <div className={`workspace-records${selected ? ' has-inspector' : ''}`}>
      <section className="document-browser workspace-record-list" ref={library} aria-label={approvals ? 'For our approval' : 'Document library'} tabIndex={-1}>
        {!approvals && <div className="document-filters">
          <div className="record-filters" role="group" aria-label="Filter by status">
            {DOC_TABS.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>
                {label} <span>{count(id)}</span>
              </button>
            ))}
          </div>
          <label className="document-department">
            <span>Department</span>
            <select value={scope} onChange={(event) => onScope(event.target.value)}>{departmentOptions}</select>
          </label>
        </div>}

        {selectedId && !selected && (
          <p className="document-unavailable" role="status">This document is unavailable. Demo changes reset when you reload.</p>
        )}
        <div className="record-columns" aria-hidden="true">
          <span>Document</span><span>Department</span><span>Updated</span><span>Status</span>
        </div>
        <div className="record-list-scroll">
          {shown.length ? (
            <ul className="record-list" aria-label={approvals ? 'Documents waiting for approval' : 'Matching documents'}>
              {shown.map((doc) => (
                <li key={doc.id}>
                  <button
                    type="button"
                    id={`document-row-${doc.id}`}
                    className="document-row record-row"
                    aria-label={`${doc.title}, ${doc.refNo || doc.id}, ${typeLabel(doc.type)}, ${doc.department}, ${doc.uploadedBy}, updated ${fmtAgo(doc.updatedAt)}, ${DOC_STATUS[doc.status]}${doc.route ? `, ${routeProgress(doc)}` : ''}`}
                    aria-current={doc.id === activeId || undefined}
                    aria-controls={doc.id === activeId ? 'document-inspector' : undefined}
                    onClick={(event) => open(doc.id, event)}
                  >
                    <span className="document-row__name">
                      <FileText size={17} strokeWidth={1.6} aria-hidden="true" />
                      <span className="record-copy">
                        <strong className="record-title">{doc.title}</strong>
                        <small className="record-meta"><span className="record-reference">{doc.refNo || doc.id}</span> · {typeLabel(doc.type)}{doc.route && ` · ${routeProgress(doc)}`}</small>
                      </span>
                    </span>
                    <span className="document-row__department record-copy">
                      <span>{doc.department}</span>
                      <small className="record-meta">{doc.uploadedBy}{doc.department === department && ' · Your department'}</small>
                    </span>
                    <time className="document-row__date" dateTime={doc.updatedAt} title={fmtWhen(doc.updatedAt)}>{fmtAgo(doc.updatedAt)}</time>
                    <span className={`status status--${doc.status}`}>{DOC_STATUS[doc.status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            approvals ? (
              <div className="document-empty">
                <h2>Nothing is waiting</h2>
                <p>Documents sent to your department for approval appear here.</p>
              </div>
            ) : (
            <div className="document-empty">
              <h2>{query || tab !== 'all' || scope ? 'No matching documents' : 'No documents yet'}</h2>
              <p>{query || tab !== 'all' || scope ? 'Change your search or filters to see more documents.' : 'Upload a file or create a PDF from a form template.'}</p>
              {(query || tab !== 'all' || scope) && <button type="button" className="btn btn--ghost" onClick={onReset}>Clear filters and search</button>}
            </div>
            )
          )}
        </div>
      </section>
      {selected && (
        <div className="record-inspector" id="document-inspector" ref={inspector}>
          <button type="button" className="record-back" onClick={() => onSelect(null)}>
            <ArrowLeft size={16} aria-hidden="true" /> {approvals ? 'Back to approvals' : 'Back to library'}
          </button>
          {children}
        </div>
      )}
    </div>
  )
}
