import { Box, Flex, Grid, Heading, Text } from '@chakra-ui/react'
import Image from 'next/image'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import type { PostSummary } from '../../lib/blog/summary'
import { PixelReveal } from '../motion/PixelReveal'
import { PostMeta } from './PostMeta'

interface PostRowProps {
  post: PostSummary
  headingLevel: 'h2' | 'h3'
}

export const PostRow = ({ post, headingLevel }: PostRowProps) => {
  const t = useTranslations('blog')
  return (
    <Box
      asChild
      display="block"
      py={{ base: 6, md: 8 }}
      borderTop="1px solid"
      borderColor="line"
      className="group reveal"
      data-spot={post.slug}
      data-ledge
    >
      <NextLink href={`/blog/${post.slug}`}>
        <Grid
          templateColumns={{
            base: '1fr',
            md: post.image ? '1fr 240px' : '1fr'
          }}
          gap={{ base: 5, md: 10 }}
          alignItems="start"
        >
          <Box>
            <Heading
              as={headingLevel}
              fontSize={{ base: 'xl', md: '2xl' }}
              fontWeight="semibold"
              lineHeight={1.25}
              letterSpacing="-0.02em"
              color="gray.50"
              transition="color 0.2s ease"
              _groupHover={{ color: 'phosphor.300' }}
              css={{ textWrap: 'balance' }}
            >
              {post.title}
            </Heading>
            <Text mt={3} maxW="65ch" lineHeight="tall" color="text-muted">
              {post.excerpt}
            </Text>
            <Flex mt={4} wrap="wrap" columnGap={5} rowGap={1}>
              <PostMeta post={post} />
              <Text fontSize="sm" color="gray.400">
                {t(`filters.${post.category}`)}
              </Text>
            </Flex>
          </Box>
          {post.image && (
            <PixelReveal
              aspectRatio="3 / 2"
              borderRadius="lg"
              border="1px solid"
              borderColor="line"
              order={{ base: -1, md: 0 }}
            >
              <Image
                src={post.image}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 240px"
                className="shot"
              />
            </PixelReveal>
          )}
        </Grid>
      </NextLink>
    </Box>
  )
}
