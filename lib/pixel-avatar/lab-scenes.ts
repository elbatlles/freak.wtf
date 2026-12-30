import { LAB_ATLAS, type Strip } from './lab-atlas'
import { type AvatarEvent, clamp, type PixelScene } from './scene'

/** What is drawn on each screen: a guard, a judged squat, some savings */
export type Clue = 'shield' | 'squat' | 'coin'
export type LabLanguage = 'es' | 'en'

const GREEN = '#54e082'
const INSIDE = '#0c1a14'
const SCANLINE = '#0e1f18'
const POST = '#12221c'
const FLOOR_EDGE = '#1e4a34'
const FLOOR_GRID = '#10201a'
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

const FRAME = { x: 2, y: 26, w: 58, h: 38 }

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

/** Height of the road under the screens, in its own pixels */
export const ROAD_H = 64
/** Room between two screens' columns, in the same pixels */
export const ROAD_GAP = 8

const GROUND = 57
const WALK_SPEED = 30
const STAY_S = 4
// Pam goes ahead of him
const LEASH = 38

/** Angel and Pam going from one screen to the next one. */
export class RoadScene implements PixelScene {
  private last = 0
  private angel = -30
  private pam = -30 + LEASH
  private isFacingLeft = false
  private stop = 0
  private step = 1
  private arrivedAt: number | null = null

  /** @param still no movement at all: they wait under the screen in the middle */
  constructor(
    private readonly sheet: CanvasImageSource,
    private readonly still = false
  ) {
    if (still) this.stop = 1
  }

  react(event: AvatarEvent) {
    if (event.type !== 'visit' || this.still || event.screen === this.stop)
      return
    this.stop = event.screen
    this.arrivedAt = null
  }

  poke() {}

  draw(ctx: CanvasRenderingContext2D, now: number) {
    const width = ctx.canvas.width
    const elapsed = Math.min(now - this.last, 0.25)
    this.last = now
    ctx.clearRect(0, 0, width, ROAD_H)
    this.drawFloor(ctx, width)

    const target = clamp(this.centre(width) - LEASH / 2, 17, width - 17)
    if (this.still) {
      this.angel = target
      this.pam = target + LEASH
    }
    const isWalking = this.walk(target, now, elapsed)
    // On the right edge there is no room ahead: she waits next to him
    const ahead = this.isFacingLeft ? -LEASH : LEASH
    const pamTarget = clamp(this.angel + ahead, 22, width - 22)
    const pamGap = pamTarget - this.pam
    const pamStep = Math.sign(pamGap) * elapsed * WALK_SPEED * 2.4
    const isPamWalking = Math.abs(pamGap) > 1
    this.pam += Math.abs(pamStep) < Math.abs(pamGap) ? pamStep : pamGap
    const isPamFacingLeft =
      isPamWalking && !isWalking ? pamGap < 0 : this.isFacingLeft

    const frame = (isMoving: boolean, fps: number) =>
      isMoving && !this.still ? Math.floor(now * fps) % 4 : 1
    this.drawWalker(
      ctx,
      LAB_ATLAS.angelWalk,
      frame(isWalking, 6.5),
      this.angel,
      this.isFacingLeft
    )
    this.drawWalker(
      ctx,
      LAB_ATLAS.pamWalk,
      frame(isPamWalking || isWalking, 8),
      this.pam,
      isPamFacingLeft
    )
  }

  private centre(width: number, screen = this.stop) {
    const column = (width - 2 * ROAD_GAP) / 3
    return column / 2 + screen * (column + ROAD_GAP)
  }

  /** Moves him towards the screen, or on to the next one after a while */
  private walk(target: number, now: number, elapsed: number) {
    if (this.still) return false
    const gap = target - this.angel
    if (Math.abs(gap) > 0.5) {
      const step = Math.sign(gap) * elapsed * WALK_SPEED
      this.angel += Math.abs(step) < Math.abs(gap) ? step : gap
      this.isFacingLeft = gap < 0
      return true
    }
    this.arrivedAt ??= now
    if (now - this.arrivedAt > STAY_S) {
      if (this.stop + this.step > 2 || this.stop + this.step < 0)
        this.step = -this.step
      this.stop += this.step
      this.arrivedAt = null
    }
    return false
  }

  private drawFloor(ctx: CanvasRenderingContext2D, width: number) {
    ctx.fillStyle = POST
    for (const screen of [0, 1, 2])
      ctx.fillRect(Math.round(this.centre(width, screen)) - 3, 0, 6, GROUND)
    ctx.fillStyle = GREEN
    ctx.fillRect(0, GROUND, width, 1)
    ctx.fillStyle = FLOOR_EDGE
    ctx.fillRect(0, GROUND + 1, width, 1)
    ctx.fillStyle = FLOOR_GRID
    for (let x = 6; x < width; x += 12)
      ctx.fillRect(x, GROUND + 2, 1, ROAD_H - GROUND - 2)
  }

  private drawWalker(
    ctx: CanvasRenderingContext2D,
    strip: Strip,
    frame: number,
    centre: number,
    isFacingLeft: boolean
  ) {
    ctx.save()
    ctx.translate(Math.round(centre), GROUND - strip.h + 1)
    if (isFacingLeft) ctx.scale(-1, 1)
    drawFrame(ctx, this.sheet, strip, frame, -Math.floor(strip.w / 2), 0)
    ctx.restore()
  }
}
