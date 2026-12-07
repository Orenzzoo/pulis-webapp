import { createContext } from 'react'

// Lets a page with unsaved work intercept an explicit Classic/workspace switch (WorkspaceViewLink).
// The value is a ref a layout provides above its Classic/workspace choice. A page sets `current` to
// `(to, trigger) => boolean` while it is mounted; returning true means the page took over (for
// example, it asked for confirmation) and the link must not navigate. Layouts without a provider
// (Admin, Operations, Chief, other departments) switch exactly as before.
export const LayoutSwitchGuardContext = createContext(null)
