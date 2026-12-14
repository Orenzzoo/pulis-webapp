import { useEffect, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import NewRequestModal from './components/NewRequestModal.jsx'
import RequestDetail from '../../components/RequestDetail.jsx'
import WorkspaceRequests from './components/WorkspaceRequests.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { isOpen, matchesSearch } from '../../utils/requests.js'
import { workspaceSearch, usesWorkspace } from '../../utils/workspaceNavigation.js'
import './Requests.css'

// /admin/requests. The original view keeps requests as a tab of Documents, so old links go
// there. The workspace view still gives requests their own page.
export default function RequestsPage() {
  const [params] = useSearchParams()
  if (!usesWorkspace(params)) {
    const next = new URLSearchParams(params)
    next.set('view', 'requests')
    return <Navigate to={{ pathname: '/admin/documents', search: next.toString() }} replace />
  }
  return <WorkspaceRequestsPage />
}

function WorkspaceRequestsPage() {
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
    setParams(workspaceSearch(next, true))
  }

  function select(id) {
    show(id ? { id } : {})
  }

  async function create(fields) {
    const request = await store.createRequest(fields, { note: 'Logged walk-in request' })
    setCreatedId(request.id)
    setTab('all')
    select(request.id)
  }

  function cancelCreate() {
    restoreNewButton.current = true
    select(selectedId)
  }

  const detail = selected && (
    <RequestDetail
      key={selected.id}
      request={selected}
      documents={documents}
      store={store}
      mine={store.department}
      onClose={() => select(null)}
      workspace
    />
  )
  const createModal = creating && (
    <NewRequestModal departments={store.departments.filter((name) => name !== store.department)} onCreate={create} onClose={cancelCreate} workspace />
  )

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
        feedback={selectedId && selectedId === createdId && selected?.status === 'pending' ? 'Request logged.' : ''}
      >
        {detail}
      </WorkspaceRequests>
      {createModal}
    </>
  )
}
