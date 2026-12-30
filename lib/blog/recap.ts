/** The little stories Angel can act out to sum up a post */
export const RECAP_SCENES = [
  // AI and productivity
  'clash',
  'answers',
  'together',
  'judge',
  // The Linux setup
  'written',
  'tiles',
  'local',
  'rewind'
] as const
export type RecapScene = (typeof RECAP_SCENES)[number]

export interface RecapPanel {
  scene: RecapScene
  text: string
}

/** Reads the `recap` of a post. A typo should break the build, not the page. */
export const parseRecap = (raw: unknown, post: string): RecapPanel[] => {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) throw new Error(`${post}: recap is not a list`)
  return raw.map(({ scene, text }) => {
    if (!RECAP_SCENES.includes(scene)) {
      throw new Error(`${post}: unknown recap scene "${scene}"`)
    }
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error(`${post}: the recap scene "${scene}" has no text`)
    }
    return { scene, text }
  })
}
