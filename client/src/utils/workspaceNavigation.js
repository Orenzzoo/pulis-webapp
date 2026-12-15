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

// Pages whose Workspace version was retired into Concept B. A legacy `?layout=workspace` link to one
// of them returns where it should go instead: the same page without `layout`, every other
// parameter (repeated ones too) and the hash kept. Anything else returns null. Paths match without
// regard to case or a trailing slash, as React Router matches routes, and the redirect goes to the
// page as `retired` spells it. Appearance lives in localStorage and is never touched here.
export function retiredWorkspaceRedirect({ pathname, search, hash = '' }, retired) {
  const params = new URLSearchParams(search)
  if (!usesWorkspace(params)) return null
  const path = (pathname.replace(/\/+$/, '') || '/').toLowerCase()
  const page = retired.find((p) => p.toLowerCase() === path)
  if (!page) return null
  return { pathname: page, search: workspaceSearch(params, false).toString(), hash }
}

// A legacy `?layout=workspace` link on a page with no Workspace version at all (every Admin page):
// the same page without `layout`, every other parameter (repeated ones too) and the hash kept.
// Null when the link has no `layout=workspace`.
export function withoutWorkspace({ pathname, search, hash = '' }) {
  const params = new URLSearchParams(search)
  if (!usesWorkspace(params)) return null
  return { pathname, search: workspaceSearch(params, false).toString(), hash }
}

// Roles with a workspace shell. Admin's was retired; the Chief and the six other department roles
// never had one. A `layout` parameter never changes that: their layouts have no shell, so
// showsWorkspace is false.
export const WORKSPACE_ROLES = ['Operations', 'PCR']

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

// Where a search result opens from the workspace. A page with a workspace version keeps the
// workspace layout; a Classic-only page (Attendance, Messages, Announcements) opens Classic with
// `from=workspace`, so its back notice works. `to` is a path with an optional query string.
export function searchTarget(to, destinations) {
  const [pathname, query = ''] = to.split('?')
  const params = new URLSearchParams(query)
  const destination = destinations.find((d) => d.to === pathname)
  if (destination && !destination.classic) return workspaceDestination(pathname, true, params)
  params.delete('layout')
  params.set('from', 'workspace')
  return { pathname, search: params.toString() }
}
