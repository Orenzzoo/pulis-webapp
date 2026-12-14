import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Inbox, Search } from 'lucide-react'
import NewRequestModal from './NewRequestModal.jsx'
import MyRequestDetail from '../../../components/MyRequestDetail.jsx'
import RequestDetail from '../../../components/RequestDetail.jsx'
import RequestDocumentModal from '../../../components/RequestDocumentModal.jsx'
import RequestsTable from '../../../components/RequestsTable.jsx'
import { useAdminStore } from '../store/useAdminStore.js'
import { useActivity, useSeenWhileOpen } from '../../../records/useActivity.js'
import { useSession } from '../../../session/useSession.js'
import { displayName } from '../../../utils/account.js'
import { askedOf, byUrgency, isOpen, matchesSearch, REQUEST_TABS, sentBy } from '../../../utils/requests.js'

const ADMIN = 'Admin Dept'

// The Requests tab of Admin Documents. "Asked of Admin": what departments ask the Admin Dept
// for, plus walk-in requests Admin logs for them. "Sent by Admin": what Admin asked other
// departments for. Renders into the Documents page grid (main + detail).
export default function RequestsView() {
  const store = useAdminStore()
  const { requests, documents } = store
  const { account } = useSession()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const { newFor } = useActivity()

  const asked = useMemo(() => askedOf(requests, ADMIN), [requests])
  const sent = useMemo(() => sentBy(requests, ADMIN), [requests])
  const selectedId = params.get('id')
  // Opening a request by link picks the list it is in.
  const box = params.get('box') === 'sent' || sent.some((r) => r.id === selectedId) ? 'sent' : 'asked'
  const list = box === 'sent' ? sent : asked
  const selected = list.find((r) => r.id === selectedId)
  const creating = params.get('new')
  useSeenWhileOpen(selected || null)
  const tabNew = (items) => {
    const n = items.filter(newFor).length
    return n > 0 && <em>{n} new</em>
  }

  const counts = useMemo(() => {
    const map = { all: list.length }
    for (const r of list) map[r.status] = (map[r.status] ?? 0) + 1
    return map
  }, [list])
  const count = (id) => counts[id] ?? 0
  const shown = useMemo(
    () => list.filter((r) => (tab === 'all' || r.status === tab) && matchesSearch(r, query)).sort(byUrgency),
    [list, tab, query],
  )

  function go(next = {}) {
    setParams({ view: 'requests', ...(box === 'sent' && { box }), ...next })
  }

  function openBox(next) {
    setTab('all')
    setParams({ view: 'requests', ...(next === 'sent' && { box: next }) })
  }

  async function create(fields, sentRequest) {
    const request = await store.createRequest(fields, { note: sentRequest ? 'Sent request' : 'Logged walk-in request' })
    setTab('all')
    setParams({ view: 'requests', ...(sentRequest && { box: 'sent' }), ...(request?.id && { id: request.id }) })
  }

  return (
    <>
      <section className="card requests__main">
        <nav className="segmented requests__box" aria-label="Which requests">
          <button className={box === 'asked' ? 'is-active' : ''} onClick={() => openBox('asked')}>
            Asked of Admin <span>{asked.filter(isOpen).length} open</span> {tabNew(asked)}
          </button>
          <button className={box === 'sent' ? 'is-active' : ''} onClick={() => openBox('sent')}>
            Sent by Admin <span>{sent.filter(isOpen).length} open</span> {tabNew(sent)}
          </button>
        </nav>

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
            <p>{list.length ? 'No requests match.' : box === 'sent' ? 'Admin has not asked any department yet.' : 'No requests yet.'}</p>
          </div>
        ) : (
          <RequestsTable
            requests={shown}
            selectedId={selectedId}
            party={box === 'sent' ? 'to' : 'from'}
            label={box === 'sent' ? 'Sent by Admin' : 'Asked of Admin'}
            newFor={newFor}
            onSelect={(r) => go({ id: r.id })}
          />
        )}
      </section>

      {selected && box === 'asked' && (
        <RequestDetail key={selected.id} request={selected} documents={documents} store={store} mine={ADMIN} onClose={() => go()} />
      )}
      {selected && box === 'sent' && (
        <MyRequestDetail key={selected.id} request={selected} documents={documents} onClose={() => go()} />
      )}

      {creating === '1' && (
        <NewRequestModal departments={store.departments.filter((d) => d !== ADMIN)} onCreate={(f) => create(f, false)} onClose={() => go()} />
      )}
      {creating === 'ask' && (
        <RequestDocumentModal
          department={ADMIN}
          requester={displayName(account)}
          choices={store.departments.filter((d) => d !== ADMIN)}
          onCreate={(f) => create(f, true)}
          onClose={() => go()}
        />
      )}
    </>
  )
}
