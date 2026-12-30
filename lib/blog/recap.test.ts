import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getAllPosts } from './api'
import { parseRecap } from './recap'

test('a post without a recap has no panels', () => {
  assert.deepEqual(parseRecap(undefined, 'post'), [])
})

test('panels keep their order', () => {
  const panels = [
    { scene: 'clash', text: 'One' },
    { scene: 'judge', text: 'Two' }
  ]
  assert.deepEqual(parseRecap(panels, 'post'), panels)
})

test('a scene that does not exist or says nothing is an error', () => {
  assert.throws(
    () => parseRecap([{ scene: 'nope', text: 'x' }], 'post'),
    /nope/
  )
  assert.throws(() => parseRecap([{ scene: 'clash' }], 'post'), /no text/)
  assert.throws(() => parseRecap('clash', 'post'), /not a list/)
})

test('a recap tells the same story in both languages', () => {
  const scenes = (lang: 'es' | 'en') =>
    getAllPosts(lang).map(({ slug, recap }) => [
      slug,
      ...recap.map(({ scene }) => scene)
    ])
  assert.deepEqual(scenes('es'), scenes('en'))
})
