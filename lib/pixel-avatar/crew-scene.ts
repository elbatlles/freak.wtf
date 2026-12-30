import type { Light } from './atlas'
import sheet from './images/chat-crew.webp'
import { type AvatarEvent, BLACKOUT_S, clamp, type PixelScene } from './scene'

export const CREW_SRC = sheet.src

/** Size of the drawing, in its own pixels. Its last row is the chat's edge. */
export const CREW_W = 120
export const CREW_H = 44

const SPRITES = {
  claude: [0, 0, 30, 25],
  codex: [31, 0, 30, 35],
  codexOut: [62, 0, 30, 35],
  gemini: [93, 0, 26, 29],
  geminiOut: [120, 0, 26, 29],
  heart: [147, 0, 7, 6]
} as const

type Member = 'claude' | 'codex' | 'gemini'
interface Spot {
  x: number
  y: number
}

const MEMBERS: Member[] = ['claude', 'codex', 'gemini']
const ARRIVES: Record<Member, number> = { claude: 0.5, codex: 1.2, gemini: 0.8 }
// How long they keep jumping when Angel insists
const ROWDY_S = 3.2
// The part of Codex that stays behind the chat while nobody asks anything
const CODEX_HIDDEN = 13

/** Claude, Codex and Gemini hanging around on top of the chat. */
export class CrewScene implements PixelScene {
  private now = 0
  private thinking = false
  private typingUntil = 0
  private cheerSince = Number.NEGATIVE_INFINITY
  private rowdySince = Number.NEGATIVE_INFINITY
  private brokenSince = Number.NEGATIVE_INFINITY
  private poked: { who: Member; since: number } | null = null
  private codexHidden: number = CODEX_HIDDEN

  /** @param still no movement at all: every state is a single picture */
  constructor(
    private readonly sheet: CanvasImageSource,
    private readonly still = false
  ) {}

  react(event: AvatarEvent) {
    switch (event.type) {
      case 'nudge':
        if (event.nudge === 'sleep') break
        // Everyone jumps once, or keeps at it when Angel insists
        this.typingUntil = this.now + 4
        if (event.nudge === 'insist') this.rowdySince = this.now
        else this.cheerSince = this.now
        break
      case 'typing':
        this.typingUntil = this.now + 1.2
        this.rowdySince = Number.NEGATIVE_INFINITY
        break
      case 'asked':
        this.thinking = true
        this.brokenSince = Number.NEGATIVE_INFINITY
        break
      case 'answering':
        this.thinking = false
        break
      case 'answered':
        this.thinking = false
        this.cheerSince = this.now
        break
      case 'failed':
        this.thinking = false
        this.brokenSince = this.now
        break
    }
  }

  poke(x: number, y: number) {
    const who = MEMBERS.find(name => {
      const spot = this.spot(name)
      const [, , w, h] = SPRITES[name]
      return x >= spot.x && x < spot.x + w && y >= spot.y && y < spot.y + h
    })
    if (who) this.poked = { who, since: this.now }
  }

  draw(ctx: CanvasRenderingContext2D, now: number, _light: Light) {
    this.now = now
    const awake = this.thinking || now < this.typingUntil || this.isBroken
    this.codexHidden += ((awake ? 0 : CODEX_HIDDEN) - this.codexHidden) * 0.25
    if (this.still) this.codexHidden = 0

    ctx.clearRect(0, 0, CREW_W, CREW_H)
    for (const name of MEMBERS) this.drawMember(ctx, name)
    this.drawHeart(ctx)
  }

  private get isBroken() {
    return this.now - this.brokenSince < BLACKOUT_S
  }

  private hop(who: Member, index: number) {
    const poke = this.poked?.who === who ? this.now - this.poked.since : 9
    // After an answer they celebrate one after the other
    const cheer = this.now - this.cheerSince - index * 0.12
    const rowdy = this.now - this.rowdySince - index * 0.12
    const again = rowdy > 0 && rowdy < ROWDY_S ? rowdy % 0.8 : cheer
    const since = poke < 0.5 ? poke : again
    if (this.still || since < 0 || since > 0.5) return 0
    return Math.abs(Math.sin(since * 4 * Math.PI)) * 5
  }

  private spot(name: Member): Spot {
    const { now, still, thinking } = this
    const floor = CREW_H - SPRITES[name][3]
    const arrived = still ? 1 : clamp((now - ARRIVES[name]) / 0.35, 0, 1)
    const missing = (1 - arrived) ** 2
    const broken = this.isBroken ? now - this.brokenSince : -1

    if (name === 'claude') {
      if (still) return { x: 8, y: floor }
      // Strolls along the edge; when there is work he stomps on the spot
      const lap = (now * 0.09) % 1
      const x = 2 + 18 * (lap < 0.5 ? lap * 2 : 2 - lap * 2)
      const step = Math.floor(now * (thinking ? 9 : 5)) % 2
      const jolt =
        broken >= 0 && broken < 0.5 ? Math.sin(broken * 2 * Math.PI) * 14 : 0
      const lift = broken >= 0 ? jolt : step + this.hop(name, 0)
      return { x, y: floor - lift - missing * 50 }
    }

    if (name === 'codex') {
      if (still) return { x: 47, y: floor }
      const shake = broken >= 0 && broken < 0.9 ? Math.floor(now * 16) % 2 : 0
      const nod = broken >= 0 ? 2 : Math.floor(now * (thinking ? 4 : 1.1)) % 2
      const y = floor + this.codexHidden + nod + missing * 40
      return { x: 47 + shake, y: y - this.hop(name, 1) }
    }

    if (still) return { x: 88, y: broken >= 0 ? floor : 6 }
    if (broken >= 0) {
      // Out of energy: drops onto the chat and bounces once
      const fall = clamp(broken / 0.3, 0, 1) ** 2
      const bounce =
        broken > 0.3 && broken < 0.6
          ? Math.sin(((broken - 0.3) / 0.3) * Math.PI) * 4
          : 0
      return { x: 88, y: 6 + (floor - 6) * fall - bounce }
    }
    const float = Math.sin(now * (thinking ? 5 : 1.8)) * 2.5
    const sway = Math.sin(now * (thinking ? 2.5 : 0.7)) * 3
    return {
      x: 88 + sway + missing * 40,
      y: 6 + float - this.hop(name, 2)
    }
  }

  private drawMember(ctx: CanvasRenderingContext2D, name: Member) {
    const { x, y } = this.spot(name)
    const isOut = this.isBroken
    const sprite =
      isOut && name === 'codex'
        ? 'codexOut'
        : isOut && name === 'gemini'
          ? 'geminiOut'
          : name
    const [sx, sy, w, h] = SPRITES[sprite]
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    if (name === 'claude' && isOut) {
      // On his back, legs in the air
      ctx.translate(0, h)
      ctx.scale(1, -1)
    }
    ctx.drawImage(this.sheet, sx, sy, w, h, 0, 0, w, h)
    ctx.restore()
  }

  private drawHeart(ctx: CanvasRenderingContext2D) {
    if (!this.poked || this.still) return
    const age = this.now - this.poked.since
    if (age > 1.1) return
    const { x, y } = this.spot(this.poked.who)
    const [sx, sy, w, h] = SPRITES.heart
    ctx.drawImage(
      this.sheet,
      sx,
      sy,
      w,
      h,
      Math.round(x + 21),
      Math.round(Math.max(0, y - 2 - age * 9)),
      w,
      h
    )
  }
}
