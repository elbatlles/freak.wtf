import type { Clue } from './pixel-avatar/lab-scenes'

interface LabProject {
  name: string
  since: string
  field: string
  description: Record<'es' | 'en', string>
  href?: string
}

interface LabEntry {
  /** The drawing on its screen: it hints at the project without naming it */
  clue: Clue
  /** Write it to open the padlock */
  project: LabProject | null
}

export interface LabScreen {
  clue: Clue
  /** What there is behind the padlock, or null while it is locked */
  project: {
    name: string
    since: string
    field: string
    description: string
    href: string | null
  } | null
}

/**
 * The three screens of the Lab. This repository is public: do not write here,
 * not even in a comment, what a locked screen hides until it is published.
 */
export const LAB_ENTRIES: LabEntry[] = [
  { clue: 'shield', project: null },
  { clue: 'squat', project: null },
  { clue: 'coin', project: null }
]

export const getLabScreens = (
  locale: string | undefined,
  entries = LAB_ENTRIES
): LabScreen[] =>
  entries.map(({ clue, project }) => ({
    clue,
    project: project && {
      ...project,
      description: project.description[locale === 'en' ? 'en' : 'es'],
      href: project.href ?? null
    }
  }))
