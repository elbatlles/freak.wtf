import type { Light } from './atlas'

/**
 * Ways to invite someone who is not using the chat: wave at them, jump up and
 * down, send Pam for a question and, in the end, fall asleep waiting
 */
export type Nudge = 'call' | 'insist' | 'fetch' | 'sleep'

/** What happens on the page, as the characters see it */
export type AvatarEvent =
  | { type: 'typing' }
  | { type: 'asked' }
  | { type: 'answering'; hasNotes: boolean }
  | { type: 'answered'; length: number }
  | { type: 'failed' }
  | { type: 'nudge'; nudge: Nudge }
  /** Somebody is looking at one of the Lab's screens */
  | { type: 'visit'; screen: number }

/** A drawing that lives on a canvas. Times are in seconds and only grow. */
export interface PixelScene {
  react(event: AvatarEvent): void
  draw(ctx: CanvasRenderingContext2D, now: number, light: Light): void
  /** Someone clicked it, at this point of the drawing */
  poke(x: number, y: number): void
  /** Horizontal position of the pointer relative to the drawing, 0 to 1 */
  lookAt?(x: number): void
}

/** How long everything stays broken after an answer fails */
export const BLACKOUT_S = 4.6

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
