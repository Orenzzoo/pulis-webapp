import { Link, useLocation } from 'react-router-dom'
import { workspaceSearch } from '../utils/workspaceNavigation.js'

export default function WorkspaceViewLink({ toWorkspace = false }) {
  const { search, hash } = useLocation()

  return (
    <Link
      className={toWorkspace ? 'btn btn--ghost' : 'workspace-original'}
      to={{ search: workspaceSearch(search, toWorkspace).toString(), hash }}
    >
      {toWorkspace ? 'Try workspace view' : 'Original view'}
    </Link>
  )
}
