import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import type { SEOProps } from '../components/seo'
import type { BlogPost } from './blog/api'
import { PROJECTS } from './seo-projects'
import { SITE_NAME } from './site'

const PAGE_KEYS: Record<string, string> = {
  '/': 'home',
  '/experience': 'experience',
  '/lab': 'lab',
  '/blog': 'blog',
  '/timeline': 'timeline'
}

/** Resolves the metadata of the current page from its route and props. */
export const usePageSeo = (pageProps: {
  post?: BlogPost & { locales: string[] }
}): SEOProps => {
  const t = useTranslations()
  const { pathname, asPath } = useRouter()
  const { post } = pageProps

  if (post) {
    return {
      title: `${post.title} - ${SITE_NAME}`,
      description: post.excerpt,
      image: post.image ?? undefined,
      locales: post.locales,
      article: { headline: post.title, date: post.date, tags: post.tags },
      breadcrumb: [
        { name: t('blog.title'), path: '/blog' },
        { name: post.title, path: `/blog/${post.slug}` }
      ]
    }
  }

  const path = asPath.split(/[?#]/)[0]
  const project =
    pathname.startsWith('/projects/') &&
    PROJECTS.find(p => path === `/projects/${p.slug}`)
  if (project) {
    return {
      title: `${project.name} - ${SITE_NAME}`,
      description: t(`works.${project.textKey}`),
      image: project.image,
      project: { name: project.name, stack: project.stack },
      breadcrumb: [
        { name: t('experience.title'), path: '/experience' },
        { name: project.name, path: `/projects/${project.slug}` }
      ]
    }
  }

  const key = PAGE_KEYS[pathname]
  return {
    title: t(`seo.${key ?? '404'}.title`),
    description: t(`seo.${key ?? '404'}.description`),
    noindex: !key
  }
}
