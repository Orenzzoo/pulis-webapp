import { BellDot, Search } from 'lucide-react'

// Section tabs at the top of the list pane: [{ id, label, count, alert, fresh }].
export function SectionTabs({ label, tabs, active, onChange }) {
  return (
    <nav className="recmod__tabs" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          className={active === t.id ? 'is-active' : ''}
          aria-current={active === t.id ? 'page' : undefined}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span className={`recmod__count${t.alert ? ' is-alert' : ''}`}>{t.count}</span>}
          {t.fresh > 0 && <em className="recmod__fresh">{t.fresh} new</em>}
        </button>
      ))}
    </nav>
  )
}

// Status chips, any extra filter (Admin's department scope) and the search box.
export function RecordToolbar({ filters, active, counts, onFilter, query, onQuery, placeholder, searchLabel, children }) {
  return (
    <div className="recmod__toolbar">
      {filters && (
        <div className="recmod__chips" role="group" aria-label="Filter by status">
          {filters.map((f) => (
            <button key={f.id} type="button" aria-pressed={active === f.id} onClick={() => onFilter(f.id)}>
              {f.label} <span>{counts[f.id] ?? 0}</span>
            </button>
          ))}
        </div>
      )}
      {children}
      <label className="recmod__search">
        <Search size={15} aria-hidden="true" />
        <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder} aria-label={searchLabel} />
      </label>
    </div>
  )
}

// One line instead of the old "What's new" panel: rows carry their own New mark.
export function NewSinceBanner({ count, onMarkAll }) {
  if (!count) return null
  return (
    <p className="recmod__banner" role="status">
      <BellDot size={16} aria-hidden="true" />
      <span><strong>{count} new</strong> since you last looked, marked New below.</span>
      <button type="button" className="btn btn--ghost btn--sm" onClick={onMarkAll}>Mark all as seen</button>
    </p>
  )
}

export function PageHead({ title, intro, children }) {
  return (
    <header className="recmod__head">
      <div>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children && <div className="recmod__actions">{children}</div>}
    </header>
  )
}

export function EmptyList({ Icon, children }) {
  return (
    <div className="recmod__empty">
      {Icon && <Icon size={26} aria-hidden="true" />}
      <p>{children}</p>
    </div>
  )
}
