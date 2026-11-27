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
