import { type Action, DURATION_S, type Side } from './actions'
import type { AngelPose, PamPose } from './poses'

/** The screen as they feel it, in CSS pixels from its top left corner */
export interface World {
  width: number
  /** What they walk on: the bottom of the screen or the edge of the footer */
  ground: number
  /** CSS pixels for each pixel of the drawings */
  scale: number
  /** Where something on the page is right now, or null if it is out of reach */
  findSpot: (id: string) => { left: number; top: number; width: number } | null
}

interface Figure<Pose> {
  x: number
  y: number
  pose: Pose
  isFacingLeft: boolean
}

export interface Frame {
  angel: Figure<AngelPose>
  pam: Figure<PamPose>
  /** Neither of them can be seen */
  isAway: boolean
}

// In pixels of the drawings, and per second
const WALK = 34
const TROT = 62
const LEASH = 38
const MARGIN = 24
/** From his middle to the hand he points with */
const REACH = 13
/** Wide things are met near their start, where their title is */
const NEAR = 90
const HEIGHT = 62

/** Fall after being let go, in pixels of the drawings */
const GRAVITY = 420
/** Slower landings do not bounce */
const BOUNCE_FROM = 60
const BOUNCE = 0.3

const HOP_S = 0.45
const RISE_S = 0.4
/** Longest walk before giving up on whatever was at the end of it */
const PATIENCE_S = 40

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max))

const approach = (from: number, to: number, step: number) =>
  Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step

export type Who = 'angel' | 'pam'

/** One of them off the ground because somebody lifted them, in CSS pixels */
class Air {
  height = 0
  private speed = 0

  get isUp() {
    return this.height > 0
  }

  lift(height: number) {
    this.height = Math.max(0, height)
    this.speed = 0
  }

  fall(elapsed: number, scale: number) {
    if (!this.isUp) return
    this.speed -= GRAVITY * scale * elapsed
    this.height += this.speed * elapsed
    if (this.height > 0) return
    const isHard = this.speed < -BOUNCE_FROM * scale
    this.speed = isHard ? -this.speed * BOUNCE : 0
    this.height = isHard ? this.speed * elapsed : 0
  }
}

const SIDE_AT: Record<Side, number> = { left: 0.12, centre: 0.5, right: 0.88 }

/**
 * Moves Angel and Pam: gets them where an action happens and acts it out. It
 * does not choose anything, and it does not know about the page's elements.
 */
export class Body {
  private now = 0
  private angelX: number | null = null
  private pamX = 0
  private isAngelFacingLeft = false
  private isPamFacingLeft = false
  private action: Action = { type: 'rest' }
  private startedAt = 0
  /** When he got where the action happens */
  private inPlaceAt: number | null = null
  /** 0 on the ground, 1 on top of the thing she sniffs */
  private climb = 0
  private perchY: number | null = null
  private pamPettedAt = Number.NEGATIVE_INFINITY
  /** 0 below the screen, 1 standing on the ground */
  private presence = 0
  private isWanted = false
  /** Who is being dragged, and where their feet should be */
  private held: { who: Who; x: number; y: number } | null = null
  private air = { angel: new Air(), pam: new Air() }

  perform(action: Action) {
    this.action = action
    this.startedAt = this.now
    this.inPlaceAt = null
  }

  /** Bring them to the screen, or send them away */
  show(isWanted: boolean) {
    this.isWanted = isWanted
  }

  /** Somebody drags one of them around: it is where the feet go */
  carry(who: Who, x: number, y: number) {
    this.held = { who, x, y }
  }

  letGo() {
    this.held = null
  }

  petPam() {
    this.pamPettedAt = this.now
  }

  /** Nothing left to do: time to decide something else */
  get isDone() {
    return (
      this.inPlaceAt !== null &&
      this.now - this.inPlaceAt >= DURATION_S[this.action.type]
    )
  }

  /** He is where the action happens, so he can talk about it */
  get isInPlace() {
    return this.inPlaceAt !== null
  }

  update(now: number, world: World): Frame {
    const elapsed = clamp(now - this.now, 0, 0.25)
    this.now = now
    const { width, ground, scale } = world
    const margin = MARGIN * scale
    this.angelX ??= width * 0.75
    this.angelX = clamp(this.angelX, margin, width - margin)
    this.presence = approach(
      this.presence,
      this.isWanted ? 1 : 0,
      elapsed / RISE_S
    )

    const held = this.held
    if (held) this.air[held.who].lift(ground - held.y)
    if (held?.who !== 'angel') this.air.angel.fall(elapsed, scale)
    if (held?.who !== 'pam') this.air.pam.fall(elapsed, scale)
    const isInHands = held?.who === 'angel'
    const isBusy = held !== null || this.air.angel.isUp || this.air.pam.isUp

    // Nothing begins until everybody is back on the ground
    if (isBusy) this.inPlaceAt = null

    const goal = isBusy ? this.angelX : this.goal(world)
    if (goal === null || (!isBusy && now - this.startedAt > PATIENCE_S)) {
      // What he was going to is no longer there
      if (this.action.type !== 'sleep') this.finish()
    }
    const target = clamp(goal ?? this.angelX, margin, width - margin)
    const isWalking = Math.abs(target - this.angelX) > 1
    if (isInHands) {
      const x = clamp(held.x, margin, width - margin)
      if (Math.abs(x - this.angelX) > 1) {
        this.isAngelFacingLeft = x < this.angelX
      }
      this.angelX = x
    } else if (isWalking) {
      this.isAngelFacingLeft = target < this.angelX
      this.angelX = approach(this.angelX, target, elapsed * WALK * scale)
    } else if (!isBusy) {
      this.inPlaceAt ??= now
      if (this.action.type === 'point') this.isAngelFacingLeft = false
    }

    const pam = this.movePam(world, isWalking, elapsed)
    const sunk = (1 - this.presence) ** 2 * HEIGHT * scale
    return {
      angel: {
        x: this.angelX,
        y: ground + sunk - this.hop(scale) - this.air.angel.height,
        // In the air he kicks his legs
        pose:
          isWalking || isInHands || this.air.angel.isUp
            ? 'walk'
            : this.angelPose(),
        isFacingLeft: this.isAngelFacingLeft
      },
      pam: { ...pam, y: pam.y + sunk },
      isAway: this.presence === 0
    }
  }

  private finish() {
    this.inPlaceAt = Math.min(
      this.inPlaceAt ?? this.now,
      this.now - DURATION_S[this.action.type]
    )
  }

  /** Where he has to be, or null if it is not possible any more */
  private goal({ width, scale, findSpot }: World) {
    const { action } = this
    const here = this.angelX ?? 0
    if (action.type === 'walk') return width * SIDE_AT[action.to]
    if (action.type !== 'point' && action.type !== 'sniff') return here
    const spot = findSpot(action.spot)
    if (!spot) return null
    const middle = spot.left + Math.min(spot.width / 2, NEAR * scale)
    return action.type === 'point'
      ? middle - REACH * scale
      : middle - LEASH * scale
  }

  private angelPose(): AngelPose {
    const { type } = this.action
    switch (type) {
      case 'wave':
      case 'point':
      case 'read':
      case 'work':
      case 'sleep':
        return this.isDone ? 'front' : type
      default:
        return this.now % 3.1 > 2.95 ? 'blink' : 'front'
    }
  }

  private hop(scale: number) {
    if (this.action.type !== 'jump' || this.inPlaceAt === null || this.isDone) {
      return 0
    }
    const t = this.now - this.inPlaceAt
    return Math.abs(Math.sin((t / 0.7) * 2 * Math.PI)) * 9 * scale
  }

  private movePam(
    { width, ground, scale, findSpot }: World,
    isAngelWalking: boolean,
    elapsed: number
  ): Figure<PamPose> {
    const { action } = this
    const angelX = this.angelX ?? 0
    const margin = MARGIN * scale
    const spot =
      action.type === 'sniff' && !this.isDone ? findSpot(action.spot) : null

    let target = angelX + (this.isAngelFacingLeft ? -LEASH : LEASH) * scale
    // Without room ahead she waits on his other side
    if (target < margin || target > width - margin) {
      target = 2 * angelX - target
    }
    if (spot) {
      target = clamp(
        spot.left + Math.min(spot.width / 2, NEAR * scale),
        margin,
        width - margin
      )
    }
    if (this.presence === 0) this.pamX = target
    const held = this.held
    if (held?.who === 'pam' || this.air.pam.isUp) {
      const x = clamp(held?.x ?? this.pamX, margin, width - margin)
      if (Math.abs(x - this.pamX) > 1) this.isPamFacingLeft = x < this.pamX
      this.pamX = x
      this.climb = 0
      return {
        x,
        y: ground - this.air.pam.height,
        pose: 'walk',
        isFacingLeft: this.isPamFacingLeft
      }
    }
    this.pamX = clamp(this.pamX, margin, width - margin)
    const isTrotting = Math.abs(target - this.pamX) > 2
    if (isTrotting) {
      this.isPamFacingLeft = target < this.pamX
      this.pamX = approach(this.pamX, target, elapsed * TROT * scale)
    } else if (!isAngelWalking) {
      this.isPamFacingLeft = this.pamX > angelX && !spot
    }

    const isUp = spot !== null && !isTrotting && this.isInPlace
    if (spot) this.perchY = spot.top
    this.climb = approach(this.climb, isUp ? 1 : 0, elapsed / HOP_S)
    const height = Math.max(0, ground - (this.perchY ?? ground))
    const arc = Math.sin(this.climb * Math.PI) * 12 * scale
    const petted = this.now - this.pamPettedAt
    const joy =
      petted < 0.5 ? Math.abs(Math.sin(petted * 4 * Math.PI)) * 5 * scale : 0

    let pose: PamPose = 'sit'
    if (this.climb === 1) pose = 'sniff'
    else if (isTrotting || isAngelWalking || this.climb > 0) pose = 'walk'
    else if (action.type === 'sleep') pose = 'lie'
    return {
      x: this.pamX,
      y: ground - height * this.climb - arc - joy,
      pose,
      isFacingLeft: this.isPamFacingLeft
    }
  }
}
