import { useSyncExternalStore } from 'react'

const KEY = 'companion'
const listeners = new Set<() => void>()
let chosen: boolean | null = null

const read = () => {
  if (chosen !== null) return chosen
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return true
  }
  try {
    return localStorage.getItem(KEY) === 'out'
  } catch {
    // Storage is blocked
    return false
  }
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
 * Whether Angel and Pam are around. They come out on every visit and stay at
 * home only until the page is loaded again. For those who prefer less movement
 * it is the other way round: they wait to be called, and that is remembered.
 */
export const useIsCompanionOut = () =>
  useSyncExternalStore(subscribe, read, () => true)
