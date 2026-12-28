import type { NextApiRequest, NextApiResponse } from 'next'
import { getPostBySlug, getPostSlugs } from '../../../lib/blog/api'
import { localizedUrl, toLocale } from '../../../lib/site'

/** Serves a post as Markdown. Public URL: /blog/<slug>.md (see next.config). */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const slug = String(req.query.slug)
  const lang = toLocale(String(req.query.lang))
  const post = getPostSlugs().includes(slug) ? getPostBySlug(slug, lang) : null

  if (!post) {
    res.status(404).send('Not found')
    return
  }

  const url = localizedUrl(lang, `/blog/${slug}`)
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
  res.setHeader('Link', `<${url}>; rel="canonical"`)
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=43200'
  )
  res.send(
    `# ${post.title}\n\n${post.author} · ${post.date} · ${url}\n\n> ${post.excerpt}\n\n${post.content.trim()}\n`
  )
}
