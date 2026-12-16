import { useCallback, useSyncExternalStore } from 'react'

// What each account has already looked at in Documents, so new requests, releases and returns
// stand out. Kept in this browser per account: { since: iso, items: { 'DOC-0003': iso } }.
// `since` is the first visit, so everything older than that doesn't show as new.
const key = (userId) => `pulis.seen.${userId}`
const cache = new Map()
const listeners = new Set()

function read(userId) {
  if (!userId) return null
  if (cache.has(userId)) return cache.get(userId)
  let state
  try {
    state = JSON.parse(localStorage.getItem(key(userId)))
  } catch {
    state = null // unreadable: start fresh
  }
  if (!state?.since) {
    state = { since: new Date().toISOString(), items: {} }
    try {
      localStorage.setItem(key(userId), JSON.stringify(state))
    } catch {
      // storage blocked or full: keep in-memory cache so Documents still renders
    }
  }
  cache.set(userId, state)
  return state
}

function write(userId, state) {
  cache.set(userId, state)
  try {
    localStorage.setItem(key(userId), JSON.stringify(state))
  } catch {
    // storage blocked or full: keep in-memory cache working
  }
  listeners.forEach((fn) => fn())
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Marks these record codes as seen now.
export function markSeen(userId, ids) {
  const state = read(userId)
  if (!state || ids.length === 0) return
  const at = new Date().toISOString()
  write(userId, { ...state, items: { ...state.items, ...Object.fromEntries(ids.map((id) => [id, at])) } })
}

// { seen, markSeen(ids) } for the signed-in account.
export function useSeen(userId) {
  const seen = useSyncExternalStore(subscribe, () => read(userId))
  const mark = useCallback((ids) => markSeen(userId, ids), [userId])
  return { seen, markSeen: mark }
}
