import { ATLAS, type Light, type SpriteName } from './atlas'
import {
  type AvatarEvent,
  BLACKOUT_S,
  clamp,
  type Nudge,
  type PixelScene
} from './scene'

/** Size of the drawing, in its own pixels */
export const SCENE_W = 90
export const SCENE_H = 128

type Pose = 'standing' | 'seated'
type Pam = 'sitting' | 'leaving' | 'away' | 'returning'

interface Particle {
  fromX: number
  fromY: number
  toX: number
  toY: number
  drift: number
  wait: number
  color: string
}

const HEAD = { standing: { x: 34, y: 41 }, seated: { x: 32, y: 36 } } as const
const PAM = { x: 1, ground: 120, speed: 64, exitX: SCENE_W + 4, enterX: -44 }
const DESK_TOP = 90
// The middle of the laptop's upper edge
const LAPTOP = { x: 50, y: 74 }
const MORPH_S = 0.6
const GREETING_S = 3.2
// How long he stays at the desk after the conversation goes quiet
const LINGER_S = 12
const NUDGE_S = 3.6
const PHOSPHOR = '#54e082'

export const lightAt = (hour: number): Light =>
  hour >= 7 && hour < 20 ? 'day' : 'night'

/**
 * Angel's office. Feed it what happens in the chat with `react` and paint
 * it with `draw`; times are in seconds and only have to grow.
 */
export class OfficeScene implements PixelScene {
  private now = 0
  private pose: Pose = 'standing'
  private morph: { since: number; particles: Particle[] } | null = null
  private thinking = false
  private speaking = false
  private speakingUntil = 0
  private typingUntil = 0
  private brokenSince = Number.NEGATIVE_INFINITY
  private waveUntil = GREETING_S
  private seatedUntil = 0
  private callingUntil = 0
  private jumpingUntil = 0
  private asleep = false
  private startledAt = Number.NEGATIVE_INFINITY
  private pamPokedAt = Number.NEGATIVE_INFINITY
  private pam: Pam = 'sitting'
  private pamSince = 0
  private note = false
  private noteUntil = 0
  private gaze: -1 | 0 | 1 = 0

  /**
   * @param sheet the atlas image
   * @param pixels the atlas' raw pixels, to take the figures apart
   * @param still no movement at all: every state is a single picture
   */
  constructor(
    private readonly sheet: CanvasImageSource,
    private readonly pixels: ImageData,
    private readonly still = false
  ) {}

  react(event: AvatarEvent) {
    const { now } = this
    if (event.type === 'nudge') {
      this.nudge(event.nudge)
      return
    }
    this.attend()
    switch (event.type) {
      case 'typing':
        this.typingUntil = now + 1.2
        this.waveUntil = Math.min(this.waveUntil, now)
        break
      case 'asked':
        this.thinking = true
        this.speaking = false
        this.speakingUntil = 0
        this.brokenSince = Number.NEGATIVE_INFINITY
        this.noteUntil = 0
        this.note = false
        if (this.pam === 'sitting') this.setPam('leaving')
        break
      case 'answering':
        this.thinking = false
        this.speaking = true
        this.note = event.hasNotes
        break
      case 'answered':
        // The text arrives faster than anyone could say it
        this.speaking = false
        this.thinking = false
        this.speakingUntil = now + clamp(event.length * 0.03, 1.2, 7)
        this.noteUntil = this.speakingUntil + 1
        break
      case 'failed':
        this.thinking = false
        this.speaking = false
        this.note = false
        this.speakingUntil = 0
        this.brokenSince = now
        break
    }
    if (event.type !== 'typing') {
      this.seatedUntil = Math.max(now, this.speakingUntil) + LINGER_S
    }
  }

  /** Nobody is using the chat: do something about it */
  private nudge(nudge: Nudge) {
    const { now } = this
    if (nudge === 'sleep') {
      this.asleep = true
      return
    }
    this.callingUntil = now + NUDGE_S
    if (nudge === 'insist') this.jumpingUntil = now + NUDGE_S
    if (nudge === 'fetch' && this.pam === 'sitting') {
      this.note = true
      this.noteUntil = now + 14
      if (!this.still) this.setPam('leaving')
    }
  }

  /** Someone is there: stop calling, and wake up if it took them long */
  private attend() {
    this.callingUntil = 0
    this.jumpingUntil = 0
    if (!this.asleep) return
    this.asleep = false
    this.startledAt = this.now
    this.seatedUntil = this.now + LINGER_S
  }

  lookAt(x: number) {
    this.gaze = x < 0.15 ? -1 : x > 0.85 ? 1 : 0
  }

  poke(x: number, y: number) {
    if (this.pam === 'sitting' && x < 32 && y > 82) {
      this.pamPokedAt = this.now
      return
    }
    const wasAsleep = this.asleep
    this.attend()
    this.waveUntil = this.now + 1.6
    if (wasAsleep) {
      // Gets up first: he only waves on his feet
      this.seatedUntil = 0
      this.waveUntil += MORPH_S
    }
  }

  draw(ctx: CanvasRenderingContext2D, now: number, light: Light) {
    this.now = now
    this.update(light)
    const lamp = this.isPowerOut ? 'night' : light
    ctx.clearRect(0, 0, SCENE_W, SCENE_H)
    this.drawSky(ctx, light)
    this.sprite(ctx, 'room', lamp, 0, 0)
    // The night drawing has a rim around it
    const rim = lamp === 'night' ? 1 : 0
    this.sprite(ctx, 'chair', lamp, 31 - rim, 47 - rim)
    if (this.pose === 'seated' && !this.morph) this.drawAngel(ctx, lamp)
    this.sprite(ctx, 'desk', lamp, 0, 74)
    if (this.pose === 'seated' && !this.isBroken) {
      this.sprite(ctx, 'lid', lamp, 44, 76)
    }
    if (this.pose === 'standing' && !this.morph) this.drawAngel(ctx, lamp)
    if (this.morph) this.drawMorph(ctx)
    this.drawPam(ctx, lamp)
    if (this.isBroken) this.drawBreakdown(ctx)
    else this.drawBubble(ctx)
    if (this.asleep && !this.morph) this.drawSnore(ctx)
  }

  // ----- what everyone is doing -----

  private get brokenFor() {
    return this.now - this.brokenSince
  }

  private get isBroken() {
    return this.brokenFor < BLACKOUT_S
  }

  /** The light goes, comes back for a moment and goes again */
  private get isPowerOut() {
    if (!this.isBroken) return false
    if (this.still) return true
    const t = this.brokenFor
    return (t > 0.15 && t < 0.4) || (t > 0.8 && t < BLACKOUT_S - 0.6)
  }

  private get isTalking() {
    return this.speaking || this.now < this.speakingUntil
  }

  private update(light: Light) {
    const { now } = this
    const wanted: Pose =
      this.thinking || this.isTalking || this.asleep || now < this.seatedUntil
        ? 'seated'
        : 'standing'

    if (this.morph && now - this.morph.since > MORPH_S) this.morph = null
    if (wanted !== this.pose && !this.morph) {
      if (!this.still) {
        this.morph = { since: now, particles: this.takeApart(wanted, light) }
      }
      this.pose = wanted
    }

    if (this.still) {
      this.pam = 'sitting'
      return
    }
    const walked = (now - this.pamSince) * PAM.speed
    if (this.pam === 'leaving' && PAM.x + walked > PAM.exitX) {
      this.setPam('away')
    } else if (this.pam === 'away' && !this.thinking) {
      this.setPam('returning')
    } else if (this.pam === 'returning' && PAM.enterX + walked >= PAM.x) {
      this.setPam('sitting')
    }
  }

  private setPam(next: Pam) {
    this.pam = next
    this.pamSince = this.now
  }

  // ----- drawing -----

  private sprite(
    ctx: CanvasRenderingContext2D,
    name: SpriteName,
    light: Light,
    x: number,
    y: number
  ) {
    const [sx, sy, w, h] = ATLAS[name][light]
    ctx.drawImage(this.sheet, sx, sy, w, h, Math.round(x), Math.round(y), w, h)
  }

  /** The figures have one empty pixel around them */
  private figure(
    ctx: CanvasRenderingContext2D,
    name: SpriteName,
    light: Light,
    x: number,
    y: number
  ) {
    this.sprite(ctx, name, light, x - 1, y - 1)
  }

  private drawSky(ctx: CanvasRenderingContext2D, light: Light) {
    const isDay = light === 'day'
    const bands = isDay
      ? ['#5cb2ec', '#6bbbee', '#7bc4f0', '#8accf1', '#9ad5f3', '#a9ddf5']
      : ['#0c102c', '#111434', '#17183c', '#1c1c44', '#22204c', '#272454']
    bands.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(8, 14 + i * 7, 24, 7)
    })
    const dot = (x: number, y: number, w: number, h: number) =>
      ctx.fillRect(x, y, w, h)

    if (isDay) {
      ctx.fillStyle = '#ffe26e'
      dot(23, 17, 5, 7)
      dot(22, 18, 7, 5)
      ctx.fillStyle = '#fafcfc'
      const drift = this.still ? 0 : this.now * 1.5
      for (const [start, y] of [
        [10, 27],
        [30, 20]
      ]) {
        const x = Math.round(((start + drift) % 38) + 1)
        // Only through the glass
        for (let i = 0; i < 8; i++) {
          const px = x + i
          if (px < 8 || px > 31) continue
          dot(px, y, 1, 2)
          if (i > 1 && i < 6) dot(px, y - 1, 1, 1)
        }
      }
    } else {
      ctx.fillStyle = '#e6ecff'
      const stars = [
        [12, 17],
        [17, 24],
        [30, 31],
        [13, 36],
        [24, 37]
      ]
      stars.forEach(([x, y], i) => {
        if (this.still || (this.now * 0.4 + i * 0.27) % 1 > 0.12)
          dot(x, y, 1, 1)
      })
      ctx.fillStyle = '#f0f0d6'
      ;[
        [24, 17, 3],
        [23, 18, 3],
        [22, 19, 3],
        [22, 20, 3],
        [22, 21, 3],
        [23, 22, 6],
        [24, 23, 4]
      ].forEach(([x, y, w]) => {
        dot(x, y, w, 1)
      })
    }

    for (const [x, h] of [
      [8, 9],
      [12, 14],
      [18, 7],
      [21, 11],
      [26, 16]
    ]) {
      ctx.fillStyle = isDay ? '#6c86a0' : '#121428'
      dot(x, 51 - h, 6, h)
      if (isDay) continue
      ctx.fillStyle = '#ffd068'
      for (let y = 53 - h; y < 50; y += 3) {
        dot(x + 1, y, 1, 1)
        dot(x + 3, y, 1, 1)
      }
    }
  }

  private drawAngel(ctx: CanvasRenderingContext2D, light: Light) {
    const { now, pose, still } = this
    const { x, y } = HEAD[pose]
    const busy = this.thinking || this.isTalking
    // Breathing, or typing away at the laptop
    const pace = busy ? 5 : this.asleep ? 0.6 : 1.2
    const bob = !still && pose === 'seated' ? Math.floor(now * pace) % 2 : 0
    // A bang, or a visitor after a nap, makes him jump off the chair
    const bang = Math.min(this.brokenFor, now - this.startledAt)
    const jump = bang < 0.4 ? Math.sin((bang / 0.4) * Math.PI) * 5 : 0
    const bounce =
      now < this.jumpingUntil ? Math.abs(Math.sin(now * 2.2 * Math.PI)) * 7 : 0
    const top = Math.round(y + bob - (still ? 0 : jump + bounce))

    if (pose === 'standing' && !still && now < this.callingUntil) {
      this.drawCalling(ctx, light, x, top)
      return
    }

    if (pose === 'standing' && !still && now < this.waveUntil) {
      this.figure(ctx, this.wavingFrame, light, x, top)
    } else {
      this.figure(ctx, pose, light, x, top)
    }

    if (still && !this.asleep) return
    const eyes = this.eyes()
    if (eyes) this.figure(ctx, eyes, light, x + 12, top + 15)
    const isStunned = this.brokenFor < 1.6 || now - this.startledAt < 0.8
    if (isStunned || (this.isTalking && Math.floor(now * 9) % 2 === 0)) {
      this.figure(ctx, 'mouth', light, x + 16, top + 24)
    }
  }

  private get wavingFrame() {
    const frames = [
      'waving1',
      'waving2',
      'waving3',
      'waving2',
      'waving1',
      'waving0'
    ] as const
    return frames[Math.floor(this.now * 10) % frames.length]
  }

  /** Waves with the arm on the chat's side: the same drawings, mirrored */
  private drawCalling(
    ctx: CanvasRenderingContext2D,
    light: Light,
    x: number,
    top: number
  ) {
    const width = ATLAS.standing.day[2] - 2
    ctx.save()
    ctx.translate(2 * x + width, 0)
    ctx.scale(-1, 1)
    this.figure(ctx, this.wavingFrame, light, x, top)
    this.figure(ctx, 'eyesRight', light, x + 12, top + 15)
    if (Math.floor(this.now * 9) % 2 === 0) {
      this.figure(ctx, 'mouth', light, x + 16, top + 24)
    }
    ctx.restore()
  }

  private drawSnore(ctx: CanvasRenderingContext2D) {
    for (let i = 0; i < 3; i++) {
      const u = this.still ? 0.2 + i * 0.3 : (this.now * 0.3 + i / 3) % 1
      const size = 3 + Math.round(u * 3)
      const x = Math.round(65 + u * 14 + Math.sin(u * 9) * 1.5)
      const y = Math.round(42 - u * 26)
      ctx.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1
      // A dark edge keeps it readable in front of the books
      for (const [color, dx, dy] of [
        ['#141c17', 1, 1],
        ['#ffffff', 0, 0]
      ] as const) {
        ctx.fillStyle = color
        ctx.fillRect(x + dx, y + dy, size, 1)
        ctx.fillRect(x + dx, y + dy + size - 1, size, 1)
        for (let k = 1; k < size - 1; k++) {
          ctx.fillRect(x + dx + size - 1 - k, y + dy + k, 1, 1)
        }
      }
      ctx.globalAlpha = 1
    }
  }

  private eyes(): SpriteName | null {
    if (this.asleep) return 'eyesShut'
    if (this.isBroken) {
      // From one side to the other, looking for whoever did that
      return Math.floor(this.now * 2.5) % 2 ? 'eyesLeft' : 'eyesRight'
    }
    if (this.now % 3.1 > 2.98) return 'eyesShut'
    // While someone types he looks at the chat
    const gaze = this.now < this.typingUntil ? -1 : this.gaze
    if (this.thinking || gaze === 0) return null
    return gaze < 0 ? 'eyesLeft' : 'eyesRight'
  }

  private drawPam(ctx: CanvasRenderingContext2D, light: Light) {
    const { now, pam, still } = this
    if (pam === 'away') return
    const holdsNote =
      this.note && pam !== 'leaving' && (this.speaking || now < this.noteUntil)

    if (pam === 'sitting') {
      const excited = now < this.typingUntil || now - this.pamPokedAt < 1.6
      const wag = still ? 0 : Math.floor(now * (excited ? 10 : 4)) % 2
      const petted = now - this.pamPokedAt
      const hop =
        !still && petted < 0.5
          ? Math.abs(Math.sin(petted * 4 * Math.PI)) * 4
          : 0
      const top = PAM.ground - (ATLAS.pam0.day[3] - 2) - hop
      if (!still && petted < 1.2) {
        this.figure(ctx, 'heart', light, PAM.x + 22, top - 4 - petted * 10)
      }
      this.figure(ctx, wag ? 'pam1' : 'pam0', light, PAM.x, top)
      if (holdsNote) this.figure(ctx, 'note', light, PAM.x + 6, top + 15)
      return
    }

    const walked = (now - this.pamSince) * PAM.speed
    const x = (pam === 'leaving' ? PAM.x : PAM.enterX) + walked
    const frames = ['pamWalk0', 'pamWalk1', 'pamWalk2', 'pamWalk3'] as const
    const frame = frames[Math.floor(now * 10) % 4]
    const top = PAM.ground - (ATLAS[frame].day[3] - 2)
    this.figure(ctx, frame, light, x, top)
    if (holdsNote) this.figure(ctx, 'note', light, x + 35, top + 10)
  }

  private drawBubble(ctx: CanvasRenderingContext2D) {
    if (this.morph || !this.thinking) return
    const x = 62
    const y = 37
    ctx.fillStyle = '#0a0e0e'
    ctx.fillRect(x, y, 19, 11)
    ctx.fillRect(x - 2, y + 7, 2, 3)
    ctx.fillStyle = PHOSPHOR
    ctx.fillRect(x + 1, y, 17, 1)
    ctx.fillRect(x + 1, y + 10, 17, 1)
    ctx.fillRect(x, y + 1, 1, 9)
    ctx.fillRect(x + 18, y + 1, 1, 9)
    for (let i = 0; i < 3; i++) {
      const up = !this.still && Math.floor(this.now * 6) % 4 === i ? 1 : 0
      ctx.fillRect(x + 3 + i * 5, y + 5 - up, 3, 2)
    }
  }

  /** The laptop blows up: no light, a red cross, sparks, fire and smoke */
  private drawBreakdown(ctx: CanvasRenderingContext2D) {
    const t = this.brokenFor
    if (this.isPowerOut) {
      ctx.fillStyle = 'rgba(6, 4, 14, 0.38)'
      ctx.fillRect(0, 0, SCENE_W, SCENE_H)
    }

    ctx.fillStyle = '#191e2a'
    ctx.fillRect(LAPTOP.x - 6, LAPTOP.y + 2, 13, 13)
    if (this.still || Math.floor(t * 2.5) % 2 === 0) {
      ctx.fillStyle = '#ff5a50'
      for (let i = 0; i < 9; i++) {
        ctx.fillRect(LAPTOP.x - 5 + i, LAPTOP.y + 4 + i, 2, 1)
        ctx.fillRect(LAPTOP.x + 3 - i, LAPTOP.y + 4 + i, 2, 1)
      }
    }
    if (this.still) return

    if (t > 0.25 && t < BLACKOUT_S - 0.9) this.drawFire(ctx, t)
    this.drawSmoke(ctx, t)
    if (t < 0.7) {
      for (let i = 0; i < 16; i++) {
        const angle = Math.PI * (1.08 + (0.84 * i) / 15)
        const speed = 34 + ((i * 37) % 30)
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#ffd84a'
        ctx.fillRect(
          Math.round(LAPTOP.x + Math.cos(angle) * speed * t),
          Math.round(LAPTOP.y + Math.sin(angle) * speed * t + 60 * t * t),
          1,
          1
        )
      }
    }
  }

  private drawFire(ctx: CanvasRenderingContext2D, t: number) {
    // Its light on the room, in three steps
    ctx.fillStyle = 'rgba(255, 138, 52, 0.1)'
    const breath = Math.floor(t * 8) % 2
    for (const radius of [30, 21, 13]) {
      const size = radius + breath
      for (let dy = -size; dy <= size; dy++) {
        const half = Math.round(Math.sqrt(size * size - dy * dy))
        ctx.fillRect(LAPTOP.x - half, LAPTOP.y - 3 + dy, half * 2, 1)
      }
    }
    const frame = Math.floor(t * 10)
    const heights = [3, 5, 8, 10, 11, 9, 7, 5, 3]
    heights.forEach((height, i) => {
      const flicker = ((frame * 7 + i * 5) % 4) - 1
      const tall = Math.max(2, height + flicker)
      const x = LAPTOP.x - 4 + i
      ctx.fillStyle = '#f0522e'
      ctx.fillRect(x, LAPTOP.y - tall, 1, tall)
      ctx.fillStyle = '#ff9d2e'
      ctx.fillRect(x, LAPTOP.y - Math.round(tall * 0.65), 1, tall * 0.65)
      if (i < 2 || i > 6) return
      ctx.fillStyle = '#ffe98a'
      ctx.fillRect(x, LAPTOP.y - Math.round(tall * 0.3), 1, tall * 0.3)
    })
  }

  private drawSmoke(ctx: CanvasRenderingContext2D, t: number) {
    const LIFE = 1.8
    for (let i = 0; i < 11; i++) {
      const age = t - 0.2 - i * 0.28
      if (age < 0 || age > LIFE) continue
      const u = age / LIFE
      const size = Math.round(3 + u * 6)
      const sway = Math.sin(age * 3 + i * 2) * (2 + u * 5)
      const x = Math.round(LAPTOP.x + 6 + sway + u * 6 - size / 2)
      const y = Math.round(LAPTOP.y - 6 - u * 62)
      const grey = i % 2 ? 92 : 120
      ctx.fillStyle = `rgba(${grey}, ${grey}, ${grey + 10}, ${0.75 * (1 - u)})`
      ctx.fillRect(x + 1, y, size - 2, size)
      ctx.fillRect(x, y + 1, size, size - 2)
    }
  }

  // ----- from one pose to the other, pixel by pixel -----

  private solidPixels(name: Pose, light: Light) {
    const [sx, sy, w, h] = ATLAS[name][light]
    const { data, width } = this.pixels
    const { x, y } = HEAD[name]
    // The desk hides the lower part of the seated figure
    const rows = name === 'seated' ? Math.min(h, DESK_TOP - y) : h
    const found: { x: number; y: number; color: string }[] = []
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < w; col++) {
        const i = ((sy + row) * width + sx + col) * 4
        if (data[i + 3] < 128) continue
        found.push({
          x: x - 1 + col,
          y: y - 1 + row,
          color: `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`
        })
      }
    }
    return found
  }

  private takeApart(next: Pose, light: Light): Particle[] {
    const from = this.solidPixels(this.pose, light)
    const to = this.solidPixels(next, light)
    return Array.from({ length: Math.max(from.length, to.length) }, (_, i) => {
      const a = from[i % from.length]
      const b = to[i % to.length]
      return {
        fromX: a.x,
        fromY: a.y,
        toX: b.x,
        toY: b.y,
        drift: (Math.random() - 0.5) * 34,
        wait: Math.random() * 0.35,
        color: i % 5 === 0 ? PHOSPHOR : b.color
      }
    })
  }

  private drawMorph(ctx: CanvasRenderingContext2D) {
    if (!this.morph) return
    const progress = (this.now - this.morph.since) / MORPH_S
    for (const p of this.morph.particles) {
      const u = clamp((progress - p.wait) / 0.65, 0, 1)
      const eased = u * u * (3 - 2 * u)
      const arc = Math.sin(Math.PI * eased)
      ctx.fillStyle = p.color
      ctx.fillRect(
        Math.round(p.fromX + (p.toX - p.fromX) * eased + p.drift * arc),
        Math.round(p.fromY + (p.toY - p.fromY) * eased - 10 * arc),
        1,
        1
      )
    }
  }
}
