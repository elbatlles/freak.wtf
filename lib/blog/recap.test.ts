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
    { scene: 'judge', text: 'Two' },
    { scene: 'answers', text: 'Three' },
    { scene: 'together', text: 'Four' }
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

test('a recap has four different panels, as its title says', () => {
  const panel = (scene: string) => ({ scene, text: 'Hi' })
  const four = ['clash', 'answers', 'together', 'judge'].map(panel)
  assert.equal(parseRecap(four, 'post').length, 4)
  assert.throws(() => parseRecap(four.slice(1), 'post'), /four/)
  assert.throws(
    () => parseRecap([...four.slice(1), panel('judge')], 'post'),
    /four/
  )
})
