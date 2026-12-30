/**
 * Everything Angel and Pam can do around the site. Whoever decides for them can
 * only choose from this list, and nothing in it opens links, writes in forms or
 * moves the page.
 */
export type Action = (
  | { type: 'rest' | 'wave' | 'jump' | 'read' | 'work' | 'sleep' }
  /** Stroll to a part of the screen */
  | { type: 'walk'; to: Side }
  /** Go under something on the page and point at it */
  | { type: 'point'; spot: string }
  /** Pam climbs on top of something on the page and sniffs it */
  | { type: 'sniff'; spot: string }
) & {
  /** Words for his speech bubble */
  say?: string
}

export type Side = 'left' | 'centre' | 'right'
export type ActionType = Action['type']

/** How long each action lasts once they are in place, in seconds */
export const DURATION_S: Record<ActionType, number> = {
  rest: 4,
  walk: 1,
  wave: 2.6,
  jump: 1.4,
  read: 14,
  work: 14,
  point: 4.5,
  sniff: 5,
  // Until somebody does something
  sleep: Number.POSITIVE_INFINITY
}
