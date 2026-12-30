import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getAllPosts } from './api'

// The sitemap and the language links of each post count on it
test('every post is written in both languages', () => {
  const slugs = (lang: 'es' | 'en') =>
    getAllPosts(lang)
      .map(post => post.slug)
      .sort()
  assert.ok(slugs('es').length > 0)
  assert.deepEqual(slugs('es'), slugs('en'))
})
