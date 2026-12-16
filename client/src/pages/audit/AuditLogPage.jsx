import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { RefreshCw, ScrollText, Search, ShieldCheck, X } from 'lucide-react'
import { isSupabaseEnabled } from '../../lib/supabase.js'
import { loadAuditActors, loadAuditLog } from './api/liveAuditApi.js'
import AuditDetailModal from './components/AuditDetailModal.jsx'
import AuditTable from './components/AuditTable.jsx'
import { MOCK_AUDIT_LOG } from './data/mockAuditLog.js'
import {
  ACTION_META,
  actionInfo,
  AUDIT_CATEGORIES,
  filterAuditEntries,
  PAGE_SIZE,
  SYSTEM_USER_ID,
} from './utils/auditLog.js'
import '../admin/Requests.css' // shared .reqtable, .empty, and card table primitives
import './AuditLog.css'

const KNOWN_ACTIONS = Object.entries(ACTION_META).map(([id, meta]) => ({ id, label: meta.label }))

function mockActors(entries) {
  const seen = new Map()
  for (const e of entries) {
    if (e.actor.isSystem || seen.has(e.actor.id)) continue
    seen.set(e.actor.id, e.actor)
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// Read-only station audit log for Admin, Chief (and sysadmin once routed).
// Queries public.audit_log when Supabase is configured; falls back to mockAuditLog.js offline.
export default function AuditLogPage() {
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [category, setCategory] = useState('all')
  const [userId, setUserId] = useState('')
  const [action, setAction] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0)
  const [selected, setSelected] = useState(null)

  const [liveState, setLiveState] = useState({ key: null, entries: [], total: 0, error: '' })
  const [liveActors, setLiveActors] = useState([])

  const requestKey = isSupabaseEnabled
    ? `${page}|${userId}|${action}|${category}|${fromDate}|${toDate}|${reloadTick}`
    : null

  useEffect(() => {
    if (!isSupabaseEnabled) return undefined
    let active = true
    loadAuditActors()
      .then((list) => {
        if (active) setLiveActors(list)
      })
      .catch(() => {
        // Non-fatal: the table still loads even if the actor filter dropdown fails.
      })
    return () => {
      active = false
    }
  }, [reloadTick])

  useEffect(() => {
    if (!requestKey) return undefined
    let active = true
    loadAuditLog({ page, pageSize: PAGE_SIZE, userId, action, category, fromDate, toDate })
      .then(({ entries, total }) => {
        if (active) setLiveState({ key: requestKey, entries, total, error: '' })
      })
      .catch((err) => {
        if (active) {
          setLiveState({
            key: requestKey,
            entries: [],
            total: 0,
            error: err instanceof Error && err.message ? err.message : "Couldn't load the audit log.",
          })
        }
      })
    return () => {
      active = false
    }
  }, [requestKey, page, userId, action, category, fromDate, toDate])

  const loading = Boolean(requestKey && liveState.key !== requestKey)
  const error = isSupabaseEnabled ? liveState.error : ''

  const actors = useMemo(() => (isSupabaseEnabled ? liveActors : mockActors(MOCK_AUDIT_LOG)), [liveActors])

  const actionOptions = useMemo(() => {
    const map = new Map(KNOWN_ACTIONS.map((a) => [a.id, a.label]))
    const source = isSupabaseEnabled ? liveState.entries : MOCK_AUDIT_LOG
    for (const e of source) {
      if (e.action && !map.has(e.action)) map.set(e.action, actionInfo(e.action).label)
    }
    return [...map.entries()]
      .filter(([id]) => category === 'all' || actionInfo(id).category === category)
      .map(([id, label]) => ({ id, label }))
  }, [liveState.entries, category])

  const mockFiltered = useMemo(() => {
    if (isSupabaseEnabled) return []
    return filterAuditEntries(MOCK_AUDIT_LOG, { query: deferredQuery, userId, action, category, fromDate, toDate })
  }, [deferredQuery, userId, action, category, fromDate, toDate])

  const liveShown = useMemo(() => {
    if (!isSupabaseEnabled) return []
    return deferredQuery.trim() ? filterAuditEntries(liveState.entries, { query: deferredQuery }) : liveState.entries
  }, [liveState.entries, deferredQuery])

  const total = isSupabaseEnabled ? liveState.total : mockFiltered.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIdx = (currentPage - 1) * PAGE_SIZE
  const shown = useMemo(
    () => (isSupabaseEnabled ? liveShown : mockFiltered.slice(startIdx, startIdx + PAGE_SIZE)),
    [liveShown, mockFiltered, startIdx],
  )
  const fromNum = total ? startIdx + 1 : 0
  const toNum = isSupabaseEnabled ? Math.min(startIdx + liveState.entries.length, total) : startIdx + shown.length
  const liveFilteredNote = isSupabaseEnabled && deferredQuery.trim() ? ` (${shown.length} matching search on this page)` : ''
  const hasFilters = Boolean(query || userId || action || category !== 'all' || fromDate || toDate)

  function clearFilters() {
    setQuery('')
    setCategory('all')
    setUserId('')
    setAction('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  return (
    <main className="audit">
      <header className="page-head">
        <div>
          <h1>Audit log</h1>
          <p>Read-only record of station activity. Entries are append-only and cannot be edited or deleted.</p>
        </div>
        <div className="page-head__actions">
          <span className="audit__pill">
            <ShieldCheck size={15} aria-hidden="true" />
            {isSupabaseEnabled ? 'Live oversight log' : 'Mock oversight log'}
          </span>
          {isSupabaseEnabled && (
            <button
              type="button"
              className="btn btn--ghost"
              disabled={loading}
              onClick={() => setReloadTick((t) => t + 1)}
            >
              <RefreshCw size={15} className={loading ? 'audit__spin' : ''} /> Refresh
            </button>
          )}
        </div>
      </header>

      <section className="card audit__card">
        <div className="audit__finder">
          <div className="audit__row">
            <label className="audit__search">
              <Search size={17} />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  if (!isSupabaseEnabled) setPage(1)
                }}
                placeholder={isSupabaseEnabled ? 'Filter visible page by actor, action, or detail…' : 'Search actor, action, record code, or detail…'}
                aria-label="Search audit log"
              />
              {query && (
                <button
                  type="button"
                  className="audit__clearbtn"
                  onClick={() => {
                    setQuery('')
                    if (!isSupabaseEnabled) setPage(1)
                  }}
                >
                  <X size={13} /> Clear
                </button>
              )}
            </label>

            <label className="audit__field">
              User
              <select
                value={userId}
                onChange={(e) => {
                  setUserId(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by user"
              >
                <option value="">All users</option>
                <option value={SYSTEM_USER_ID}>System</option>
                {actors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}{a.isActive ? '' : ' (Disabled)'}
                  </option>
                ))}
              </select>
            </label>

            <label className="audit__field">
              Action
              <select
                value={action}
                onChange={(e) => {
                  setAction(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by action"
              >
                <option value="">All actions</option>
                {actionOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="audit__row audit__row--sub">
            <div className="audit__cats" role="group" aria-label="Filter by category">
              {AUDIT_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`audit__cat ${category === c.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setCategory(c.id)
                    if (action && c.id !== 'all' && actionInfo(action).category !== c.id) setAction('')
                    setPage(1)
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="audit__dates">
              <label className="audit__field">
                From
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  aria-label="From date"
                  onChange={(e) => {
                    setFromDate(e.target.value)
                    setPage(1)
                  }}
                />
              </label>
              <label className="audit__field">
                To
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  aria-label="To date"
                  onChange={(e) => {
                    setToDate(e.target.value)
                    setPage(1)
                  }}
                />
              </label>
              {hasFilters && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
                  Reset filters
                </button>
              )}
            </div>
          </div>
        </div>

        {error ? (
          <div className="empty" role="alert">
            <ScrollText size={28} />
            <p>{error}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setReloadTick((t) => t + 1)}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="empty" role="status" aria-live="polite">
            <RefreshCw size={24} className="audit__spin" />
            <p>Loading audit log…</p>
          </div>
        ) : shown.length === 0 ? (
          <>
            <div className="empty">
              <ScrollText size={28} />
              <p>
                {liveFilteredNote && totalPages > 1
                  ? `No matches on page ${currentPage}. Try another page or reset filters.`
                  : hasFilters
                    ? 'No audit entries match these filters.'
                    : 'No audit events recorded yet.'}
              </p>
              {hasFilters && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
                  Show all entries
                </button>
              )}
            </div>
            {totalPages > 1 && (
              <div className="audit__foot">
                <span>
                  Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({total} events{liveFilteredNote})
                </span>
                <nav className="audit__pages" aria-label="Audit log pages">
                  <button
                    type="button"
                    className="audit__pagebtn"
                    disabled={currentPage <= 1}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    ← Previous
                  </button>
                  <button
                    type="button"
                    className="audit__pagebtn"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Next →
                  </button>
                </nav>
              </div>
            )}
          </>
        ) : (
          <AuditTable
            entries={shown}
            total={total}
            fromNum={fromNum}
            toNum={toNum}
            liveFilteredNote={liveFilteredNote}
            currentPage={currentPage}
            totalPages={totalPages}
            onPage={setPage}
            onSelect={setSelected}
          />
        )}
      </section>

      {selected && <AuditDetailModal entry={selected} onClose={() => setSelected(null)} />}
    </main>
  )
}
