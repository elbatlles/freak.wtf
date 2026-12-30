import Head from 'next/head'
import { useRouter } from 'next/router'
import {
  absoluteUrl,
  DEFAULT_IMAGE,
  DEFAULT_LOCALE,
  LOCALES,
  localizedUrl,
  type PageSeo,
  structuredData
} from '../lib/seo'

interface SEOProps extends PageSeo {
  noindex?: boolean
}

const SEO: React.FC<SEOProps> = ({
  title,
  headline = title,
  description,
  image = DEFAULT_IMAGE,
  publishedAt,
  noindex = false
}) => {
  const { locale = DEFAULT_LOCALE, asPath } = useRouter()
  const cleanPath = asPath.split('?')[0].split('#')[0]
  const url = localizedUrl(locale, cleanPath)
  const imageUrl = absoluteUrl(image.src)

  // Map locale to Open Graph format
  const ogLocale = locale === 'es' ? 'es_ES' : 'en_US'
  const alternateLocale = locale === 'es' ? 'en_US' : 'es_ES'

  const jsonLd = structuredData({
    kind: publishedAt ? 'post' : cleanPath === '/' ? 'profile' : 'page',
    url,
    locale,
    title: headline,
    description,
    image: imageUrl,
    publishedAt
  })

  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      {noindex ? (
        <meta name="robots" content="noindex,nofollow" />
      ) : (
        <meta name="robots" content="index,follow,max-image-preview:large" />
      )}

      {/* Open Graph */}
      <meta property="og:title" content={headline} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={publishedAt ? 'article' : 'website'} />
      {publishedAt && (
        <meta property="article:published_time" content={publishedAt} />
      )}
      <meta property="og:url" content={url} />
      <meta property="og:image" content={imageUrl} />
      {image.width && (
        <meta property="og:image:width" content={String(image.width)} />
      )}
      {image.height && (
        <meta property="og:image:height" content={String(image.height)} />
      )}
      <meta property="og:image:alt" content={title} />
      <meta property="og:site_name" content="Angel Batlles" />
      <meta property="og:locale" content={ogLocale} />
      <meta property="og:locale:alternate" content={alternateLocale} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@abatlles" />
      <meta name="twitter:creator" content="@abatlles" />
      <meta name="twitter:title" content={headline} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={title} />

      {/* Language alternates for SEO */}
      {LOCALES.map(language => (
        <link
          key={language}
          rel="alternate"
          hrefLang={language}
          href={localizedUrl(language, cleanPath)}
        />
      ))}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={localizedUrl(DEFAULT_LOCALE, cleanPath)}
      />

      {/* Canonical URL */}
      <link rel="canonical" href={url} />

      {/* The blog as a feed, and each post as plain Markdown */}
      <link
        key="rss"
        rel="alternate"
        type="application/rss+xml"
        title="Angel Batlles - Blog"
        href={localizedUrl(locale, '/rss.xml')}
      />
      {publishedAt && (
        <link
          key="markdown"
          rel="alternate"
          type="text/markdown"
          href={`${url}.md`}
        />
      )}

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c')
        }}
      />
    </Head>
  )
}

export default SEO
