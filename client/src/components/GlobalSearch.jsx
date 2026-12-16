import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  ClipboardList,
  FilePen,
  FileText,
  Inbox,
  LayoutGrid,
  Mail,
  Megaphone,
  Search,
  User,
} from 'lucide-react'
import { groupResults, searchItems } from '../utils/search.js'
import { useEscapeKey } from '../utils/useEscapeKey.js'
import { useSearchItems } from '../search/useSearchItems.js'
import '../styles/search.css'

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

// Typing "/" anywhere outside a text field jumps to search, as the hint in the box says.
function useSlashToSearch(inputRef) {
  useEffect(() => {
    function onKey(e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const el = document.activeElement
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inputRef])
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

// Search box in the top bar. Results show what each thing is and where it lives; picking one
// opens it on its page. `useExtras` is the role's own hook for things only it can search
// (personnel, forms, reports).
export default function GlobalSearch({ nav, useExtras }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [searchedOn, setSearchedOn] = useState(pathname)

  // A new page starts with an empty box, so old text never sits over a page it doesn't belong to.
  if (pathname !== searchedOn) {
    setSearchedOn(pathname)
    setQuery('')
    setOpen(false)
  }
  const [active, setActive] = useState(0)
  const deferredQuery = useDeferredValue(query)
  const searching = open || query.trim() !== ''
  const common = useSearchItems(nav, searching)
  const extras = useExtras()
  const inputRef = useRef(null)
  const boxRef = useRef(null)
  const listId = useId()
  useSlashToSearch(inputRef)

  const results = useMemo(() => {
    if (!searching || !deferredQuery.trim()) return []
    return searchItems([...common, ...extras], deferredQuery)
  }, [searching, common, extras, deferredQuery])
  const groups = useMemo(() => {
    let idx = 0
    return groupResults(results).map((g) => ({
      ...g,
      items: g.items.map((item) => ({ item, index: idx++ })),
    }))
  }, [results])
  const showing = open && query.trim() !== ''

  // Close when clicking anywhere else or pressing Escape while open.
  // Keep focus on the combobox (WAI-ARIA combobox pattern) instead of calling blur(), which avoids
  // focus-bounce loops that immediately re-trigger onFocus.
  useEscapeKey(() => setOpen(false), open)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function pick(item) {
    navigate(item.to)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      // One press closes the results and clears the box.
      setOpen(false)
      setQuery('')
    } else if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault()
      setActive((i) => (i - 1 + results.length) % results.length)
    } else if (e.key === 'Enter' && showing && results[active]) {
      e.preventDefault()
      pick(results[active])
    }
  }

  // Keep the highlighted result in view while arrowing through a long list.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  return (
    <div className="gsearch" ref={boxRef}>
      <label className="topbar__search">
        <Search size={15} />
        <input
          ref={inputRef}
          value={query}
          placeholder="Search"
          aria-label="Search documents, requests, personnel and more"
          role="combobox"
          aria-expanded={showing}
          aria-controls={listId}
          aria-activedescendant={showing && results.length ? `${listId}-${active}` : undefined}
          autoComplete="off"
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <kbd aria-hidden="true">/</kbd>
      </label>

      {showing && (
        <div className="gsearch__panel" id={listId} role="listbox" aria-label="Search results">
          {results.length === 0 ? (
            <p className="gsearch__empty">Nothing found for “{query.trim()}”.</p>
          ) : (
            groups.map((g) => {
              const Icon = ICONS[g.id]
              return (
                <section key={g.id} className="gsearch__group" aria-label={g.label}>
                  <h3>{g.label}</h3>
                  {g.items.map(({ item, index }) => (
                      <button
                        key={item.key}
                        id={`${listId}-${index}`}
                        type="button"
                        role="option"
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
                  ))}
                </section>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
