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

/** The title of a recap says how many panels it has */
const PANELS = 4

export interface RecapPanel {
  scene: RecapScene
  text: string
}

/** Reads the `recap` of a post. A typo should break the build, not the page. */
export const parseRecap = (raw: unknown, post: string): RecapPanel[] => {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) throw new Error(`${post}: recap is not a list`)
  const panels = raw.map(({ scene, text }) => {
    if (!RECAP_SCENES.includes(scene)) {
      throw new Error(`${post}: unknown recap scene "${scene}"`)
    }
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error(`${post}: the recap scene "${scene}" has no text`)
    }
    return { scene, text }
  })
  const scenes = new Set(panels.map(({ scene }) => scene))
  if (panels.length !== PANELS || scenes.size !== PANELS) {
    throw new Error(`${post}: a recap has four different scenes`)
  }
  return panels
}
