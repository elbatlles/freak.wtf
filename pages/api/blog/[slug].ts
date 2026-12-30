import type { NextApiRequest, NextApiResponse } from 'next'
import { getPostBySlug, getPostSlugs } from '../../../lib/blog/api'
import { localizedUrl, SITE_URL } from '../../../lib/seo'

/** Serves a post as Markdown. Public URL: /blog/<slug>.md (see next.config). */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const slug = String(req.query.slug)
  const lang = req.query.lang === 'en' ? 'en' : 'es'
  const post = getPostSlugs().includes(slug) ? getPostBySlug(slug, lang) : null

  if (!post) {
    res.status(404).send('Not found')
    return
  }

  const url = localizedUrl(lang, `/blog/${slug}`)
  // The title goes above, and images need their full address outside the page
  const body = post.content
    .replace(/^\s*# .*\n/, '')
    .replaceAll('](/', `](${SITE_URL}/`)
    .trim()
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
  res.setHeader('Link', `<${url}>; rel="canonical"`)
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=43200'
  )
  res.send(
    `# ${post.title}\n\n${post.author} · ${post.date} · ${url}\n\n> ${post.excerpt}\n\n${body}\n`
  )
}
