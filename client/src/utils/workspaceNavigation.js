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

// Roles with a workspace shell. The Chief and the six other department roles stay Classic, and a
// `layout` parameter never changes that: their layouts have no shell, so showsWorkspace is false.
export const WORKSPACE_ROLES = ['Admin', 'Operations', 'PCR']

export function workspaceEligible(role) {
  return WORKSPACE_ROLES.includes(role)
}

// Workspace link to another page of the same role. Keeps unrelated params but drops `id`, which
// selects a record on the current page, and the department Documents `view` and `new`, which mean
// nothing on the destination.
export function pageWorkspaceDestination(pathname, params) {
  const next = new URLSearchParams(params)
  next.delete('id')
  next.delete('view')
  next.delete('new')
  return workspaceDestination(pathname, true, next)
}

// The workspace view needs a workspace shell (only the WORKSPACE_ROLES layouts have one), is never
// the station-wide Chief view, and is switched on by the URL.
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
