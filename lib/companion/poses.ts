/** Position of the first frame in its row of the sheet, frames and pace */
interface Pose {
  first: number
  frames: number
  fps: number
}

/** Every pose is a cell of this size: feet on the last row, body centred */
export const ANGEL_CELL = { w: 54, h: 60, top: 0 }
export const PAM_CELL = { w: 54, h: 34, top: 60 }

export const ANGEL_POSES = {
  walk: { first: 0, frames: 4, fps: 6.5 },
  front: { first: 4, frames: 1, fps: 1 },
  blink: { first: 5, frames: 1, fps: 1 },
  wave: { first: 6, frames: 2, fps: 5 },
  point: { first: 8, frames: 1, fps: 1 },
  read: { first: 9, frames: 2, fps: 0.5 },
  work: { first: 11, frames: 2, fps: 6 },
  sleep: { first: 13, frames: 1, fps: 1 }
} as const satisfies Record<string, Pose>

export const PAM_POSES = {
  walk: { first: 0, frames: 4, fps: 8 },
  sit: { first: 4, frames: 2, fps: 2 },
  sniff: { first: 6, frames: 2, fps: 5 },
  lie: { first: 8, frames: 1, fps: 1 }
} as const satisfies Record<string, Pose>

export type AngelPose = keyof typeof ANGEL_POSES
export type PamPose = keyof typeof PAM_POSES

/** Column of the sheet to show at this moment */
export const frameAt = ({ first, frames, fps }: Pose, now: number) =>
  first + (Math.floor(now * fps) % frames)
