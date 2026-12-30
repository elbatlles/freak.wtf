import type { GetServerSideProps } from 'next'
import { getAllPosts } from '../lib/blog/api'
import { LINKEDIN_URL } from '../lib/contact'
import { getI18nProps } from '../lib/i18n'
import { PROJECTS } from '../lib/projects'
import { localizedUrl } from '../lib/seo'

const LABELS = {
  es: { pages: 'Páginas', projects: 'Trabajo y proyectos', links: 'Perfiles' },
  en: { pages: 'Pages', projects: 'Work and projects', links: 'Profiles' }
}

/** Plain-text map of the site for AI assistants (https://llmstxt.org). */
export const getServerSideProps: GetServerSideProps = async ({
  res,
  locale
}) => {
  const lang = locale === 'en' ? 'en' : 'es'
  const other = lang === 'es' ? 'en' : 'es'
  const { messages: m } = await getI18nProps(lang)
  const works = m.works as Record<string, string>
  const labels = LABELS[lang]

  const lines = [
    '# Angel Batlles',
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
        `- [${p.nameKey ? works[p.nameKey] : p.name}](${localizedUrl(lang, `/projects/${p.id}`)}) (${p.period}; ${p.stack}): ${works[p.textKey]}`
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
    `- [LinkedIn](${LINKEDIN_URL})`,
    '- [GitHub](https://github.com/elbatlles)',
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
