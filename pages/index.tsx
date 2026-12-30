import { Box, Stack } from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import { PostRow } from '../components/blog/PostRow'
import { AboutSection } from '../components/home/AboutSection'
import { HeroSection } from '../components/home/HeroSection'
import Layout from '../components/layouts/article'
import { SectionHeading } from '../components/SectionHeading'
import { getAllPosts } from '../lib/blog/api'
import { type PostSummary, toSummary } from '../lib/blog/summary'
import { getI18nProps } from '../lib/i18n'

const HOME_POSTS = 2

const Home = ({ posts }: { posts: PostSummary[] }) => {
  const { locale } = useRouter()
  const t = useTranslations('home')

  return (
    <Layout>
      <HeroSection locale={locale} />
      <Stack gap={{ base: 20, md: 28 }} mt={14}>
        <AboutSection />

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
