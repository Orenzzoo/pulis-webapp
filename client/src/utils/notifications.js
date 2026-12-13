// Message alerts: OS desktop notifications (dept-only for shared station PCs), subtle chime,
// and pure incoming-message diffing so reloads never replay old alerts.

const STORAGE_KEY = 'pulis.messageAlerts'
let audioCtx = null

export function readAlertsEnabled() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

export function writeAlertsEnabled(enabled) {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off')
  } catch {
    // Ignore storage errors in restricted/private browser contexts.
  }
}

export function notificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return window.Notification.permission
}

export async function requestNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  if (window.Notification.permission !== 'default') return window.Notification.permission
  try {
    return await window.Notification.requestPermission()
  } catch {
    return window.Notification.permission
  }
}

// Diffs two thread maps and returns newly arrived messages from other departments, oldest first.
export function findNewIncoming(prevThreads, nextThreads, mine) {
  if (!prevThreads || !nextThreads || !mine) return []
  const seen = new Set()
  for (const thread of Object.values(prevThreads)) {
    for (const m of thread?.messages ?? []) seen.add(m.id)
  }
  const incoming = []
  for (const thread of Object.values(nextThreads)) {
    if (!thread?.departments?.includes(mine)) continue
    for (const m of thread.messages ?? []) {
      if (m.from !== mine && !seen.has(m.id)) {
        incoming.push({ id: m.id, from: m.from, at: m.at })
      }
    }
  }
  return incoming.sort((a, b) => new Date(a.at) - new Date(b.at))
}

// Soft two-note chime synthesized with Web Audio so no sound files need to be shipped.
export function playChime() {
  if (typeof window === 'undefined') return
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return
  try {
    if (!audioCtx) audioCtx = new Ctor()
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
    const now = audioCtx.currentTime
    const notes = [
      { freq: 659.25, start: now, duration: 0.11 },
      { freq: 880, start: now + 0.09, duration: 0.16 },
    ]
    for (const { freq, start, duration } of notes) {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.start(start)
      osc.stop(start + duration + 0.01)
    }
  } catch {
    // Autoplay may still be locked before first user gesture; stay quiet.
  }
}

// Privacy default for shared station PCs: show the sending department only, never message text.
export function showDesktopNotification(fromDept, onClick) {
  if (notificationPermission() !== 'granted') return null
  try {
    const n = new window.Notification('PULIS Messages', {
      body: `New message from ${fromDept}`,
      tag: `pulis-msg-${fromDept}`,
    })
    n.onclick = () => {
      window.focus()
      n.close()
      onClick?.()
    }
    return n
  } catch {
    return null
  }
}
