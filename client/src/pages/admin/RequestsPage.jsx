import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Inbox, Plus, Search } from 'lucide-react'
import NewRequestModal from './components/NewRequestModal.jsx'
import RequestDetail from './components/RequestDetail.jsx'
import WorkspaceRequests from './components/WorkspaceRequests.jsx'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { fmtDue, isOverdue } from '../../utils/date.js'
import { isOpen, matchesSearch, REQUEST_STATUS, REQUEST_TABS } from './utils/requests.js'
import { workspaceSearch, usesWorkspace } from '../../utils/workspaceNavigation.js'
import './Requests.css'

export default function RequestsPage() {
  const store = useAdminStore()
  const { requests, documents } = store
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [createdId, setCreatedId] = useState(null)
  const newButton = useRef(null)
  const restoreNewButton = useRef(false)

  const selectedId = params.get('id')
  const selected = requests.find((r) => r.id === selectedId)
  const creating = params.get('new') === '1'
  const preview = usesWorkspace(params)

  useEffect(() => {
    if (creating || !restoreNewButton.current) return
    restoreNewButton.current = false
    newButton.current?.focus()
  }, [creating])

  const count = (id) => (id === 'all' ? requests.length : requests.filter((r) => r.status === id).length)

  // Open requests first (soonest due), then closed ones (most recent first).
  const shown = requests
    .filter((r) => (tab === 'all' || r.status === tab) && matchesSearch(r, query))
    .sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
      return isOpen(a) ? new Date(a.due) - new Date(b.due) : new Date(b.due) - new Date(a.due)
    })

  function show(next = {}) {
    setParams(workspaceSearch(next, preview))
  }

  function select(id) {
    show(id ? { id } : {})
  }

  function create(fields) {
    const request = store.createRequest(fields)
    if (preview) setCreatedId(request.id)
    setTab('all')
    select(request.id)
  }

  function cancelCreate() {
    restoreNewButton.current = true
    select(preview ? selectedId : null)
  }

  const detail = selected && (
    <RequestDetail
      key={selected.id}
      request={selected}
      documents={documents}
      store={store}
      onClose={() => select(null)}
      workspace={preview}
    />
  )
  const createModal = creating && (
    <NewRequestModal departments={store.departments} onCreate={create} onClose={cancelCreate} workspace={preview} />
  )

  if (preview) {
    return (
      <>
        <WorkspaceRequests
          requests={shown}
          selected={selected}
          creating={creating}
          missing={Boolean(selectedId && !selected)}
          count={count}
          tab={tab}
          query={query}
          onTab={setTab}
          onQuery={setQuery}
          onSelect={select}
          onNew={() => show(selectedId ? { id: selectedId, new: '1' } : { new: '1' })}
          newButton={newButton}
          feedback={selectedId && selectedId === createdId && selected?.status === 'pending' ? 'Demo request created.' : ''}
        >
          {detail}
        </WorkspaceRequests>
        {createModal}
      </>
    )
  }

  return (
    <main className={`requests ${selected ? 'has-detail' : ''}`}>
      <header className="page-head requests__head">
        <div>
          <h1>Document requests</h1>
          <p>Track what other departments asked for and release documents when they're ready.</p>
        </div>
        <div className="page-head__actions">
          <WorkspaceViewLink toWorkspace />
          <button className="btn btn--primary" ref={newButton} onClick={() => show({ new: '1' })}>
            <Plus size={16} /> New request
          </button>
        </div>
      </header>

      <section className="card requests__main">
        <div className="toolbar">
          <nav className="segmented" aria-label="Filter by status">
            {REQUEST_TABS.map((t) => (
              <button key={t.id} className={tab === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
                {t.label}
                <span>{count(t.id)}</span>
              </button>
            ))}
          </nav>
          <label className="search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ID, document, department or name"
              aria-label="Search requests"
            />
          </label>
        </div>

        {shown.length === 0 ? (
          <div className="empty">
            <Inbox size={28} />
            <p>No requests match.</p>
          </div>
        ) : (
          <div className="reqtable" role="table" aria-label="Requests">
            <div className="reqtable__head" role="row">
              <span role="columnheader">Request</span>
              <span role="columnheader">Department</span>
              <span role="columnheader">Due</span>
              <span role="columnheader">Status</span>
            </div>
            {shown.map((r) => (
              <button
                key={r.id}
                role="row"
                className={`reqtable__row ${r.id === selectedId ? 'is-selected' : ''}`}
                onClick={() => select(r.id)}
              >
                <span className="reqtable__main" role="cell">
                  <strong>{r.title}</strong>
                  <small>
                    {r.id}
                    {r.urgent && isOpen(r) && <span className="tag tag--warn">Urgent</span>}
                  </small>
                </span>
                <span className="reqtable__dept" role="cell">
                  {r.department}
                  <small>{r.requester}</small>
                </span>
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
        )}
      </section>

      {detail}
      {createModal}
    </main>
  )
}
