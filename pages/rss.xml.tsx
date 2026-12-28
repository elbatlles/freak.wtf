import type { GetServerSideProps } from 'next'
import { getAllPosts } from '../lib/blog/api'
import { getI18nProps } from '../lib/i18n'
import { escapeXml, localizedUrl, SITE_NAME, toLocale } from '../lib/site'

export const getServerSideProps: GetServerSideProps = async ({
  res,
  locale
}) => {
  const lang = toLocale(locale)
  const { messages } = await getI18nProps(lang)
  const items = getAllPosts(lang).map(post => {
    const url = escapeXml(localizedUrl(lang, `/blog/${post.slug}`))
    return `<item><title>${escapeXml(post.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${escapeXml(post.excerpt)}</description></item>`
  })

  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=43200'
  )
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${SITE_NAME} - Blog</title>
<link>${localizedUrl(lang, '/blog')}</link>
<description>${escapeXml(messages.blog.subtitle)}</description>
<language>${lang}</language>
<atom:link href="${localizedUrl(lang, '/rss.xml')}" rel="self" type="application/rss+xml"/>
${items.join('\n')}
</channel></rss>`)
  return { props: {} }
}

export default function Rss() {
  return null
}
