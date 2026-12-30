import type { GetServerSideProps } from 'next'
import { getAllPosts } from '../lib/blog/api'
import { PROJECTS } from '../lib/projects'
import { type SitemapPage, sitemapXml } from '../lib/seo'

const getPages = (): SitemapPage[] => {
  // Every post is written in both languages: lib/blog/posts.test.ts checks it
  const posts = getAllPosts('es')
  const newest = posts[0]?.date
  return [
    { path: '/', lastModified: newest },
    { path: '/experience' },
    { path: '/lab' },
    { path: '/blog', lastModified: newest },
    { path: '/timeline' },
    ...posts.map(post => ({
      path: `/blog/${post.slug}`,
      lastModified: post.date
    })),
    ...PROJECTS.map(project => ({ path: `/projects/${project.id}` }))
  ]
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'application/xml')
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=43200'
  )
  res.write(sitemapXml(getPages()))
  res.end()
  return { props: {} }
}

export default function Sitemap() {
  return null
}
