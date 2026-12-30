import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Action } from './actions'
import { Body, type Frame, type World } from './body'
import type { Ledge } from './feet'

const GROUND = 800
let body: Body
let now: number
let spots: Record<string, { left: number; top: number; width: number }>
let world: World
let line: Ledge

const run = (seconds: number): Frame => {
  let frame = body.update(now, world)
  for (const end = now + seconds; now < end; now += 0.05) {
    frame = body.update(now, world)
  }
  return frame
}
const perform = (action: Action, seconds: number) => {
  body.perform(action)
  return run(seconds)
}

beforeEach(() => {
  body = new Body()
  now = 0
  spots = { card: { left: 200, top: 300, width: 300 } }
  line = { id: '0', left: 100, right: 700, top: 500 }
  world = {
    width: 1200,
    ground: GROUND,
    ceiling: 64,
    scale: 2,
    findSpot: id => spots[id] ?? null,
    ledges: () => [line]
  }
  body.show(true)
  run(1)
})

test('walks to a side of the screen, looking where he goes', () => {
  const onTheWay = perform({ type: 'walk', to: 'left' }, 2)
  assert.equal(onTheWay.angel.pose, 'walk')
  assert.equal(onTheWay.angel.isFacingLeft, true)
  assert.equal(body.isDone, false)
  const there = run(12)
  assert.ok(Math.abs(there.angel.x - 144) < 2, `${there.angel.x}`)
  assert.equal(there.angel.y, GROUND)
  assert.equal(body.isDone, true)
})

test('points at something from below it', () => {
  const { angel } = perform({ type: 'point', spot: 'card' }, 11)
  assert.equal(angel.pose, 'point')
  assert.ok(angel.x > 200 && angel.x < 500, `${angel.x}`)
  assert.equal(angel.y, GROUND)
})

test('Pam climbs on what she sniffs, follows it and comes down', () => {
  const up = perform({ type: 'sniff', spot: 'card' }, 13)
  assert.equal(up.pam.pose, 'sniff')
  assert.ok(Math.abs(up.pam.y - 300) < 1, `${up.pam.y}`)
  assert.equal(up.angel.y, GROUND)

  spots.card.top = 250
  assert.ok(Math.abs(run(0.1).pam.y - 250) < 1)

  assert.equal(run(6).pam.y, GROUND)
  assert.equal(body.isDone, true)
})

test('gives up when what they were going to leaves the screen', () => {
  perform({ type: 'sniff', spot: 'card' }, 12.5)
  spots = {}
  const { pam } = run(1)
  assert.equal(pam.y, GROUND)
  assert.equal(body.isDone, true)
})

test('stays inside the screen when it gets narrower', () => {
  perform({ type: 'walk', to: 'right' }, 12)
  world = { ...world, width: 320, scale: 1.5 }
  const { angel, pam } = run(3)
  for (const { x } of [angel, pam]) assert.ok(x >= 36 && x <= 284, `${x}`)
})

test('sleeps until told otherwise', () => {
  const { angel, pam } = perform({ type: 'sleep' }, 120)
  assert.equal(angel.pose, 'sleep')
  assert.equal(pam.pose, 'lie')
  assert.equal(body.isDone, false)
})

test('leaves the screen and comes back', () => {
  body.show(false)
  assert.equal(run(1).isAway, true)
  body.show(true)
  const back = run(1)
  assert.equal(back.isAway, false)
  assert.equal(back.angel.y, GROUND)
})

test('Angel goes where he is dragged, and falls when let go', () => {
  body.carry('angel', 900, 300)
  const up = run(0.2)
  assert.deepEqual([up.angel.x, up.angel.y, up.angel.pose], [900, 300, 'walk'])
  assert.equal(body.isInPlace, false)

  body.perform({ type: 'rest' })
  body.letGo()
  const falling = run(0.3)
  assert.ok(falling.angel.y > 300 && falling.angel.y < GROUND)
  assert.equal(body.isInPlace, false)

  const landed = run(4)
  assert.deepEqual([landed.angel.x, landed.angel.y], [900, GROUND])
  assert.equal(body.isInPlace, true)
})

test('Pam comes down from what she sniffs when dragged, and goes back to him', () => {
  perform({ type: 'sniff', spot: 'card' }, 13)
  body.perform({ type: 'rest' })
  body.carry('pam', 1000, 200)
  const up = run(0.2)
  assert.deepEqual([up.pam.x, up.pam.y], [1000, 200])
  body.letGo()
  const { angel, pam } = run(12)
  assert.equal(pam.y, GROUND)
  assert.equal(pam.pose, 'sit')
  assert.ok(Math.abs(pam.x - angel.x) < 100, `${pam.x} ${angel.x}`)
})

test('nobody can be dragged out of the screen or under the ground', () => {
  body.carry('angel', -500, 5_000)
  const { angel } = run(0.2)
  assert.equal(angel.y, GROUND)
  assert.ok(angel.x >= 48)
})

/** Lifts one of them and lets them go there */
const drop = (who: 'angel' | 'pam', x: number, y: number) => {
  body.perform({ type: 'rest' })
  body.carry(who, x, y)
  run(0.2)
  body.letGo()
  return run(3)
}

test('stays on the line where he is left, and moves with the page', () => {
  body.carry('angel', 400, 300)
  run(0.1)
  assert.equal(body.landing?.id, '0')
  const { angel } = drop('angel', 400, 300)
  assert.deepEqual([angel.x, angel.y], [400, 500])
  assert.equal(body.standingOn('angel'), '0')
  assert.equal(body.standingOn('pam'), null)

  line.top = 450
  assert.equal(run(0.1).angel.y, 450)
})

test('does not walk off the end of his line', () => {
  drop('angel', 400, 300)
  const { angel } = perform({ type: 'walk', to: 'right' }, 12)
  assert.ok(angel.x > 600 && angel.x <= 700, `${angel.x}`)
  assert.equal(angel.y, 500)
})

test('sticks to a line when dropped a little below it, not far below', () => {
  assert.equal(drop('angel', 400, 515).angel.y, 500)
  assert.equal(drop('angel', 400, 600).angel.y, GROUND)
})

test('is always on the screen, and goes back to his line with it', () => {
  drop('angel', 400, 300)
  line.top = 20
  assert.equal(run(3).angel.y, GROUND)
  line.top = 1_400
  assert.equal(run(1).angel.y, GROUND)
  line.top = 480
  assert.equal(run(1).angel.y, 480)
})

test('goes on from the same place after a while at home', () => {
  drop('angel', 400, 300)
  drop('pam', 1000, 300)
  const { places } = body
  assert.ok(places)
  body = new Body()
  body.place(places, world)
  body.show(true)
  const { angel, pam } = run(0.5)
  assert.deepEqual([angel.x, angel.y], [400, 500])
  assert.equal(pam.y, GROUND)
})
