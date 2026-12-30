import { LAB_ATLAS, type Strip } from './lab-atlas'
import { type AvatarEvent, clamp, type PixelScene } from './scene'

/** What is drawn on each screen: a guard, a judged squat, some savings */
export type Clue = 'shield' | 'squat' | 'coin'
export type LabLanguage = 'es' | 'en'

const GREEN = '#54e082'
const INSIDE = '#0c1a14'
const SCANLINE = '#0e1f18'
const CLUE_FPS = 10

const drawFrame = (
  ctx: CanvasRenderingContext2D,
  sheet: CanvasImageSource,
  strip: Strip,
  frame: number,
  x: number,
  y: number
) => {
  const { w, h, perRow } = strip
  ctx.drawImage(
    sheet,
    strip.x + (frame % perRow) * w,
    strip.y + Math.floor(frame / perRow) * h,
    w,
    h,
    Math.round(x),
    Math.round(y),
    w,
    h
  )
}

/** Size of a screen with its mascot, in its own pixels */
export const SCREEN_W = 62
export const SCREEN_H = 64

/** The screen itself: its mascot looks over it */
export const FRAME = { x: 2, y: 26, w: 58, h: 38 }

interface ClueCard {
  /** Position inside the frame while the padlock is next to it */
  x: number
  y: number
  /** Seconds the last frame stays before it starts again */
  holdS: number
  mascot: 'claude' | 'gemini' | 'codex'
  /** How much of the mascot shows above the screen, in pixels */
  peek: number
  mascotX: number
}

const CARDS: Record<Clue, ClueCard> = {
  shield: { x: 8, y: 3, holdS: 0, mascot: 'claude', peek: 17, mascotX: 5 },
  squat: { x: 3, y: 2, holdS: 0.9, mascot: 'gemini', peek: 26, mascotX: 17 },
  coin: { x: 3, y: 2, holdS: 1.8, mascot: 'codex', peek: 24, mascotX: 25 }
}

// When a padlock opens: it waits to be seen, springs open and falls
const SPRING_S = 0.7
const FALL_S = 1.1
const OPEN_S = 1.6

/** One of the Lab's screens: a clue, a padlock and somebody peeking over it. */
export class ScreenScene implements PixelScene {
  private now = 0
  private pokedAt = Number.NEGATIVE_INFINITY

  /** @param still no movement at all: the screen is a single picture */
  constructor(
    private readonly sheet: CanvasImageSource,
    private readonly clue: Clue,
    private readonly isOpen: boolean,
    private readonly language: LabLanguage,
    private readonly still = false
  ) {}

  react(_event: AvatarEvent) {}

  poke() {
    this.pokedAt = this.now
  }

  draw(ctx: CanvasRenderingContext2D, now: number) {
    this.now = now
    const opening = this.isOpen ? (this.still ? OPEN_S : now) : 0
    const isUnlocked = opening >= FALL_S
    const poke = this.still ? Number.POSITIVE_INFINITY : now - this.pokedAt
    const { x, y, w, h } = FRAME

    ctx.clearRect(0, 0, SCREEN_W, SCREEN_H)
    this.drawMascot(ctx, poke, opening)

    ctx.fillStyle = opening >= SPRING_S && !isUnlocked ? '#fff' : GREEN
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = INSIDE
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2)
    ctx.fillStyle = SCANLINE
    for (let row = 2; row < h - 1; row += 2)
      ctx.fillRect(x + 1, y + row, w - 2, 1)

    // Nothing leaves the screen: the padlock falls behind its frame
    ctx.save()
    ctx.beginPath()
    ctx.rect(x + 1, y + 1, w - 2, h - 2)
    ctx.clip()
    this.drawClue(ctx, opening)
    this.drawPadlock(ctx, poke, opening)
    const words = isUnlocked ? 'open' : 'soon'
    const label = LAB_ATLAS[`${words}${this.language === 'es' ? 'Es' : 'En'}`]
    drawFrame(ctx, this.sheet, label, 0, x + (w - label.w) / 2, y + 25)
    ctx.restore()
  }

  private drawMascot(
    ctx: CanvasRenderingContext2D,
    poke: number,
    opening: number
  ) {
    const { mascot, peek, mascotX } = CARDS[this.clue]
    const { now, still } = this
    const hop = (since: number) =>
      since >= 0 && since < 0.5
        ? Math.abs(Math.sin(since * 4 * Math.PI)) * 4
        : 0
    const rise = still ? 1 : clamp((now - 0.3) / 0.35, 0, 1)
    const bob = still ? 0 : Math.floor(now * 1.5 + mascotX) % 2
    const lift = still ? 0 : hop(poke) + hop(opening - FALL_S)
    drawFrame(
      ctx,
      this.sheet,
      LAB_ATLAS[mascot],
      0,
      mascotX,
      FRAME.y - peek * rise - bob - lift + 1
    )
  }

  private drawClue(ctx: CanvasRenderingContext2D, opening: number) {
    const card = CARDS[this.clue]
    const strip = LAB_ATLAS[this.clue]
    const last = strip.frames - 1
    const loop = strip.frames / CLUE_FPS + card.holdS
    const frame = this.still
      ? last
      : Math.min(last, Math.floor((this.now % loop) * CLUE_FPS))
    // Without a padlock at its side it takes the middle of the screen
    const centred = clamp((opening - FALL_S) / (OPEN_S - FALL_S), 0, 1)
    const middle = (FRAME.w - strip.w) / 2
    drawFrame(
      ctx,
      this.sheet,
      strip,
      frame,
      FRAME.x + card.x + (middle - card.x) * centred,
      FRAME.y + card.y
    )
  }

  private drawPadlock(
    ctx: CanvasRenderingContext2D,
    poke: number,
    opening: number
  ) {
    if (opening >= OPEN_S) return
    const { lock, shackle } = LAB_ATLAS
    const rattle = poke < 0.5 ? (Math.floor(poke * 20) % 2) * 2 - 1 : 0
    const sprung = opening >= SPRING_S ? 3 : 0
    const fall = opening > FALL_S ? ((opening - FALL_S) * 14) ** 2 : 0
    const x = FRAME.x + 45 + rattle
    const y = FRAME.y + 6 + fall
    drawFrame(ctx, this.sheet, shackle, 0, x, y - sprung)
    drawFrame(ctx, this.sheet, lock, 0, x, y + shackle.h)
  }
}

/** The floor under the screens, in the same pixels: where its line is, and its height */
export const FLOOR_LINE = 38
export const FLOOR_H = 45
/** Room between two screens' columns */
export const FLOOR_GAP = 8
