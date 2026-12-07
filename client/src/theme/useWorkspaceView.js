import { useLayoutEffect } from 'react'

// Marks <html> while a workspace screen is mounted so glass and wallpaper (styles/themes.css)
// stay off behind it. The user's glass and wallpaper choices are left as they are.
export function useWorkspaceView() {
  // Layout effect so glass never paints for a frame before the attribute lands.
  useLayoutEffect(() => {
    const el = document.documentElement
    el.dataset.view = 'workspace'
    return () => { delete el.dataset.view }
  }, [])
}
