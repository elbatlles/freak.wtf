/** Public origin. The bare domain redirects here, so every absolute URL uses www. */
export const SITE_URL = 'https://www.freak.wtf'
export const SITE_NAME = 'Angel Batlles'
export const LOCALES = ['es', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'es'

export const PROFILES = {
  github: 'https://github.com/elbatlles',
  linkedin: 'https://www.linkedin.com/in/abatlles/',
  twitter: 'https://twitter.com/abatlles'
} as const

export const toLocale = (value: string | undefined): Locale =>
  value === 'en' ? 'en' : 'es'

/** Absolute URL of `path` in `locale` (the default locale has no prefix). */
export const localizedUrl = (locale: string, path: string) => {
  const cleanPath = path === '/' ? '' : path
  return locale === DEFAULT_LOCALE
    ? `${SITE_URL}${cleanPath || '/'}`
    : `${SITE_URL}/${locale}${cleanPath}`
}

export const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
