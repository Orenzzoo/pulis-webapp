import { useDeferredValue, useMemo, useState } from 'react'
import { ChevronRight, RefreshCw, Search, UserPlus, X } from 'lucide-react'
import { isSupabaseEnabled } from '../../lib/supabase.js'
import AccountDetailModal from './components/AccountDetailModal.jsx'
import AccountFormModal from './components/AccountFormModal.jsx'
import LoginSlipModal from './components/LoginSlipModal.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { initials } from '../../utils/account.js'
import {
  ACCOUNT_DEPARTMENTS,
  ACCOUNT_SORTS,
  ACCOUNT_TABS,
  accountName,
  buildAccountCounts,
  matchesNormalizedQuery,
  PAGE_SIZE,
  RANKS_BY_HIERARCHY,
  sortAccounts,
} from './utils/accounts.js'
import './Requests.css'
import './Accounts.css'

export default function AccountsPage() {
  const {
    accounts,
    accountsLoading,
    accountsError,
    refreshAccounts,
    createAccount,
    updateAccount,
    resetAccountPassword,
    toggleAccountStatus,
  } = useAdminStore()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [rankFilter, setRankFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [tab, setTab] = useState('all')
  const [sort, setSort] = useState('az')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null) // null | { mode: 'view' | 'edit', id } | { mode: 'create' } | { mode: 'slip', slip }

  // Normalize query once and memoize so opening modals or changing pages skips all filtering/sorting.
  const searched = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase()
    return q ? accounts.filter((a) => matchesNormalizedQuery(a, q)) : accounts
  }, [accounts, deferredQuery])

  // Single O(N) pass computes department chip counts, rank dropdown counts, status tab counts, and scoped list.
  const { deptCounts, rankCounts, tabCounts, scoped, allDeptCount } = useMemo(
    () => buildAccountCounts(searched, { rankFilter, deptFilter }),
    [searched, rankFilter, deptFilter],
  )

  const sorted = useMemo(() => {
    const filtered = tab === 'all' ? scoped : scoped.filter((a) => a.status === tab)
    return sortAccounts(filtered, sort)
  }, [scoped, tab, sort])

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const startIdx = (currentPage - 1) * PAGE_SIZE
  const shown = useMemo(() => sorted.slice(startIdx, startIdx + PAGE_SIZE), [sorted, startIdx])
  const fromNum = sorted.length ? startIdx + 1 : 0
  const toNum = startIdx + shown.length

  const viewing = modal?.mode === 'view' ? accounts.find((a) => a.id === modal.id) ?? null : null
  const editing = modal?.mode === 'edit' ? accounts.find((a) => a.id === modal.id) ?? null : null

  function resetFilters() {
    setQuery('')
    setRankFilter('')
    setDeptFilter('')
    setTab('all')
    setPage(1)
  }

  async function handleCreate(form) {
    const created = await createAccount(form)
    setDeptFilter('')
    setRankFilter('')
    setTab('all')
    setPage(1)
    setModal({
      mode: 'slip',
      slip: {
        title: 'Account created — Login Slip',
        name: accountName(created),
        department: created.department,
        username: created.username,
        password: created.tempPassword || form.password.trim(),
      },
    })
  }

  async function handleEdit(form) {
    await updateAccount(editing.id, form)
    setModal({ mode: 'view', id: editing.id })
  }

  async function handleResetPassword(acc, newPass) {
    const res = await resetAccountPassword(acc.id, newPass)
    setModal({
      mode: 'slip',
      slip: {
        title: 'Password reset — Login Slip',
        name: accountName(acc),
        department: acc.department,
        username: acc.username,
        password: res?.tempPassword || newPass,
      },
    })
  }

  async function handleToggleStatus(id) {
    await toggleAccountStatus(id)
  }

  return (
    <main className="accounts">
      <header className="page-head">
        <h1>Accounts</h1>
        <div className="page-head__actions">
          {isSupabaseEnabled && (
            <button
              type="button"
              className="btn btn--ghost"
              disabled={accountsLoading}
              onClick={refreshAccounts}
            >
              <RefreshCw size={15} className={accountsLoading ? 'accounts__spin' : ''} /> Refresh
            </button>
          )}
          <button className="btn btn--primary" onClick={() => setModal({ mode: 'create' })}>
            <UserPlus size={17} /> Create new account
          </button>
        </div>
      </header>

      <section className="card accounts__card">
        <div className="accounts__finder">
          <div className="accounts__top">
            <label className="accounts__search">
              <Search size={18} />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                placeholder="Search by name, username, ID, or department…"
                aria-label="Search accounts"
              />
              {query && (
                <button
                  type="button"
                  className="accounts__clear"
                  onClick={() => {
                    setQuery('')
                    setPage(1)
                  }}
                >
                  <X size={13} /> Clear
                </button>
              )}
            </label>

            <label className="accounts__filter">
              Rank:
              <select
                value={rankFilter}
                onChange={(e) => {
                  setRankFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter by rank"
              >
                <option value="">All ranks</option>
                {RANKS_BY_HIERARCHY.map((r) => (
                  <option key={r} value={r}>
                    {r} ({rankCounts[r] ?? 0})
                  </option>
                ))}
              </select>
            </label>

            <label className="accounts__filter">
              Sort:
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value)
                  setPage(1)
                }}
                aria-label="Sort accounts"
              >
                {ACCOUNT_SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="deptchips" role="group" aria-label="Filter by department">
            <button
              type="button"
              className={`deptchips__btn ${deptFilter === '' ? 'is-active' : ''}`}
              onClick={() => {
                setDeptFilter('')
                setPage(1)
              }}
            >
              All departments <span>{allDeptCount}</span>
            </button>
            {ACCOUNT_DEPARTMENTS.map((d) => (
              <button
                key={d.name}
                type="button"
                className={`deptchips__btn ${deptFilter === d.name ? 'is-active' : ''}`}
                onClick={() => {
                  setDeptFilter(d.name)
                  setPage(1)
                }}
              >
                {d.short} <span>{deptCounts[d.name] ?? 0}</span>
              </button>
            ))}
          </div>

          <div className="accounts__sub">
            <nav className="segmented" aria-label="Filter by status">
              {ACCOUNT_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={tab === t.id ? 'is-active' : ''}
                  onClick={() => {
                    setTab(t.id)
                    setPage(1)
                  }}
                >
                  {t.label}
                  <span>{tabCounts[t.id] ?? 0}</span>
                </button>
              ))}
            </nav>
            <p className="accounts__hint">Click any person below to open their profile.</p>
          </div>
        </div>

        {accountsError && accounts.length > 0 && (
          <div className="accounts__banner" role="alert">
            <span>{accountsError}</span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={refreshAccounts}>
              Try again
            </button>
          </div>
        )}

        {accountsLoading && accounts.length === 0 ? (
          <div className="empty" role="status" aria-live="polite">
            <RefreshCw size={24} className="accounts__spin" />
            <p>Loading accounts…</p>
          </div>
        ) : accountsError && accounts.length === 0 ? (
          <div className="empty" role="alert">
            <Search size={28} />
            <p>{accountsError}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={refreshAccounts}>
              Try again
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div className="empty">
            <Search size={28} />
            <p>No accounts found. Try clearing your search, rank, or department filter.</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>
              Show all accounts
            </button>
          </div>
        ) : (
          <>
            <div className="reqtable" role="table" aria-label="Accounts">
              <div className="reqtable__head accttable__head" role="row">
                <span role="columnheader">Person &amp; username</span>
                <span role="columnheader">Department</span>
                <span role="columnheader">Last sign-in</span>
                <span role="columnheader">Status</span>
                <span role="columnheader" style={{ textAlign: 'right' }}>
                  Action
                </span>
              </div>
              {shown.map((a) => {
                const active = a.status === 'active'
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="row"
                    className="reqtable__row accttable__row"
                    onClick={() => setModal({ mode: 'view', id: a.id })}
                  >
                    <span className="acctcell accttable__main" role="cell">
                      <span className={`avatar acctcell__avatar ${active ? '' : 'is-inactive'}`}>
                        {initials(a)}
                      </span>
                      <span className="reqtable__main">
                        <strong>{accountName(a)}</strong>
                        <small>
                          Username: {a.username}
                          {a.isSelf && <span className="tag tag--info">You</span>}
                        </small>
                      </span>
                    </span>
                    <span className="reqtable__dept accttable__dept" role="cell">
                      {a.department}
                      <small>{a.role}</small>
                    </span>
                    <span className="reqtable__due accttable__due" role="cell">
                      {a.lastLogin}
                      {active && a.mustReset && <small className="accttable__warn">Using temporary password</small>}
                    </span>
                    <span className="accttable__stat" role="cell">
                      <span className={`status ${active ? 'status--active' : 'status--inactive'}`}>
                        {active ? 'Active' : 'Disabled'}
                      </span>
                    </span>
                    <span className="accttable__open" role="cell">
                      View <ChevronRight size={15} />
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="accounts__foot">
              <span>
                Showing <strong>{fromNum}–{toNum}</strong> of <strong>{sorted.length}</strong> accounts · Page{' '}
                <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
              </span>
              <nav className="pagination" aria-label="Account pages">
                <button
                  type="button"
                  className="pagination__btn"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  ← Previous
                </button>
                {Array.from({ length: totalPages }, (_, idx) => {
                  const p = idx + 1
                  return (
                    <button
                      key={p}
                      type="button"
                      className={`pagination__btn ${p === currentPage ? 'is-active' : ''}`}
                      aria-current={p === currentPage ? 'page' : undefined}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </button>
                  )
                })}
                <button
                  type="button"
                  className="pagination__btn"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next →
                </button>
              </nav>
            </div>
          </>
        )}
      </section>

      {viewing && (
        <AccountDetailModal
          key={viewing.id}
          account={viewing}
          onEdit={(acc) => setModal({ mode: 'edit', id: acc.id })}
          onResetPassword={handleResetPassword}
          onToggleStatus={handleToggleStatus}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.mode === 'create' && (
        <AccountFormModal accounts={accounts} onSave={handleCreate} onClose={() => setModal(null)} />
      )}

      {editing && (
        <AccountFormModal
          key={editing.id}
          account={editing}
          accounts={accounts}
          onSave={handleEdit}
          onClose={() => setModal({ mode: 'view', id: editing.id })}
        />
      )}

      {modal?.mode === 'slip' && <LoginSlipModal slip={modal.slip} onClose={() => setModal(null)} />}
    </main>
  )
}
