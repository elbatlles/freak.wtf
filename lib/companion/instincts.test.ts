import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decide, type Lines, type Page, type Perception } from './instincts'

const PAGES: Page[] = [
  'home',
  'experience',
  'lab',
  'blog',
  'timeline',
  'project',
  'other'
]
const lines: Lines = {
  arrive: Object.fromEntries(
    PAGES.map(page => [page, `hello ${page}`])
  ) as Lines['arrive'],
  point: ['look'],
  sniff: ['woof']
}
const calm: Perception = {
  page: 'blog',
  hasJustArrived: false,
  spots: [],
  lookingAt: null,
  idleS: 0,
  last: null,
  visited: new Set()
}
const seen = (perception: Partial<Perception>) =>
  Array.from({ length: 50 }, (_, i) =>
    decide({ ...calm, ...perception }, lines, () => i / 50)
  )

test('says hello with the line of the page when somebody arrives', () => {
  for (const page of PAGES) {
    assert.deepEqual(decide({ ...calm, page, hasJustArrived: true }, lines), {
      type: 'wave',
      say: `hello ${page}`
    })
  }
})

test('falls asleep only after a long time without anybody doing anything', () => {
  assert.ok(seen({ idleS: 49 }).every(({ type }) => type !== 'sleep'))
  assert.ok(seen({ idleS: 50 }).every(({ type }) => type === 'sleep'))
})

test('goes to what the visitor is looking at, once', () => {
  const looking = { spots: ['a', 'b'], lookingAt: 'b' }
  for (const action of seen(looking)) {
    assert.ok(action.type === 'point' || action.type === 'sniff')
    assert.equal(action.spot, 'b')
  }
  assert.ok(
    seen({ ...looking, visited: new Set(['b']) }).every(a => !('spot' in a))
  )
})

test('never goes to something that is not on the screen', () => {
  assert.ok(
    seen({ spots: ['a'], lookingAt: 'gone' }).every(a => !('spot' in a))
  )
})

test('does not do the same thing twice in a row, in any page', () => {
  for (const page of PAGES) {
    for (const last of ['walk', 'rest', 'read', 'work', 'wave'] as const) {
      assert.ok(seen({ page, last }).every(({ type }) => type !== last))
    }
  }
})
