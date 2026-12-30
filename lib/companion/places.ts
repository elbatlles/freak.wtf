import type { Who } from './body'

/** Where one of them was: how far across the screen, and on which line */
export interface Place {
  across: number
  ledge: string | null
}
export type Places = Record<Who, Place>

const KEY = 'companion-places'

const isPlace = (value: unknown): value is Place => {
  const { across, ledge } = (value ?? {}) as Place
  return (
    Number.isFinite(across) && (ledge === null || typeof ledge === 'string')
  )
}

/** Whatever was stored may be from another version of the site */
export const parsePlaces = (stored: string | null): Map<string, Places> => {
  try {
    const entries = Object.entries(JSON.parse(stored ?? '{}') ?? {})
    return new Map(
      entries.filter((entry): entry is [string, Places] => {
        const places = entry[1] as Places | null
        return isPlace(places?.angel) && isPlace(places?.pam)
      })
    )
  } catch {
    return new Map()
  }
}

let known: Map<string, Places> | null = null

const all = () => {
  if (known) return known
  let stored: string | null = null
  try {
    stored = sessionStorage.getItem(KEY)
  } catch {
    // Storage is blocked: they only remember until the page is loaded again
  }
  known = parsePlaces(stored)
  return known
}

/** Where they were the last time the visitor saw them on a page */
export const recallPlaces = (path: string) => all().get(path) ?? null

export const rememberPlaces = (path: string, places: Places) => {
  all().set(path, places)
  try {
    sessionStorage.setItem(KEY, JSON.stringify(Object.fromEntries(all())))
  } catch {
    // Storage is blocked
  }
}
