/** Something they can stand on, in CSS pixels from the corner of the screen */
export interface Floor {
  left: number
  right: number
  top: number
}

/** A line of the page: it moves with it and it can leave the screen */
export interface Ledge extends Floor {
  id: string
}

/** Fall after being let go, in pixels of the drawings */
const GRAVITY = 420
/** Slower landings do not bounce */
const BOUNCE_FROM = 60
const BOUNCE = 0.3
const JUMP_S = 0.45
const JUMP_H = 14

/** Where the feet of one of them are, and how they get from floor to floor. */
export class Feet {
  /** The line where the visitor left them, even while it is out of reach */
  ledge: string | null = null
  y = 0
  private on: string | null = null
  private state: 'standing' | 'falling' | 'jumping' | 'held' = 'falling'
  private speed = 0
  private from = 0
  private progress = 0
  private hasStarted = false

  get isUp() {
    return this.state !== 'standing'
  }

  /** The line they are standing on, if it is one */
  get standingOn() {
    return this.isUp ? null : this.on
  }

  hold(y: number) {
    this.state = 'held'
    this.y = y
  }

  letGo(ledge: string | null) {
    this.ledge = ledge
    this.state = 'falling'
    this.speed = 0
  }

  /**
   * @param on - the line that `floor` belongs to, or null if it is the ground
   */
  update(floor: Floor, on: string | null, elapsed: number, scale: number) {
    if (!this.hasStarted) {
      this.hasStarted = true
      this.on = on
      this.state = 'standing'
    }
    if (this.state === 'held') return
    if (on !== this.on) {
      this.on = on
      const isBelow = floor.top >= this.y - 1
      this.state = isBelow ? 'falling' : 'jumping'
      this.speed = 0
      this.from = this.y
      this.progress = 0
    }
    if (this.state === 'falling') this.fall(floor.top, elapsed, scale)
    if (this.state === 'jumping') this.jump(floor.top, elapsed, scale)
    // The floor takes them along when the page moves
    if (this.state === 'standing') this.y = floor.top
  }

  private fall(top: number, elapsed: number, scale: number) {
    this.speed += GRAVITY * scale * elapsed
    this.y += this.speed * elapsed
    if (this.y < top) return
    const isHard = this.speed > BOUNCE_FROM * scale
    this.y = top
    this.speed = isHard ? -this.speed * BOUNCE : 0
    if (!isHard) this.state = 'standing'
  }

  private jump(top: number, elapsed: number, scale: number) {
    this.progress = Math.min(1, this.progress + elapsed / JUMP_S)
    const arc = Math.sin(this.progress * Math.PI) * JUMP_H * scale
    this.y = this.from + (top - this.from) * this.progress - arc
    if (this.progress === 1) this.state = 'standing'
  }
}
