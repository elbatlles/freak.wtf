import type { Action, ActionType, Side } from './actions'

export type Page =
  | 'home'
  | 'experience'
  | 'lab'
  | 'blog'
  | 'timeline'
  | 'project'
  | 'other'

/** What they know when they have to decide what to do next */
export interface Perception {
  page: Page
  /** The visitor has just opened this page */
  hasJustArrived: boolean
  /** Things on the screen they can go to */
  spots: string[]
  /** The one the visitor is looking at */
  lookingAt: string | null
  /** Seconds since the visitor last did anything */
  idleS: number
  last: ActionType | null
  /** Spots they have already been to on this page */
  visited: ReadonlySet<string>
}

export interface Lines {
  arrive: Record<Page, string>
  point: string[]
  sniff: string[]
}

export const SLEEP_AFTER_S = 50

const SIDES: Side[] = ['left', 'centre', 'right']

/** What he does in each page when there is nothing better to do */
const HABITS: Record<Page, ActionType[]> = {
  home: ['wave', 'walk', 'rest'],
  experience: ['work', 'walk', 'rest'],
  lab: ['work', 'jump', 'walk', 'rest'],
  blog: ['read', 'walk', 'rest'],
  timeline: ['walk', 'rest'],
  project: ['read', 'walk', 'rest'],
  other: ['walk', 'wave', 'rest']
}

const pick = <T>(items: readonly T[], random: () => number) =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))]

/** Decides without any AI: same input as a model would get, same output. */
export const decide = (
  { page, hasJustArrived, spots, lookingAt, idleS, last, visited }: Perception,
  lines: Lines,
  random: () => number = Math.random
): Action => {
  if (hasJustArrived) {
    return { type: 'wave', say: lines.arrive[page] }
  }
  if (idleS >= SLEEP_AFTER_S) return { type: 'sleep' }

  if (lookingAt && spots.includes(lookingAt) && !visited.has(lookingAt)) {
    const type = random() < 0.5 ? 'point' : 'sniff'
    return {
      type,
      spot: lookingAt,
      // Someone who comments on everything soon becomes a nuisance
      say: random() < 0.5 ? pick(lines[type], random) : undefined
    }
  }

  const type = pick(
    HABITS[page].filter(habit => habit !== last),
    random
  )
  return type === 'walk'
    ? { type, to: pick(SIDES, random) }
    : ({ type } as Action)
}
