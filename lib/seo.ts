import { LINKEDIN_URL } from './contact'

/** With www: the bare domain redirects here */
export const SITE_URL = 'https://www.freak.wtf'
export const DEFAULT_LOCALE = 'es'
export const LOCALES = ['es', 'en'] as const

export interface SeoImage {
  src: string
  width?: number
  height?: number
}

/** What a page says about itself to search engines and link previews */
export interface PageSeo {
  title: string
  /** The title without the site's name, for link previews and articles */
  headline?: string
  description: string
  image?: SeoImage
  /** Only for blog posts: when it was published, as YYYY-MM-DD */
  publishedAt?: string
}

export const DEFAULT_IMAGE: SeoImage = {
  src: '/card.png',
  width: 1200,
  height: 630
}

export const absoluteUrl = (path: string) =>
  path.startsWith('http') ? path : `${SITE_URL}${path}`

export const localizedUrl = (locale: string, path: string) => {
  const cleanPath = path === '/' ? '' : path
  return locale === DEFAULT_LOCALE
    ? `${SITE_URL}${cleanPath || '/'}`
    : `${SITE_URL}/${locale}${cleanPath}`
}

const MAX_DESCRIPTION = 160
/** Whole sentences shorter than this say too little on their own */
const MIN_DESCRIPTION = 80

/** Search results cut long descriptions anywhere, so cut them well first */
export const metaDescription = (text: string) => {
  if (text.length <= MAX_DESCRIPTION) return text
  const start = text.slice(0, MAX_DESCRIPTION)
  const sentences = start.match(/^.*[.!?](?=\s)/s)?.[0]
  if (sentences && sentences.length >= MIN_DESCRIPTION) return sentences
  const words = start
    .slice(0, start.lastIndexOf(' '))
    .replace(/[\s,;:—-]+$/, '')
  return `${words}…`
}

export const escapeXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export interface SitemapPage {
  path: string
  /** YYYY-MM-DD */
  lastModified?: string
}

/** One entry per page and language, each of them linking to the others */
export const sitemapXml = (pages: SitemapPage[]) => {
  const urls = pages.flatMap(({ path, lastModified }) => {
    const link = (hreflang: string, locale: string) =>
      `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(localizedUrl(locale, path))}" />`
    const alternates = [
      ...LOCALES.map(locale => link(locale, locale)),
      link('x-default', DEFAULT_LOCALE)
    ].join('')
    const lastmod = lastModified ? `<lastmod>${lastModified}</lastmod>` : ''
    return LOCALES.map(
      locale =>
        `<url><loc>${escapeXml(localizedUrl(locale, path))}</loc>${lastmod}${alternates}</url>`
    )
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`
}

const PERSON = { '@id': `${SITE_URL}/#person` }
const WEBSITE = { '@id': `${SITE_URL}/#website` }

interface StructuredPage {
  kind: 'profile' | 'post' | 'page'
  url: string
  locale: string
  title: string
  description: string
  image: string
  publishedAt?: string
}

const describePage = ({ kind, url, locale, ...page }: StructuredPage) => {
  const common = {
    url,
    description: page.description,
    inLanguage: locale,
    isPartOf: WEBSITE
  }
  if (kind === 'post')
    return {
      '@type': 'BlogPosting',
      '@id': `${url}#post`,
      ...common,
      headline: page.title,
      image: page.image,
      datePublished: page.publishedAt,
      author: PERSON,
      mainEntityOfPage: url
    }
  const webpage = { '@id': `${url}#webpage`, ...common, name: page.title }
  return kind === 'profile'
    ? { '@type': 'ProfilePage', ...webpage, mainEntity: PERSON }
    : { '@type': 'WebPage', ...webpage }
}

/** The JSON-LD of a page: who Angel is, his site and the page itself */
export const structuredData = (page: StructuredPage) => {
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Person',
      ...PERSON,
      name: 'Angel Batlles',
      url: SITE_URL,
      image: `${SITE_URL}/android-chrome-512x512.png`,
      jobTitle: 'Software Engineer',
      worksFor: { '@type': 'Organization', name: 'Travelport' },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Barcelona',
        addressCountry: 'ES'
      },
      sameAs: [
        LINKEDIN_URL,
        'https://github.com/elbatlles',
        'https://twitter.com/abatlles'
      ]
    },
    {
      '@type': 'WebSite',
      ...WEBSITE,
      url: SITE_URL,
      name: 'Angel Batlles',
      alternateName: 'freak.wtf',
      inLanguage: LOCALES,
      publisher: PERSON
    },
    describePage(page)
  ]
  return { '@context': 'https://schema.org', '@graph': graph }
}
