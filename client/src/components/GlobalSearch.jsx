import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import SearchResults from './SearchResults.jsx'
import { useSearchItems } from '../search/useSearchItems.js'
import { isSlashShortcut, useSearchBox } from '../search/useSearchBox.js'
import '../styles/search.css'

// Search in the Concept B header: a button (and "/") opens a search dialog. Results show what each
// thing is and where it lives; picking one opens it on its page. `useExtras` is the role's own hook
// for things only it can search (personnel, forms, reports). The list is only built while the
// dialog is open.
export default function GlobalSearch({ nav, useExtras }) {
  const navigate = useNavigate()
  const dialogRef = useRef(null)
  const triggerRef = useRef(null)
  const useItems = (enabled) => {
    const common = useSearchItems(nav, enabled)
    const extras = useExtras()
    return useMemo(() => [...common, ...extras], [common, extras])
  }
  const { query, boxRef, inputProps, panel, reset } = useSearchBox(useItems, (item) => {
    dialogRef.current?.close()
    navigate(item.to)
  })

  function openSearch() {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    inputProps.ref.current?.focus()
  }

  // "/" opens the dialog. The box inside a closed dialog isn't on screen, so the search hook's own
  // shortcut leaves it alone.
  useEffect(() => {
    function onKey(event) {
      if (!isSlashShortcut(event) || dialogRef.current?.open || !triggerRef.current?.getClientRects().length) return
      event.preventDefault()
      openSearch()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // The dialog returns focus to whatever had it before, which is the page itself when "/" opened
  // it. Send it back to the Search button instead, so keyboard users stay in the header.
  function closed() {
    reset()
    triggerRef.current?.focus()
  }

  // In a dialog, Escape closes the whole search (the dialog's own cancel) instead of stepping back.
  function onKeyDown(event) {
    if (event.key === 'Escape') return
    inputProps.onKeyDown(event)
  }

  return (
    <div className="gsearch">
      <button ref={triggerRef} type="button" className="shell-search__trigger" aria-label="Search" aria-haspopup="dialog" onClick={openSearch}>
        <Search size={16} aria-hidden="true" />
        <span>Search</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      <dialog
        ref={dialogRef}
        className="shell-search__dialog"
        aria-label="Search PULIS"
        onClose={closed}
        onClick={(event) => { if (event.target === event.currentTarget) dialogRef.current.close() }}
      >
        <div className="shell-search__content" ref={boxRef}>
          <div className="shell-search__field">
            <Search size={16} aria-hidden="true" />
            <input {...inputProps} onKeyDown={onKeyDown} value={query} placeholder="Search" aria-label="Search documents, requests, personnel and more" />
            <button type="button" className="shell-icon" aria-label="Close search" onClick={() => dialogRef.current.close()}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <SearchResults panel={panel} />
        </div>
      </dialog>
    </div>
  )
}
