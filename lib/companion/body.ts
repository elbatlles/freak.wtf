import { type Action, DURATION_S, type Side } from './actions'
import { Feet, type Floor, type Ledge } from './feet'
import type { Place, Places } from './places'
import { ANGEL_CELL, type AngelPose, PAM_CELL, type PamPose } from './poses'

export interface Box {
  left: number
  top: number
  width: number
}

/** The screen as they feel it, in CSS pixels from its top left corner */
export interface World {
  width: number
  /** The bottom of the screen or the edge of the footer */
  ground: number
  /** Nobody goes above this: it is where the navigation ends */
  ceiling: number
  /** CSS pixels for each pixel of the drawings */
  scale: number
  /** Where something on the page is right now, or null if it is gone */
  findSpot: (id: string) => Box | null
  /** The lines of the page where they can stand, on the screen or not */
  ledges: () => Ledge[]
}

interface Figure<Pose> {
  x: number
  y: number
  pose: Pose
  isFacingLeft: boolean
  /** How much of them is hidden behind what they stand on, in CSS pixels */
  sunk: number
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

/** They stick to a line even when dropped a little below it */
const SNAP = 10

const HOP_S = 0.45
const RISE_S = 0.4
/** Longest walk before giving up on whatever was at the end of it */
const PATIENCE_S = 40

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max))

const approach = (from: number, to: number, step: number) =>
  Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step

export type Who = 'angel' | 'pam'

const SIDE_AT: Record<Side, number> = { left: 0.12, centre: 0.5, right: 0.88 }

/**
 * Moves Angel and Pam: gets them where an action happens and acts it out. It
 * does not choose anything, and it does not know about the page's elements.
 */
export class Body {
  private now = 0
  private angelX: number | null = null
  private pamX: number | null = null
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
  private feet = { angel: new Feet(), pam: new Feet() }
  private world: World | null = null
  /** The line where the one being dragged would land */
  landing: Ledge | null = null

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
    if (this.held) this.feet[this.held.who].letGo(this.landing?.id ?? null)
    this.held = null
    this.landing = null
  }

  /** Go on from where they were, or from the start of a page */
  place({ angel, pam }: Places, { width }: World) {
    this.held = null
    this.landing = null
    this.angelX = angel.across * width
    this.pamX = pam.across * width
    this.feet.angel.ledge = angel.ledge
    this.feet.pam.ledge = pam.ledge
  }

  get places(): Places | null {
    if (!this.world || this.angelX === null) return null
    const { width } = this.world
    const at = (x: number, { ledge }: Feet): Place => ({
      across: x / width,
      ledge
    })
    return {
      angel: at(this.angelX, this.feet.angel),
      pam: at(this.pamX, this.feet.pam)
    }
  }

  /** The line one of them is standing on, if it is not the ground */
  standingOn(who: Who) {
    return this.feet[who].standingOn
  }

  /** Whether they can go to something without leaving what they stand on */
  canReach({ left, top, width }: Box, world: World) {
    const { ceiling, scale } = world
    const x = left + Math.min(width / 2, NEAR * scale)
    return (['angel', 'pam'] as const).every(who => {
      const { floor } = this.floorOf(who, world)
      return (
        x >= floor.left &&
        x <= floor.right &&
        top > ceiling + PAM_CELL.h * scale &&
        top < floor.top - ANGEL_CELL.h * scale * 0.6
      )
    })
  }

  /**
   * What is under their feet. A line below the screen waits for them at the
   * ground; one above it lets them fall until it is back.
   */
  private floorOf(who: Who, world: World): { floor: Floor; on: string | null } {
    const { width, ground, ceiling, scale } = world
    const { ledge } = this.feet[who]
    const line = ledge && world.ledges().find(({ id }) => id === ledge)
    const { h } = who === 'angel' ? ANGEL_CELL : PAM_CELL
    if (!line || line.top < ceiling + h * scale) {
      return { floor: { left: 0, right: width, top: ground }, on: null }
    }
    return {
      floor: {
        left: Math.max(0, line.left),
        right: Math.min(width, line.right),
        top: Math.min(line.top, ground)
      },
      on: line.id
    }
  }

  /** The first line below the feet of the one in the visitor's hand */
  private findLanding(world: World): Ledge | null {
    if (!this.held) return null
    const { who, x, y } = this.held
    const { ground, ceiling, scale } = world
    const { h } = who === 'angel' ? ANGEL_CELL : PAM_CELL
    let landing: Ledge | null = null
    for (const ledge of world.ledges()) {
      const { left, right, top } = ledge
      if (x < left || x > right || top > ground) continue
      if (top < y - SNAP * scale || top < ceiling + h * scale) continue
      if (!landing || top < landing.top) landing = ledge
    }
    return landing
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
    this.world = world
    const { width, scale } = world
    const margin = MARGIN * scale
    this.angelX ??= width * 0.75
    this.presence = approach(
      this.presence,
      this.isWanted ? 1 : 0,
      elapsed / RISE_S
    )

    const held = this.held
    this.landing = this.findLanding(world)
    if (held) this.feet[held.who].hold(Math.min(held.y, world.ground))
    const { floor, on } = this.floorOf('angel', world)
    const pamFloor = this.floorOf('pam', world)
    this.feet.angel.update(floor, on, elapsed, scale)
    this.feet.pam.update(pamFloor.floor, pamFloor.on, elapsed, scale)
    if (held?.who !== 'angel') {
      this.angelX = clamp(this.angelX, floor.left, floor.right)
    }
    this.angelX = clamp(this.angelX, margin, width - margin)
    const isInHands = held?.who === 'angel'
    const isBusy = held !== null || this.feet.angel.isUp || this.feet.pam.isUp

    // Nothing begins until everybody is back on the ground
    if (isBusy) this.inPlaceAt = null

    const goal = isBusy ? this.angelX : this.goal(world, floor)
    if (goal === null || (!isBusy && now - this.startedAt > PATIENCE_S)) {
      // What he was going to is no longer there
      if (this.action.type !== 'sleep') this.finish()
    }
    const target = clamp(
      goal ?? this.angelX,
      floor.left + margin,
      floor.right - margin
    )
    const isWalking = !isBusy && Math.abs(target - this.angelX) > 1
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

    const pam = this.movePam(world, pamFloor.floor, isWalking, elapsed)
    const sunk = (1 - this.presence) ** 2 * HEIGHT * scale
    return {
      angel: {
        x: this.angelX,
        y: this.feet.angel.y + sunk - this.hop(scale),
        // In the air he kicks his legs
        pose: isWalking || this.feet.angel.isUp ? 'walk' : this.angelPose(),
        isFacingLeft: this.isAngelFacingLeft,
        sunk
      },
      pam: { ...pam, y: pam.y + sunk, sunk },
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
  private goal(world: World, { left, right }: Floor) {
    const { scale, findSpot } = world
    const { action } = this
    const here = this.angelX ?? 0
    if (action.type === 'walk') {
      return left + (right - left) * SIDE_AT[action.to]
    }
    if (action.type !== 'point' && action.type !== 'sniff') return here
    const spot = findSpot(action.spot)
    if (!spot || !this.canReach(spot, world)) return null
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
    world: World,
    floor: Floor,
    isAngelWalking: boolean,
    elapsed: number
  ): Omit<Figure<PamPose>, 'sunk'> {
    const { width, scale, findSpot } = world
    const { action } = this
    const { y: ground } = this.feet.pam
    const angelX = this.angelX ?? 0
    const margin = MARGIN * scale
    const [start, end] = [floor.left + margin, floor.right - margin]
    const wanted =
      action.type === 'sniff' && !this.isDone ? findSpot(action.spot) : null
    const spot = wanted && this.canReach(wanted, world) ? wanted : null

    let target = angelX + (this.isAngelFacingLeft ? -LEASH : LEASH) * scale
    // Without room ahead she waits on his other side
    if (target < start || target > end) {
      target = 2 * angelX - target
    }
    if (spot) {
      target = spot.left + Math.min(spot.width / 2, NEAR * scale)
    }
    target = clamp(target, start, end)
    if (this.pamX === null) this.pamX = target
    const held = this.held
    if (held?.who === 'pam' || this.feet.pam.isUp) {
      const x = clamp(
        held?.who === 'pam' ? held.x : this.pamX,
        margin,
        width - margin
      )
      if (Math.abs(x - this.pamX) > 1) this.isPamFacingLeft = x < this.pamX
      this.pamX = x
      this.climb = 0
      return {
        x,
        y: ground,
        pose: 'walk',
        isFacingLeft: this.isPamFacingLeft
      }
    }
    this.pamX = clamp(this.pamX, floor.left, floor.right)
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
