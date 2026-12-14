import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  notificationPermission,
  playChime,
  readAlertsEnabled,
  requestNotificationPermission,
  showDesktopNotification,
  writeAlertsEnabled,
} from '../utils/notifications.js'

const TOAST_MS = 5000
let preloadedMessages = false

// Warm the lazy MessagesPage chunk as soon as an alert arrives so clicking opens quickly.
function preloadMessagesPage() {
  if (preloadedMessages) return
  preloadedMessages = true
  import('../pages/department/MessagesPage.jsx').catch(() => {
    preloadedMessages = false
  })
}

// Manages message alert preferences, OS notification permission, sound, and in-app toast state.
export function useMessageAlerts(account) {
  const location = useLocation()
  const navigate = useNavigate()
  const [alertsEnabled, setAlertsEnabled] = useState(readAlertsEnabled)
  const [permission, setPermission] = useState(notificationPermission)
  const [toast, setToast] = useState(null)
  const [openingDept, setOpeningDept] = useState(null)
  const [isOpening, startTransition] = useTransition()
  const locationRef = useRef(location)
  const timerRef = useRef(null)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const home = account?.home ?? ''

  const openChat = useCallback((dept) => {
    setToast(null)
    clearTimeout(timerRef.current)
    if (!home || !dept) return
    preloadMessagesPage()
    setOpeningDept(dept)
    startTransition(() => {
      navigate(`${home}/messages?with=${encodeURIComponent(dept)}`)
    })
  }, [home, navigate])

  const dismissToast = useCallback(() => {
    setToast(null)
    setOpeningDept(null)
    clearTimeout(timerRef.current)
  }, [])

  const toggleAlerts = useCallback(async () => {
    // When alerts are on and OS permission has not been asked yet, the first click asks permission.
    if (alertsEnabled && permission === 'default') {
      const nextPerm = await requestNotificationPermission()
      setPermission(nextPerm)
      return
    }
    const next = !alertsEnabled
    setAlertsEnabled(next)
    writeAlertsEnabled(next)
    if (next && permission === 'default') {
      const nextPerm = await requestNotificationPermission()
      setPermission(nextPerm)
    }
    if (!next) dismissToast()
  }, [alertsEnabled, permission, dismissToast])

  const notifyIncoming = useCallback((incoming) => {
    if (!alertsEnabled || !incoming?.length || !home) return
    const loc = locationRef.current
    const onMessagesPage = loc.pathname === `${home}/messages`
    const openDept = onMessagesPage ? new URLSearchParams(loc.search).get('with') : null
    const hidden = typeof document !== 'undefined' && document.hidden
    // A browser window sitting behind another app is still "in the background" even if not minimized.
    const inBackground = hidden || (typeof document !== 'undefined' && !document.hasFocus())

    // Stay silent only when the user is actively focused on that exact thread.
    const alertable = incoming.filter((m) => inBackground || m.from !== openDept)
    if (!alertable.length) return

    const latest = alertable.at(-1)
    preloadMessagesPage()
    playChime()

    const shownDesktop = inBackground && Boolean(showDesktopNotification(latest.from, () => openChat(latest.from)))
    if (!inBackground || !shownDesktop) {
      setToast({ id: latest.id, from: latest.from, count: alertable.length })
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setToast(null), TOAST_MS)
    }
  }, [alertsEnabled, home, openChat])

  const activeToast = isOpening && openingDept
    ? { id: `opening-${openingDept}`, from: openingDept, opening: true }
    : toast

  return {
    alertsEnabled,
    notificationPermission: permission,
    toggleAlerts,
    toast: activeToast,
    openChat,
    dismissToast,
    notifyIncoming,
  }
}
