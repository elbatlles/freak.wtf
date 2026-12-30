import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  localizedUrl,
  metaDescription,
  sitemapXml,
  structuredData
} from './seo'

test('Spanish has no prefix and English lives under /en', () => {
  assert.equal(localizedUrl('es', '/'), 'https://www.freak.wtf/')
  assert.equal(localizedUrl('en', '/'), 'https://www.freak.wtf/en')
  assert.equal(localizedUrl('es', '/lab'), 'https://www.freak.wtf/lab')
  assert.equal(localizedUrl('en', '/lab'), 'https://www.freak.wtf/en/lab')
})

test('a short description is left alone', () => {
  assert.equal(metaDescription('One. Two.'), 'One. Two.')
})

test('a long description keeps the whole sentences that fit', () => {
  const first = `${'a'.repeat(99)}.`
  assert.equal(metaDescription(`${first} ${'b'.repeat(99)}.`), first)
})

test('a first sentence that says too little is not enough', () => {
  const cut = metaDescription(`Too short. ${'word '.repeat(60).trim()}`)
  assert.match(cut, /^Too short\. word .*word…$/)
})

test('a sentence that is too long is cut between words', () => {
  const cut = metaDescription('word '.repeat(60).trim())
  assert.ok(cut.length <= 160)
  assert.match(cut, /word…$/)
})

test('a dot inside a name does not end the sentence', () => {
  const start = `${'a'.repeat(99)} built with Next`
  const cut = metaDescription(`${start}.js and ${'b '.repeat(60)}`)
  assert.ok(cut.startsWith(`${start}.js and b`))
})

test('the sitemap lists every language of a page and links them', () => {
  const xml = sitemapXml([
    { path: '/' },
    { path: '/blog/a&b', lastModified: '2026-05-17' }
  ])
  assert.equal(xml.match(/<url>/g)?.length, 4)
  assert.ok(xml.includes('<loc>https://www.freak.wtf/en</loc>'))
  assert.ok(xml.includes('<loc>https://www.freak.wtf/blog/a&amp;b</loc>'))
  assert.equal(xml.match(/<lastmod>2026-05-17<\/lastmod>/g)?.length, 2)
  assert.equal(xml.match(/hreflang="x-default"/g)?.length, 4)
})

const page = {
  url: 'https://www.freak.wtf/',
  locale: 'es',
  title: 'A title',
  description: 'A description',
  image: 'https://www.freak.wtf/card.png'
}
const typesOf = (data: ReturnType<typeof structuredData>) =>
  data['@graph'].map(node => node['@type'])

test('the homepage is the profile of a person', () => {
  const data = structuredData({ ...page, kind: 'profile' })
  assert.deepEqual(typesOf(data), ['Person', 'WebSite', 'ProfilePage'])
  assert.deepEqual(data['@graph'][2].mainEntity, {
    '@id': 'https://www.freak.wtf/#person'
  })
})

test('a post says who wrote it and when', () => {
  const data = structuredData({
    ...page,
    kind: 'post',
    publishedAt: '2026-05-17'
  })
  assert.deepEqual(typesOf(data), ['Person', 'WebSite', 'BlogPosting'])
  assert.equal(data['@graph'][2].headline, 'A title')
  assert.equal(data['@graph'][2].datePublished, '2026-05-17')
  assert.deepEqual(data['@graph'][2].author, {
    '@id': 'https://www.freak.wtf/#person'
  })
})

test('any other page is just a page', () => {
  assert.deepEqual(typesOf(structuredData({ ...page, kind: 'page' })), [
    'Person',
    'WebSite',
    'WebPage'
  ])
})
