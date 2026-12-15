import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { groupResults, searchItems } from '../utils/search.js'
import { useEscapeKey } from '../utils/useEscapeKey.js'

// "/" jumps to search unless the person is typing somewhere. Shared with the workspace's compact menu.
export function isSlashShortcut(event) {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return false
  const el = document.activeElement
  return !(el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)))
}

// State and keyboard handling for a search box with a results list, used by the Classic top bar
// search dialog and the workspace shells. `useItems(enabled)` is the caller's hook for what can be searched: it
// is told whether the box is in use, so idle boxes skip building the haystacks. `onPick(item)`
// opens a result.
export function useSearchBox(useItems, onPick) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const deferredQuery = useDeferredValue(query)
  const searching = open || query.trim() !== ''
  const items = useItems(searching)
  const inputRef = useRef(null)
  const boxRef = useRef(null)
  const listId = useId()

  const found = useMemo(() => {
    if (!searching || !deferredQuery.trim()) return []
    return searchItems(items, deferredQuery)
  }, [searching, items, deferredQuery])
  // Results are listed by group, so the arrow keys and Enter follow that order: `results` is the
  // grouped list flattened, and each shown item carries its index in it.
  const groups = useMemo(() => {
    let idx = 0
    return groupResults(found).map((g) => ({
      ...g,
      items: g.items.map((item) => ({ item, index: idx++ })),
    }))
  }, [found])
  const results = useMemo(() => groups.flatMap((g) => g.items.map(({ item }) => item)), [groups])
  const showing = open && query.trim() !== ''

  // A box that isn't on screen (the workspace has one in the sidebar and one in the compact menu)
  // ignores the shortcut.
  useEffect(() => {
    function onKey(event) {
      if (!isSlashShortcut(event) || !inputRef.current?.getClientRects().length) return
      event.preventDefault()
      inputRef.current.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Close when clicking anywhere else or pressing Escape while open. Focus stays on the combobox
  // (WAI-ARIA combobox pattern) instead of blur(), which avoids focus-bounce loops with onFocus.
  useEscapeKey(() => setOpen(false), open)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // Keep the highlighted result in view while arrowing through a long list.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  // Back to an idle box, e.g. when a search dialog closes.
  function reset() {
    setQuery('')
    setOpen(false)
    setActive(0)
  }

  function pick(item) {
    onPick(item)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      // First Escape closes the results, the next clears the query. Marking the event handled
      // keeps a menu around the box (the workspace's compact menu) open.
      if (showing) {
        e.preventDefault()
        setOpen(false)
      } else if (query) {
        e.preventDefault()
        setQuery('')
      }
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

  const inputProps = {
    ref: inputRef,
    value: query,
    role: 'combobox',
    'aria-expanded': showing,
    'aria-controls': listId,
    'aria-haspopup': 'listbox',
    'aria-autocomplete': 'list',
    'aria-activedescendant': showing && results.length ? `${listId}-${active}` : undefined,
    autoComplete: 'off',
    onChange: (e) => {
      setQuery(e.target.value)
      setActive(0)
      setOpen(true)
    },
    onFocus: () => setOpen(true),
    onKeyDown,
  }

  return { query, boxRef, inputProps, reset, panel: { listId, results, groups, active, setActive, pick, query, showing } }
}
