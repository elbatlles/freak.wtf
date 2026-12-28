import type { GetServerSideProps } from 'next'
import { getAllPosts, getPostLocales } from '../lib/blog/api'
import { PROJECTS } from '../lib/seo-projects'
import { DEFAULT_LOCALE, escapeXml, LOCALES, localizedUrl } from '../lib/site'

interface Entry {
  path: string
  locales: readonly string[]
  lastmod?: string
}

const getEntries = (): Entry[] => {
  const posts = new Map(
    LOCALES.flatMap(locale => getAllPosts(locale)).map(post => [
      post.slug,
      post
    ])
  )
  return [
    ...['/', '/experience', '/lab', '/blog', '/timeline'].map(path => ({
      path,
      locales: LOCALES
    })),
    ...PROJECTS.map(({ slug }) => ({
      path: `/projects/${slug}`,
      locales: LOCALES
    })),
    ...[...posts.values()].map(post => ({
      path: `/blog/${post.slug}`,
      locales: getPostLocales(post.slug),
      lastmod: post.date
    }))
  ]
}

/** One <url> per language, each listing all its translations. */
const renderEntry = ({ path, locales, lastmod }: Entry) => {
  const fallback = locales.includes(DEFAULT_LOCALE)
    ? DEFAULT_LOCALE
    : locales[0]
  const alternates = [...locales.map(l => [l, l]), ['x-default', fallback]]
    .map(
      ([hreflang, l]) =>
        `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(localizedUrl(l, path))}"/>`
    )
    .join('')
  return locales
    .map(
      l =>
        `<url><loc>${escapeXml(localizedUrl(l, path))}</loc>${lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ''}${alternates}</url>`
    )
    .join('\n')
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'application/xml')
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=43200'
  )
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${getEntries().map(renderEntry).join('\n')}
</urlset>`)
  return { props: {} }
}

export default function Sitemap() {
  return null
}
