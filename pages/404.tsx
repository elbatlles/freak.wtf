import { Box, Button, Heading, Text } from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import Layout from '../components/layouts/article'
import { PixelScatter } from '../components/motion/PixelScatter'
import { primaryButton } from '../lib/brand'
import { getI18nProps } from '../lib/i18n'

const NotFound = () => {
  const t = useTranslations('notFound')
  return (
    <Layout>
      <Box h={{ base: '200px', md: '340px' }} mb={{ base: 4, md: 6 }}>
        <PixelScatter text="404" />
      </Box>
      <Heading
        as="h1"
        fontSize={{ base: '3xl', md: '4xl' }}
        letterSpacing="-0.02em"
      >
        {t('heading')}
      </Heading>
      <Text mt={3} color="text-muted" maxW="60ch">
        {t('description')}
      </Text>
      <Button asChild mt={7} {...primaryButton}>
        <NextLink href="/">{t('back')}</NextLink>
      </Button>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  return { props: { messages } }
}

export default NotFound
