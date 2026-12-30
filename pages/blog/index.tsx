import { Box, Heading, Text } from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import { useTranslations } from 'next-intl'
import { PostRow } from '../../components/blog/PostRow'
import Layout from '../../components/layouts/article'
import { PageHeader } from '../../components/PageHeader'
import { getAllPosts } from '../../lib/blog/api'
import { type PostSummary, toSummary } from '../../lib/blog/summary'
import { getI18nProps } from '../../lib/i18n'

const Blog = ({ posts }: { posts: PostSummary[] }) => {
  const t = useTranslations('blog')

  return (
    <Layout title={t('title')}>
      <PageHeader path="blog" title={t('title')} lead={t('subtitle')} />
      {posts.length === 0 ? (
        <Box>
          <Heading as="h2" size="lg" mb={3}>
            {t('commingSoon')}
          </Heading>
          <Text color="text-muted" maxW="65ch">
            {t('comingSoonText')}
          </Text>
        </Box>
      ) : (
        posts.map(post => (
          <PostRow key={post.slug} post={post} headingLevel="h2" />
        ))
      )}
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  const posts = getAllPosts(locale === 'en' ? 'en' : 'es').map(toSummary)
  return { props: { messages, posts } }
}

export default Blog
