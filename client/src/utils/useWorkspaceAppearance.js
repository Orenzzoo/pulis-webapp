import { useState } from 'react'

const KEY = 'pulis.workspace.appearance'
const modes = ['system', 'light', 'dark']

function savedAppearance() {
  try {
    const value = localStorage.getItem(KEY)
    if (modes.includes(value)) return value
  } catch {
    // Appearance still works for the current view if storage is blocked.
  }
  return 'system'
}

export function useWorkspaceAppearance() {
  const [appearance, setAppearance] = useState(savedAppearance)

  function changeAppearance(value) {
    setAppearance(value)
    try {
      localStorage.setItem(KEY, value)
    } catch {
      // The preference can still be changed for the current view.
    }
  }

  return [appearance, changeAppearance]
}
