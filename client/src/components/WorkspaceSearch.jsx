import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import SearchResults from './SearchResults.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import { useSearchBox } from '../search/useSearchBox.js'
import { useWorkspaceSearchItems } from '../search/useWorkspaceSearch.js'
import { searchTarget } from '../utils/workspaceNavigation.js'
import '../styles/search.css'
import './WorkspaceSearch.css'

// Search for the workspace shells: the sidebar has one, and the compact menu another. Results are
// the same ones the Classic top bar finds. Pages that have a workspace version open in the
// workspace; Classic-only pages (Attendance, Messages, Announcements) open Classic with a way back.
export default function WorkspaceSearch({ onNavigate }) {
  const { destinations, useSearchExtras, requestPageFocus } = useContext(WorkspaceShellContext)
  const navigate = useNavigate()
  const useItems = (enabled) => useWorkspaceSearchItems(destinations, useSearchExtras, enabled)
  const { query, boxRef, inputProps, panel } = useSearchBox(useItems, (item) => {
    const target = searchTarget(item.to, destinations)
    onNavigate?.()
    if (destinations.some((d) => d.to === target.pathname && !d.classic)) requestPageFocus()
    navigate(target)
  })

  return (
    <div className="workspace-gsearch gsearch" ref={boxRef}>
      <div className="workspace-search">
        <Search size={16} strokeWidth={1.65} aria-hidden="true" />
        <input {...inputProps} value={query} placeholder="Search" aria-label="Search documents, requests, personnel and more"
          aria-keyshortcuts="/" />
        <kbd aria-hidden="true">/</kbd>
      </div>
      <SearchResults panel={panel} className="workspace-gsearch__panel" />
    </div>
  )
}
