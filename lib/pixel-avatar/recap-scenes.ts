import type { RecapScene as Story } from '../blog/recap'
import {
  ANGEL_CELL,
  ANGEL_POSES,
  type AngelPose,
  frameAt,
  PAM_CELL,
  PAM_POSES,
  type PamPose
} from '../companion/poses'
import { type AvatarEvent, clamp, type PixelScene } from './scene'

/** Size of the drawing, in its own pixels */
export const RECAP_W = 176
export const RECAP_H = 74
/** Angel never moves from here: his speech bubble points at him */
export const ANGEL_X = 34

const FLOOR = 69
const INSIDE = '#0c1a14'
const SCANLINE = '#0e1f18'
const GREEN = '#54e082'
const VIOLET = '#a99cf0'
const AMBER = '#f0b040'
const RED = '#ff5d5d'
const PAPER = '#f2f0e4'
const DARK = '#0a0e0b'

const ALIEN = [
  '#...........#',
  '.#.........#.',
  '..#########..',
  '.###########.',
  '##...###...##',
  '##...###...##',
  '##...###...##',
  '#.#########.#',
  '..#########..',
  '...#..#..#...',
  '..#..###..#..'
]
const BUG = [
  '#..#..#..#',
  '.#.####.#.',
  '..######..',
  '###.##.###',
  '..######..',
  '###.##.###',
  '..######..',
  '.#.####.#.',
  '#........#'
]
const CHECK = ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....']
const DOUBT = ['.###.', '##.##', '...##', '..##.', '.....', '..##.']
const CROSS = ['#...#', '##.##', '.###.', '##.##', '#...#']
const PIECE = [
  '##############...',
  '##############...',
  '##############...',
  '################.',
  '#################',
  '#################',
  '################.',
  '##############...',
  '##############...',
  '##############...'
]

/** The windows of a screen as they open, in parts of it: x, y, w, h */
const TILINGS = [
  [[0, 0, 1, 1]],
  [
    [0, 0, 0.5, 1],
    [0.5, 0, 0.5, 1]
  ],
  [
    [0, 0, 0.5, 1],
    [0.5, 0, 0.5, 0.5],
    [0.5, 0.5, 0.5, 0.5]
  ]
]
const WINDOW_COLORS = [GREEN, VIOLET, AMBER]

/** From 0 to 1 while `t` goes from `from` to `from + length`, slowing down */
const ease = (t: number, from: number, length: number) =>
  1 - (1 - clamp((t - from) / length, 0, 1)) ** 3

/** Someone from another team: Angel's drawing with other colours */
const paintMate = (sheet: HTMLCanvasElement) => {
  const mate = document.createElement('canvas')
  mate.width = sheet.width
  mate.height = ANGEL_CELL.h
  const ctx = mate.getContext('2d')
  if (!ctx) return mate
  ctx.drawImage(sheet, 0, 0)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = 0.72
  ctx.fillStyle = '#6f62c4'
  ctx.fillRect(0, 0, mate.width, mate.height)
  return mate
}

/** When every story has already told its point: the picture for still pages */
const STILL_AT = 5.2

/** One panel of the story of a post. It never starts over by itself. */
export class RecapPanelScene implements PixelScene {
  private readonly mate: HTMLCanvasElement

  constructor(
    private readonly sheet: HTMLCanvasElement,
    private readonly story: Story,
    private readonly still: boolean
  ) {
    this.mate = paintMate(sheet)
  }

  react(_event: AvatarEvent) {}
  poke() {}

  draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = this.still ? STILL_AT : now
    ctx.fillStyle = INSIDE
    ctx.fillRect(0, 0, RECAP_W, RECAP_H)
    ctx.fillStyle = SCANLINE
    for (let y = 0; y < FLOOR; y += 2) ctx.fillRect(0, y, RECAP_W, 1)
    ctx.fillStyle = GREEN
    ctx.fillRect(0, FLOOR, RECAP_W, 1)
    this[this.story](ctx, t)
  }

  /** Two teams ship something, each on its own, and a bug comes out */
  private clash(ctx: CanvasRenderingContext2D, t: number) {
    const hit = 1.7
    this.angel(ctx, t < hit + 0.4 ? 'work' : 'front', t)
    const shake = t > hit && t < hit + 0.5 ? Math.floor(t * 24) % 2 : 0
    const ours = 88 - (1 - ease(t, 0.3, 0.7)) * 40
    const theirs = 88 + 1 + shake
    const falling = (1 - clamp((t - 1.3) / (hit - 1.3), 0, 1)) * 60
    this.crate(ctx, ours + shake, FLOOR - 18, GREEN)
    if (t > 1.3) this.crate(ctx, theirs, FLOOR - 36 - falling, VIOLET)
    if (t < hit + 0.5) {
      this.pam(ctx, 'sit', 150, t)
      return
    }
    // It wanders around, and Pam goes to have a look
    const age = t - hit - 0.5
    const x = 116 + Math.sin(age * 1.3) * 10
    const y = FLOOR - 9 - (Math.floor(t * 8) % 2)
    this.bitmap(ctx, BUG, x, y, RED)
    this.pam(ctx, 'sniff', 152, t, true)
  }

  /** The AI has four answers: all of them right, none of them the one */
  private answers(ctx: CanvasRenderingContext2D, t: number) {
    const isUnsure = t > 3.4
    this.angel(ctx, isUnsure ? 'front' : 'read', t)
    this.alien(ctx, 74, FLOOR - 32, t, t < 2.6)
    for (let i = 0; i < 4; i++) {
      const shown = ease(t, 0.7 + i * 0.5, 0.3)
      if (!shown) continue
      const x = 114 + (i % 2) * 28
      const y = 8 + Math.floor(i / 2) * 30 + (1 - shown) * 10
      this.paper(ctx, x, y)
      if (t < 3.4 + i * 0.15) this.bitmap(ctx, CHECK, x + 6, y + 9, '#1f9a50')
      else this.bitmap(ctx, DOUBT, x + 7, y + 9, '#b87a10')
    }
  }

  /** Each team had half of the answer */
  private together(ctx: CanvasRenderingContext2D, t: number) {
    const joined = 2
    const isDone = t > joined
    this.angel(ctx, isDone ? 'wave' : 'point', t)
    this.figure(ctx, this.mate, isDone ? 'wave' : 'point', 146, t, true)
    const gap = (1 - ease(t, 0.6, joined - 0.6)) * 14
    const lift = isDone ? Math.round(Math.sin(t * 2.5)) : 0
    const y = 22 - lift
    // The hole of one is the shape of the other
    const right = 88 + gap
    ctx.fillStyle = VIOLET
    ctx.fillRect(Math.round(right), y, 17, 10)
    ctx.fillStyle = INSIDE
    ctx.fillRect(Math.round(right), y + 3, 2, 4)
    ctx.fillRect(Math.round(right) + 2, y + 4, 1, 2)
    this.bitmap(ctx, PIECE, 74 - gap, y, GREEN)
    if (isDone) {
      ctx.fillStyle = AMBER
      const reach = 4 + (Math.floor(t * 4) % 2)
      for (const [dx, dy] of [
        [0, -1],
        [-1, -0.7],
        [1, -0.7],
        [0, 1],
        [-1, 0.7],
        [1, 0.7]
      ]) {
        const px = 89 + dx * (16 + reach)
        const py = y + 5 + dy * (7 + reach)
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2)
      }
    }
    this.pam(ctx, 'sit', 90, t)
  }

  /** The AI makes them fast; which ones are good is up to him */
  private judge(ctx: CanvasRenderingContext2D, t: number) {
    this.angel(ctx, 'point', t)
    this.alien(ctx, 152, FLOOR - 30, t, true)
    const every = 1.1
    const trip = 3.3
    const first = Math.max(0, Math.floor((t - trip) / every))
    for (let i = first; i * every < t; i++) {
      const age = t - i * every
      if (age > trip) continue
      const isGood = i % 3 !== 1
      // Along the belt to Angel; from there, up or down
      const x = 140 - Math.min(age, 2) * 34
      const after = Math.max(0, age - 2)
      const y = isGood ? 9 - after * 8 : 9 + after ** 2 * 60
      ctx.globalAlpha = clamp(1.6 - after * 1.2, 0, 1)
      if (y < FLOOR - 24 || isGood) this.paper(ctx, x, y)
      if (age > 1.8) {
        if (isGood) this.bitmap(ctx, CHECK, x + 6, y + 9, '#1f9a50')
        else if (y < FLOOR - 24)
          this.bitmap(ctx, CROSS, x + 7, y + 9, '#c43a3a')
      }
      ctx.globalAlpha = 1
    }
    this.pam(ctx, 'sit', 112, t, true)
  }

  /** Every line of the file turns into something on the screen */
  private written(ctx: CanvasRenderingContext2D, t: number) {
    const lines = Math.min(6, Math.floor(Math.max(0, t - 0.4) / 0.5))
    this.angel(ctx, 'read', t)
    ctx.fillStyle = PAPER
    ctx.fillRect(68, 14, 32, 44)
    const widths = [20, 14, 24, 17, 22, 12]
    for (let i = 0; i < lines; i++) {
      ctx.fillStyle = i % 3 === 1 ? '#6f62c4' : '#1f9a50'
      ctx.fillRect(72, 19 + i * 6, widths[i], 2)
    }
    const { x, y, w, h } = this.monitor(ctx, 112, 14, 54, 36)
    if (lines > 0) this.block(ctx, GREEN, x, y, w, 3)
    if (lines > 1) this.pane(ctx, GREEN, x + 1, y + 5, 24, h - 6)
    if (lines > 2) this.pane(ctx, VIOLET, x + 27, y + 5, w - 28, 11)
    if (lines > 3) this.pane(ctx, AMBER, x + 27, y + 18, w - 28, h - 19)
    if (lines > 4) this.block(ctx, VIOLET, x + 4, y + 9, 12, 2)
    if (lines > 5) this.block(ctx, GREEN, x + 4, y + 13, 16, 2)
  }

  /** The windows share out the screen on their own */
  private tiles(ctx: CanvasRenderingContext2D, t: number) {
    this.angel(ctx, 'work', t)
    const { x, y, w, h } = this.monitor(ctx, 66, 8, 72, 46)
    const last = TILINGS.length - 1
    const step = Math.min(last, Math.floor(Math.max(0, t - 0.4) / 1.3))
    const moved = ease(t, 0.4 + step * 1.3, 0.45)
    const now = TILINGS[step]
    const before = TILINGS[step - 1] ?? []
    if (t < 0.4) return
    for (const [i, to] of now.entries()) {
      // A new one comes from the right, the others make room for it
      const from = before[i] ?? [1, to[1], to[2], to[3]]
      const [px, py, pw, ph] = to.map((v, j) => from[j] + (v - from[j]) * moved)
      const left = x + px * w
      const width = Math.min(pw * w, x + w - left)
      if (width < 4) continue
      this.pane(
        ctx,
        WINDOW_COLORS[i],
        left + 1,
        y + py * h + 1,
        width - 2,
        ph * h - 2
      )
    }
    this.pam(ctx, 'sit', 156, t, true)
  }

  /** The question never leaves the room: the AI lives in the computer */
  private local(ctx: CanvasRenderingContext2D, t: number) {
    const asked = 0.5
    const arrived = 1.5
    const answered = 3
    this.angel(ctx, t < arrived ? 'point' : 'front', t)
    // The computer, with its glass side
    this.block(ctx, '#33443d', 118, 15, 44, FLOOR - 15)
    this.block(ctx, INSIDE, 121, 18, 38, FLOOR - 24)
    this.block(ctx, GREEN, 122, FLOOR - 4, 4, 2)
    this.alien(ctx, 140, 28, t, t > arrived && t < answered)
    if (t > asked && t < arrived) {
      const x = 66 + ease(t, asked, arrived - asked) * 46
      this.bitmap(ctx, DOUBT, x, 24, AMBER, 2)
    }
    if (t > answered) {
      const x = 94 - ease(t, answered, 0.7) * 24
      this.paper(ctx, x, 8)
      this.bitmap(ctx, CHECK, x + 6, 17, '#1f9a50')
    }
    this.pam(ctx, 'sit', 92, t, true)
  }

  /** Something breaks, and the system goes back to an earlier copy */
  private rewind(ctx: CanvasRenderingContext2D, t: number) {
    const broken = 1.2
    const back = 2.6
    const isBroken = t > broken && t < back + 0.8
    this.angel(ctx, t > back + 0.8 ? 'wave' : isBroken ? 'front' : 'work', t)
    // The copies wait behind; one of them comes forward
    const forward = ease(t, back, 0.8)
    for (let i = 3; i > 0; i--) {
      const offset = (i - (i === 1 ? forward : 0)) * 5
      this.pane(ctx, '#3f8f5c', 72 + offset, 21 - offset, 54, 34)
    }
    const { x, y, w, h } = this.monitor(ctx, 72, 21, 54, 34)
    if (isBroken) {
      const isOn = Math.floor(t * 6) % 2 === 0 || this.still
      this.block(ctx, isOn ? '#5a1f24' : '#3a171b', x, y, w, h)
      this.bitmap(ctx, CROSS, x + w / 2 - 7, y + h / 2 - 8, RED, 3)
    } else {
      this.pane(ctx, GREEN, x + 1, y + 1, 23, h - 2)
      this.pane(ctx, VIOLET, x + 26, y + 1, w - 27, h - 2)
      if (t > back) this.bitmap(ctx, CHECK, x + 5, y + 9, GREEN, 2)
    }
    this.pam(ctx, isBroken ? 'sniff' : 'sit', 154, t, true)
  }

  private angel(ctx: CanvasRenderingContext2D, pose: AngelPose, t: number) {
    const isBlinking = pose === 'front' && !this.still && t % 3 > 2.85
    this.figure(ctx, this.sheet, isBlinking ? 'blink' : pose, ANGEL_X, t)
  }

  private figure(
    ctx: CanvasRenderingContext2D,
    sheet: HTMLCanvasElement,
    pose: AngelPose,
    x: number,
    t: number,
    isFacingLeft = false
  ) {
    const { w, h, top } = ANGEL_CELL
    const column = frameAt(ANGEL_POSES[pose], t)
    this.cell(ctx, sheet, column * w, top, w, h, x, isFacingLeft)
  }

  private pam(
    ctx: CanvasRenderingContext2D,
    pose: PamPose,
    x: number,
    t: number,
    isFacingLeft = false
  ) {
    const { w, h, top } = PAM_CELL
    const column = frameAt(PAM_POSES[pose], t)
    this.cell(ctx, this.sheet, column * w, top, w, h, x, isFacingLeft)
  }

  /** Feet on the floor, centred on `x` */
  private cell(
    ctx: CanvasRenderingContext2D,
    sheet: HTMLCanvasElement,
    sx: number,
    sy: number,
    w: number,
    h: number,
    x: number,
    isFacingLeft: boolean
  ) {
    ctx.save()
    ctx.translate(x, FLOOR - h)
    if (isFacingLeft) ctx.scale(-1, 1)
    ctx.drawImage(sheet, sx, sy, w, h, -w / 2, 0, w, h)
    ctx.restore()
  }

  /** The site's logo plays the AI: it isn't about any of them in particular */
  private alien(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    t: number,
    isBusy: boolean
  ) {
    const bob = Math.floor(t * (isBusy ? 7 : 1.5)) % 2
    this.bitmap(ctx, ALIEN, x - 13, y + bob * 2, GREEN, 2)
  }

  private block(
    ctx: CanvasRenderingContext2D,
    color: string,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  /** A window: its border and what is behind it */
  private pane(
    ctx: CanvasRenderingContext2D,
    color: string,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    this.block(ctx, color, x, y, w, h)
    this.block(ctx, DARK, x + 1, y + 1, w - 2, h - 2)
  }

  /** Draws a screen on its stand and tells where its inside is */
  private monitor(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) {
    const foot = y + h
    this.block(ctx, '#33443d', x + w / 2 - 4, foot, 8, FLOOR - foot)
    this.block(ctx, '#33443d', x + w / 2 - 12, FLOOR - 3, 24, 3)
    this.block(ctx, '#4a6157', x, y, w, h)
    this.block(ctx, DARK, x + 2, y + 2, w - 4, h - 4)
    return { x: x + 2, y: y + 2, w: w - 4, h: h - 4 }
  }

  private crate(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string
  ) {
    const left = Math.round(x)
    const top = Math.round(y)
    ctx.fillStyle = color
    ctx.fillRect(left, top, 24, 18)
    ctx.fillStyle = DARK
    ctx.fillRect(left + 2, top + 2, 20, 14)
    ctx.fillStyle = color
    ctx.fillRect(left + 5, top + 5, 9, 2)
    ctx.fillRect(left + 5, top + 9, 14, 2)
  }

  private paper(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const left = Math.round(x)
    const top = Math.round(y)
    ctx.fillStyle = PAPER
    ctx.fillRect(left, top, 19, 23)
    ctx.fillStyle = '#b9b6a6'
    ctx.fillRect(left + 3, top + 3, 13, 1)
    ctx.fillRect(left + 3, top + 6, 9, 1)
    ctx.fillRect(left + 3, top + 18, 11, 1)
  }

  private bitmap(
    ctx: CanvasRenderingContext2D,
    rows: string[],
    x: number,
    y: number,
    color: string,
    size = 1
  ) {
    ctx.fillStyle = color
    for (const [j, row] of rows.entries()) {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '#') continue
        ctx.fillRect(
          Math.round(x) + i * size,
          Math.round(y) + j * size,
          size,
          size
        )
      }
    }
  }
}
