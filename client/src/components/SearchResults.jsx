import { resultsSummary } from '../utils/search.js'
import { ChevronRight, ClipboardList, FilePen, FileText, Inbox, LayoutGrid, Mail, Megaphone, User } from 'lucide-react'

const ICONS = {
  pages: LayoutGrid,
  personnel: User,
  documents: FileText,
  requests: Inbox,
  forms: FilePen,
  reports: ClipboardList,
  messages: Mail,
  announcements: Megaphone,
}

// The query's first match in bold, so it's clear why a result showed up.
function Highlight({ text, query }) {
  const i = text.toLowerCase().indexOf(query.trim().toLowerCase())
  if (!query.trim() || i < 0) return text
  const end = i + query.trim().length
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, end)}</mark>
      {text.slice(end)}
    </>
  )
}

// Grouped results list shared by the Classic top bar and the workspace shells.
// `panel` comes from useSearchBox.
export default function SearchResults({ panel, className = '' }) {
  const { listId, results, groups, active, setActive, pick, query, showing } = panel
  return (
    <>
      <span className="gsearch__status" role="status">{resultsSummary(panel)}</span>
      {showing && (
        <div className={`gsearch__panel ${className}`} id={listId} role="listbox" aria-label="Search results">
          {results.length === 0 ? (
            <p className="gsearch__empty">Nothing found for “{query.trim()}”.</p>
          ) : (
            groups.map((g) => {
              const Icon = ICONS[g.id]
              return (
                <div key={g.id} className="gsearch__group" role="group" aria-labelledby={`${listId}-${g.id}`}>
                  <h3 id={`${listId}-${g.id}`} role="presentation">{g.label}</h3>
                  {g.items.map(({ item, index }) => {
                    return (
                      <button
                        key={item.key}
                        id={`${listId}-${index}`}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        aria-selected={index === active}
                        className={`gsearch__item ${index === active ? 'is-active' : ''}`}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => pick(item)}
                      >
                        <span className="gsearch__icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span className="gsearch__text">
                          <strong>
                            <Highlight text={item.title} query={query} />
                          </strong>
                          {item.meta && <small>{item.meta}</small>}
                          <span className="gsearch__where">
                            {item.where.map((part, i) => (
                              <span key={part}>
                                {i > 0 && <ChevronRight size={11} aria-hidden="true" />}
                                {part}
                              </span>
                            ))}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>
      )}
    </>
  )
}
