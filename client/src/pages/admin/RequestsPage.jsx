import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import NewRequestModal from './components/NewRequestModal.jsx'
import RequestDetail from './components/RequestDetail.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { fmtDue, isOverdue } from './utils/date.js'
import { isOpen, matchesSearch, REQUEST_STATUS, REQUEST_TABS } from './utils/requests.js'
import './Requests.css'

export default function RequestsPage() {
  const store = useAdminStore()
  const { requests, documents } = store
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)

  const selectedId = params.get('id')
  const selected = requests.find((r) => r.id === selectedId)

  const count = (id) => (id === 'all' ? requests.length : requests.filter((r) => r.status === id).length)

  // Open requests first (soonest due), then closed ones (most recent first).
  const shown = requests
    .filter((r) => (tab === 'all' || r.status === tab) && matchesSearch(r, query))
    .sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
      return isOpen(a) ? new Date(a.due) - new Date(b.due) : new Date(b.due) - new Date(a.due)
    })

  function select(id) {
    setParams(id ? { id } : {})
  }

  function create(fields) {
    const request = store.createRequest(fields)
    setCreating(false)
    setTab('all')
    select(request.id)
  }

  return (
    <main className={`requests ${selected ? 'has-detail' : ''}`}>
      <section className="requests__main">
        <header className="requests__head">
          <h1>Document Requests</h1>
          <div className="requests__tools">
            <label className="search">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, document, department, name"
                aria-label="Search requests"
              />
            </label>
            <button className="btn btn--primary btn--icon" onClick={() => setCreating(true)}>
              <Plus size={16} /> New request
            </button>
          </div>
        </header>

        <nav className="tabs" aria-label="Filter by status">
          {REQUEST_TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
              {t.label} <span>{count(t.id)}</span>
            </button>
          ))}
        </nav>

        {shown.length === 0 ? (
          <p className="requests__empty">No requests match.</p>
        ) : (
          <ul className="reqlist">
            {shown.map((r) => (
              <li key={r.id}>
                <button
                  className={`reqlist__item ${r.id === selectedId ? 'is-selected' : ''}`}
                  onClick={() => select(r.id)}
                >
                  <span className="reqlist__id">{r.id}</span>
                  <span className="reqlist__main">
                    <strong>{r.title}</strong>
                    <small>{r.department} · {r.requester}</small>
                  </span>
                  <span className={`reqlist__due ${isOverdue(r) ? 'is-overdue' : ''}`}>
                    {isOverdue(r) ? 'Overdue · ' : ''}{fmtDue(r.due)}
                  </span>
                  <span className="reqlist__tags">
                    {r.urgent && isOpen(r) && <span className="tag tag--incident">Urgent</span>}
                    <span className={`status status--${r.status}`}>{REQUEST_STATUS[r.status]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <RequestDetail
          key={selected.id}
          request={selected}
          documents={documents}
          store={store}
          onClose={() => select(null)}
        />
      )}

      {creating && <NewRequestModal departments={store.departments} onCreate={create} onClose={() => setCreating(false)} />}
    </main>
  )
}
