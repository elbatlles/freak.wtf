import sheet from './images/lab.webp'

export const LAB_SRC = sheet.src

/** A drawing, or the frames of one laid out in rows */
export interface Strip {
  x: number
  y: number
  w: number
  h: number
  frames: number
  perRow: number
}

export const LAB_ATLAS = {
  shield: { x: 0, y: 0, w: 21, h: 17, frames: 36, perRow: 30 },
  squat: { x: 0, y: 34, w: 42, h: 21, frames: 17, perRow: 15 },
  coin: { x: 0, y: 76, w: 34, h: 20, frames: 13, perRow: 13 },
  angelWalk: { x: 442, y: 76, w: 33, h: 56, frames: 4, perRow: 4 },
  pamWalk: { x: 0, y: 132, w: 45, h: 29, frames: 4, perRow: 4 },
  claude: { x: 180, y: 132, w: 32, h: 27, frames: 1, perRow: 1 },
  gemini: { x: 212, y: 132, w: 28, h: 31, frames: 1, perRow: 1 },
  codex: { x: 240, y: 132, w: 32, h: 37, frames: 1, perRow: 1 },
  lock: { x: 272, y: 132, w: 9, h: 6, frames: 1, perRow: 1 },
  shackle: { x: 281, y: 132, w: 9, h: 4, frames: 1, perRow: 1 },
  soonEs: { x: 290, y: 132, w: 50, h: 7, frames: 1, perRow: 1 },
  soonEn: { x: 340, y: 132, w: 43, h: 7, frames: 1, perRow: 1 },
  openEs: { x: 383, y: 132, w: 29, h: 7, frames: 1, perRow: 1 },
  openEn: { x: 412, y: 132, w: 18, h: 7, frames: 1, perRow: 1 }
} as const satisfies Record<string, Strip>
