import { Box, Flex, Heading, Link, Text } from '@chakra-ui/react'
import { motion, useScroll } from 'framer-motion'
import type { GetStaticPaths, GetStaticProps } from 'next'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import { LuArrowLeft } from 'react-icons/lu'
import { PostMeta } from '../../components/blog/PostMeta'
import { PostRow } from '../../components/blog/PostRow'
import { Recap } from '../../components/blog/Recap'
import Layout from '../../components/layouts/article'
import { SectionHeading } from '../../components/SectionHeading'
import {
  type BlogPost,
  getAllPosts,
  getPostBySlug,
  markdownToHtml
} from '../../lib/blog/api'
import { type PostSummary, toSummary } from '../../lib/blog/summary'
import { getI18nProps } from '../../lib/i18n'
import { metaDescription, type PageSeo } from '../../lib/seo'

interface BlogPostPageProps {
  post: BlogPost & { htmlContent: string }
  next: PostSummary | null
}

const proseStyles = {
  '& > * + *': { mt: 6 },
  '& h2, & h3': {
    fontFamily: 'heading',
    fontWeight: 'semibold',
    lineHeight: 1.25,
    letterSpacing: '-0.02em',
    color: 'gray.50',
    textWrap: 'balance'
  },
  '& h2': { fontSize: { base: '2xl', md: '3xl' }, mt: 14 },
  '& h3': { fontSize: 'xl', mt: 10 },
  '& strong': { color: 'gray.50', fontWeight: 'semibold' },
  '& ul, & ol': { pl: 6 },
  '& ul': { listStyleType: 'square' },
  '& ol': { listStyleType: 'decimal' },
  '& li + li': { mt: 2 },
  '& li::marker': { color: 'phosphor.400' },
  '& a': {
    color: 'link-color',
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
    _hover: { color: 'phosphor.200' }
  },
  '& blockquote': {
    my: 10,
    fontFamily: 'heading',
    fontSize: { base: 'xl', md: '2xl' },
    lineHeight: 1.4,
    letterSpacing: '-0.01em',
    color: 'phosphor.200',
    textWrap: 'balance'
  },
  '& code': {
    bg: 'code-inline-bg',
    px: 1.5,
    py: 0.5,
    borderRadius: 'sm',
    fontSize: '0.875em',
    fontFamily: 'mono'
  },
  '& pre': {
    bg: 'code-block-bg',
    p: 5,
    borderRadius: 'lg',
    overflowX: 'auto',
    fontSize: 'sm',
    lineHeight: 1.7,
    border: '1px solid',
    borderColor: 'line'
  },
  '& pre code': { bg: 'transparent', p: 0, fontSize: 'inherit' },
  '& img': {
    my: 10,
    maxW: '100%',
    height: 'auto',
    borderRadius: 'lg'
  },
  '& hr': { my: 12, borderColor: 'line' },
  '& table': { display: 'block', overflowX: 'auto' },
  '& th, & td': {
    borderBottom: '1px solid',
    borderColor: 'line',
    px: 3,
    py: 2,
    textAlign: 'left'
  }
}

const BlogPostPage: React.FC<BlogPostPageProps> = ({ post, next }) => {
  const t = useTranslations('blog')
  const bodyRef = useRef<HTMLDivElement>(null)
  const hasRecap = post.recap.length > 0
  const { scrollYProgress } = useScroll({
    target: bodyRef,
    offset: ['start center', 'end end']
  })

  const goToText = () => {
    const isStill = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    bodyRef.current?.scrollIntoView({ behavior: isStill ? 'auto' : 'smooth' })
    // The keyboard and screen readers go on from there too
    bodyRef.current?.focus({ preventScroll: true })
  }

  return (
    <Layout>
      <motion.div
        aria-hidden
        style={{
          scaleX: scrollYProgress,
          transformOrigin: 'left',
          position: 'fixed',
          top: 64,
          left: 0,
          right: 0,
          height: 2,
          background: '#60e080',
          zIndex: 1000
        }}
      />

      <Box maxW="44rem" mx="auto" mt={hasRecap ? { md: -8 } : undefined}>
        <Link asChild color="phosphor.300" fontSize="sm" mb={hasRecap ? 4 : 6}>
          <NextLink href="/blog">
            <LuArrowLeft aria-hidden /> {t('backToBlog')}
          </NextLink>
        </Link>

        <Heading
          as="h1"
          fontSize={
            hasRecap ? { base: '2xl', md: '4xl' } : { base: '3xl', md: '5xl' }
          }
          fontWeight="bold"
          lineHeight={1.1}
          letterSpacing="-0.03em"
          color="gray.50"
          css={{ textWrap: 'balance' }}
        >
          {post.title}
        </Heading>
        {/* The recap says the same, and it has to be seen on arrival */}
        {!hasRecap && (
          <Text
            mt={5}
            fontSize={{ base: 'lg', md: 'xl' }}
            lineHeight="tall"
            color="text-muted"
          >
            {post.excerpt}
          </Text>
        )}
        <Flex
          mt={hasRecap ? 3 : 6}
          pb={hasRecap ? 4 : 8}
          mb={hasRecap ? 5 : 10}
          wrap="wrap"
          columnGap={5}
          rowGap={1}
          data-ledge="bottom"
          borderBottom="1px solid"
          borderColor="line"
        >
          <Text fontSize="sm" color="gray.200">
            {post.author}
          </Text>
          <PostMeta post={post} />
        </Flex>

        {hasRecap && <Recap panels={post.recap} onRead={goToText} />}

        {/* HTML sanitised at build time from our own markdown */}
        <Box
          ref={bodyRef}
          tabIndex={-1}
          outline="none"
          scrollMarginTop="100px"
          fontSize={{ base: 'md', md: 'lg' }}
          lineHeight={1.75}
          color="text-muted"
          css={proseStyles}
          dangerouslySetInnerHTML={{ __html: post.htmlContent }}
        />

        <Flex mt={12} gap={4} wrap="wrap" fontSize="sm" color="gray.400">
          {post.tags.map(tag => (
            <span key={tag}>#{tag}</span>
          ))}
        </Flex>
      </Box>

      {next && (
        <Box as="aside" mt={{ base: 16, md: 24 }}>
          <SectionHeading>{t('nextPost')}</SectionHeading>
          <PostRow post={next} headingLevel="h3" />
        </Box>
      )}
    </Layout>
  )
}

export const getStaticPaths: GetStaticPaths = async ({ locales }) => {
  const paths: { params: { slug: string }; locale: string }[] = []

  // Generate paths for each locale
  for (const locale of locales || ['es', 'en']) {
    try {
      const posts = getAllPosts(locale as 'en' | 'es')
      const localePaths = posts.map(post => ({
        params: { slug: post.slug },
        locale
      }))
      paths.push(...localePaths)
    } catch {
      // If no posts exist yet, continue
      console.log(`No posts found for locale: ${locale}`)
    }
  }

  return {
    paths,
    fallback: 'blocking'
  }
}

export const getStaticProps: GetStaticProps = async ({ params, locale }) => {
  const lang = (locale || 'es') as 'en' | 'es'
  const slug = params?.slug as string

  try {
    const post = getPostBySlug(slug, lang)

    if (!post) {
      return {
        notFound: true
      }
    }

    // The page already shows the title, so drop the one that opens the body
    const htmlContent = await markdownToHtml(
      post.content.replace(/^\s*# .*\n/, '')
    )
    const others = getAllPosts(lang).filter(other => other.slug !== slug)
    const { messages } = await getI18nProps(locale)
    const seo: PageSeo = {
      title: `${post.title} - Angel Batlles`,
      headline: post.title,
      description: metaDescription(post.excerpt),
      publishedAt: post.date,
      ...(post.image && { image: { src: post.image } })
    }

    return {
      props: {
        messages,
        seo,
        post: {
          ...post,
          htmlContent
        },
        next: others[0] ? toSummary(others[0]) : null
      },
      revalidate: 60 // Revalidate every minute
    }
  } catch {
    return {
      notFound: true
    }
  }
}

export default BlogPostPage
