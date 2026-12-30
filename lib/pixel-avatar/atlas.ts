import sheet from './images/angel-office.webp'

/**
 * Imported, not in `public/`: its address changes with its content, so no
 * browser can pair an old drawing with the positions below.
 */
export const ATLAS_SRC = sheet.src

export type Light = 'day' | 'night'
type Rect = readonly [x: number, y: number, w: number, h: number]

/** Where each drawing sits in the sheet: x, y, width, height */
export const ATLAS = {
  chair: { day: [40, 211, 38, 43], night: [0, 211, 40, 45] },
  desk: { day: [202, 211, 90, 37], night: [292, 211, 90, 37] },
  eyesLeft: { day: [61, 285, 16, 5], night: [77, 285, 16, 5] },
  eyesRight: { day: [93, 285, 16, 5], night: [109, 285, 16, 5] },
  eyesShut: { day: [29, 285, 16, 5], night: [45, 285, 16, 5] },
  heart: { day: [11, 285, 9, 8], night: [20, 285, 9, 8] },
  lid: { day: [338, 256, 13, 13], night: [351, 256, 13, 13] },
  mouth: { day: [125, 285, 8, 4], night: [133, 285, 8, 4] },
  note: { day: [364, 256, 11, 10], night: [0, 285, 11, 10] },
  pam0: { day: [78, 211, 31, 39], night: [109, 211, 31, 39] },
  pam1: { day: [140, 211, 31, 39], night: [171, 211, 31, 39] },
  pamWalk0: { day: [0, 256, 42, 29], night: [42, 256, 42, 29] },
  pamWalk1: { day: [84, 256, 42, 29], night: [126, 256, 42, 29] },
  pamWalk2: { day: [252, 256, 43, 28], night: [295, 256, 43, 28] },
  pamWalk3: { day: [168, 256, 42, 29], night: [210, 256, 42, 29] },
  room: { day: [0, 0, 90, 128], night: [90, 0, 90, 128] },
  seated: { day: [294, 128, 38, 60], night: [332, 128, 38, 60] },
  standing: { day: [180, 0, 38, 83], night: [218, 0, 38, 83] },
  waving0: { day: [256, 0, 49, 83], night: [305, 0, 49, 83] },
  waving1: { day: [0, 128, 49, 83], night: [49, 128, 49, 83] },
  waving2: { day: [98, 128, 49, 83], night: [147, 128, 49, 83] },
  waving3: { day: [196, 128, 49, 83], night: [245, 128, 49, 83] }
} as const satisfies Record<string, Record<Light, Rect>>

export type SpriteName = keyof typeof ATLAS
