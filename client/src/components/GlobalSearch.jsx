import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import SearchResults from './SearchResults.jsx'
import { useSearchItems } from '../search/useSearchItems.js'
import { useSearchBox } from '../search/useSearchBox.js'
import '../styles/search.css'

// Search box in the top bar. Results show what each thing is and where it lives; picking one
// opens it on its page. `useExtras` is the role's own hook for things only it can search
// (personnel, forms, reports).
export default function GlobalSearch({ nav, useExtras }) {
  const navigate = useNavigate()
  const useItems = (enabled) => {
    const common = useSearchItems(nav, enabled)
    const extras = useExtras()
    return useMemo(() => [...common, ...extras], [common, extras])
  }
  const { query, boxRef, inputProps, panel } = useSearchBox(useItems, (item) => navigate(item.to))

  return (
    <div className="gsearch" ref={boxRef}>
      <label className="topbar__search">
        <Search size={15} />
        <input {...inputProps} value={query} placeholder="Search" aria-label="Search documents, requests, personnel and more" />
        <kbd aria-hidden="true">/</kbd>
      </label>
      <SearchResults panel={panel} />
    </div>
  )
}
