import type { GetServerSideProps } from 'next'
import { getAllPosts } from '../lib/blog/api'
import { getI18nProps } from '../lib/i18n'
import { PROJECTS } from '../lib/seo-projects'
import { localizedUrl, PROFILES, SITE_NAME, toLocale } from '../lib/site'

const LABELS = {
  es: { pages: 'Páginas', projects: 'Trabajo y proyectos', links: 'Perfiles' },
  en: { pages: 'Pages', projects: 'Work and projects', links: 'Profiles' }
}

/** Plain-text map of the site for AI assistants (https://llmstxt.org). */
export const getServerSideProps: GetServerSideProps = async ({
  res,
  locale
}) => {
  const lang = toLocale(locale)
  const other = lang === 'es' ? 'en' : 'es'
  const { messages: m } = await getI18nProps(lang)
  const works = m.works as Record<string, string>
  const labels = LABELS[lang]

  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${m.seo.home.description}`,
    '',
    `${m.experience.travelportRole} · Travelport. ${m.experience.travelportDescription}`,
    '',
    `## ${labels.pages}`,
    '',
    ...(['experience', 'lab', 'blog', 'timeline'] as const).map(
      key =>
        `- [${m.seo[key].title}](${localizedUrl(lang, `/${key}`)}): ${m.seo[key].description}`
    ),
    '',
    `## ${labels.projects}`,
    '',
    ...PROJECTS.map(
      p =>
        `- [${p.name}](${localizedUrl(lang, `/projects/${p.slug}`)}) (${p.period}; ${p.stack.join(', ')}): ${works[p.textKey]}`
    ),
    '',
    '## Blog',
    '',
    ...getAllPosts(lang).map(
      post =>
        `- [${post.title}](${localizedUrl(lang, `/blog/${post.slug}.md`)}) (${post.date}): ${post.excerpt}`
    ),
    '',
    `## ${labels.links}`,
    '',
    `- [LinkedIn](${PROFILES.linkedin})`,
    `- [GitHub](${PROFILES.github})`,
    `- [${other === 'en' ? 'English version' : 'Versión en español'}](${localizedUrl(other, '/llms.txt')})`,
    ''
  ]

  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=43200'
  )
  res.end(lines.join('\n'))
  return { props: {} }
}

export default function Llms() {
  return null
}
