export function usesWorkspace(params) {
  return params.get('layout') === 'workspace'
}

export function workspaceSearch(params, workspace) {
  const query = new URLSearchParams(params)
  if (workspace) query.set('layout', 'workspace')
  else query.delete('layout')
  return query
}

export function workspaceDestination(pathname, workspace, params) {
  return { pathname, search: workspaceSearch(params, workspace).toString() }
}

// The workspace view needs a workspace shell (only Admin and Operations have one), is never the
// station-wide Chief view, and is switched on by the URL.
export function showsWorkspace({ shell, params, stationWide = false }) {
  return Boolean(shell) && !stationWide && usesWorkspace(params)
}

// Messages and Announcements have no workspace page yet. The link carries `from=workspace` (and no
// layout) so the Classic page can offer a way back. The saved layout preference is untouched.
export function classicDestination(pathname) {
  return { pathname, search: 'from=workspace' }
}

export function cameFromWorkspace(params) {
  return params.get('from') === 'workspace'
}
