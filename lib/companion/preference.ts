import { useSyncExternalStore } from 'react'

const KEY = 'companion'
const listeners = new Set<() => void>()
// Remembers the choice of this visit when the browser does not let us store it
let chosen: boolean | null = null

const read = () => {
  if (chosen !== null) return chosen
  try {
    const stored = localStorage.getItem(KEY)
    if (stored) return stored === 'out'
  } catch {
    // Storage is blocked
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const setCompanionOut = (isOut: boolean) => {
  chosen = isOut
  try {
    localStorage.setItem(KEY, isOut ? 'out' : 'home')
  } catch {
    // Storage is blocked
  }
  for (const listener of listeners) listener()
}

/**
 * Whether the visitor wants Angel and Pam around. They stay at home, unless
 * asked, for those who prefer less movement.
 */
export const useIsCompanionOut = () =>
  useSyncExternalStore(subscribe, read, () => true)
