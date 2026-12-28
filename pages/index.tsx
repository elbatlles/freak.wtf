import { Box, SimpleGrid, Stack } from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import { PostRow } from '../components/blog/PostRow'
import { AboutSection } from '../components/home/AboutSection'
import { HeroSection } from '../components/home/HeroSection'
import Layout from '../components/layouts/article'
import { ProjectCard } from '../components/project/ProjectCard'
import { SectionHeading } from '../components/SectionHeading'
import { getAllPosts } from '../lib/blog/api'
import { type PostSummary, toSummary } from '../lib/blog/summary'
import { getI18nProps } from '../lib/i18n'

const HOME_POSTS = 2

const Home = ({ posts }: { posts: PostSummary[] }) => {
  const { locale } = useRouter()
  const t = useTranslations('home')
  const work = useTranslations('work')

  return (
    <Layout>
      <HeroSection locale={locale} />
      <Stack gap={{ base: 20, md: 28 }} mt={{ base: 16, md: 24 }}>
        <AboutSection />

        <Box as="section">
          <SectionHeading link={{ href: '/experience', label: t('allWork') }}>
            {t('selectedWork')}
          </SectionHeading>
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={{ base: 10, md: 8 }}>
            <ProjectCard id="pideme" title="Pídeme">
              {work('textPideme')}
            </ProjectCard>
            <ProjectCard id="appKumux" title="Kumux App">
              {work('textAppkumux')}
            </ProjectCard>
            <ProjectCard id="media" title="IA-Prevent">
              {work('textMedia')}
            </ProjectCard>
          </SimpleGrid>
        </Box>

        {posts.length > 0 && (
          <Box as="section">
            <SectionHeading link={{ href: '/blog', label: t('allPosts') }}>
              {t('latestPosts')}
            </SectionHeading>
            {posts.map(post => (
              <PostRow key={post.slug} post={post} headingLevel="h3" />
            ))}
          </Box>
        )}
      </Stack>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  const posts = getAllPosts(locale === 'en' ? 'en' : 'es')
    .slice(0, HOME_POSTS)
    .map(toSummary)
  return { props: { messages, posts } }
}

export default Home
