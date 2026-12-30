import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parsePlaces, recallPlaces, rememberPlaces } from './places'

const places = {
  angel: { across: 0.5, ledge: '3' },
  pam: { across: 0.6, ledge: null }
}

test('each page remembers its own places, even without storage', () => {
  assert.equal(recallPlaces('/lab'), null)
  rememberPlaces('/lab', places)
  assert.deepEqual(recallPlaces('/lab'), places)
  assert.equal(recallPlaces('/blog'), null)
})

test('ignores what it does not understand', () => {
  const stored = { '/lab': places, '/blog': { angel: { across: 'far' } } }
  assert.deepEqual([...parsePlaces(JSON.stringify(stored))], [['/lab', places]])
  for (const broken of [null, '', 'null', '{', '[1]']) {
    assert.equal(parsePlaces(broken).size, 0)
  }
})
