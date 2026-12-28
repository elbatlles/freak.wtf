import Head from 'next/head'
import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import {
  DEFAULT_LOCALE,
  LOCALES,
  localizedUrl,
  PROFILES,
  SITE_NAME,
  SITE_URL
} from '../lib/site'

export interface SEOProps {
  title: string
  description: string
  /** Absolute URL or path under /public. Defaults to the site card. */
  image?: string
  noindex?: boolean
  /** Languages this page exists in */
  locales?: readonly string[]
  article?: { headline: string; date: string; tags: string[] }
  project?: { name: string; stack: string[] }
  breadcrumb?: Array<{ name: string; path: string }>
}

const DEFAULT_IMAGE = '/card.jpg'
const PERSON_ID = `${SITE_URL}/#person`
const WEBSITE_ID = `${SITE_URL}/#website`

const SEO: React.FC<SEOProps> = ({
  title,
  description,
  image = DEFAULT_IMAGE,
  noindex = false,
  locales = LOCALES,
  article,
  project,
  breadcrumb
}) => {
  const t = useTranslations('seo')
  const { locale = DEFAULT_LOCALE, asPath } = useRouter()
  const path = asPath.split('?')[0].split('#')[0]
  const url = localizedUrl(locale, path)
  const absoluteImage = image.startsWith('http') ? image : `${SITE_URL}${image}`

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: SITE_NAME,
      url: SITE_URL,
      image: `${SITE_URL}/images/angel.jpg`,
      description: t('home.description'),
      jobTitle: 'Software Development Engineer',
      worksFor: {
        '@type': 'Organization',
        name: 'Travelport',
        url: 'https://www.travelport.com'
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Barcelona',
        addressCountry: 'ES'
      },
      knowsAbout: [
        'TypeScript',
        'React',
        'Next.js',
        'Node.js',
        'AI agents',
        'Automation',
        'DeFi'
      ],
      sameAs: Object.values(PROFILES)
    },
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: 'freak.wtf',
      description: t('home.description'),
      inLanguage: LOCALES,
      publisher: { '@id': PERSON_ID }
    },
    {
      '@type': path === '/' ? 'ProfilePage' : 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: locale,
      isPartOf: { '@id': WEBSITE_ID },
      ...(path === '/' && { mainEntity: { '@id': PERSON_ID } })
    }
  ]

  if (article) {
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: article.headline,
      description,
      image: absoluteImage,
      datePublished: article.date,
      inLanguage: locale,
      keywords: article.tags,
      author: { '@id': PERSON_ID },
      publisher: { '@id': PERSON_ID },
      mainEntityOfPage: { '@id': `${url}#webpage` }
    })
  }

  if (project) {
    graph.push({
      '@type': 'CreativeWork',
      '@id': `${url}#project`,
      name: project.name,
      description,
      image: absoluteImage,
      keywords: project.stack,
      contributor: { '@id': PERSON_ID },
      mainEntityOfPage: { '@id': `${url}#webpage` }
    })
  }

  if (breadcrumb) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [{ name: SITE_NAME, path: '/' }, ...breadcrumb].map(
        (item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          item: localizedUrl(locale, item.path)
        })
      )
    })
  }

  // Escape "<" so no text can close the script tag
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph
  }).replace(/</g, '\\u003c')

  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={
          noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'
        }
      />

      {/* Open Graph */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:image" content={absoluteImage} />
      {image === DEFAULT_IMAGE && (
        <meta property="og:image:width" content="1200" />
      )}
      {image === DEFAULT_IMAGE && (
        <meta property="og:image:height" content="630" />
      )}
      <meta property="og:image:alt" content={title} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta
        property="og:locale"
        content={locale === 'es' ? 'es_ES' : 'en_US'}
      />
      {article && (
        <meta property="article:published_time" content={article.date} />
      )}
      {article && <meta property="article:author" content={SITE_URL} />}
      {article?.tags.map(tag => (
        <meta key={tag} property="article:tag" content={tag} />
      ))}

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@abatlles" />
      <meta name="twitter:creator" content="@abatlles" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={absoluteImage} />
      <meta name="twitter:image:alt" content={title} />

      {/* An error page has no address of its own */}
      {!noindex && <meta property="og:url" content={url} />}
      {!noindex && <link rel="canonical" href={url} />}
      {!noindex &&
        locales.map(l => (
          <link
            key={l}
            rel="alternate"
            hrefLang={l}
            href={localizedUrl(l, path)}
          />
        ))}
      {!noindex && (
        <link
          key="x-default"
          rel="alternate"
          hrefLang="x-default"
          href={localizedUrl(
            locales.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : locales[0],
            path
          )}
        />
      )}

      <link
        key="rss"
        rel="alternate"
        type="application/rss+xml"
        title={`${SITE_NAME} - Blog`}
        href={localizedUrl(locale, '/rss.xml')}
      />
      {article && (
        <link
          key="markdown"
          rel="alternate"
          type="text/markdown"
          href={`${url}.md`}
        />
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
    </Head>
  )
}

export default SEO
