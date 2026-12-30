import { Button, Heading, Text } from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import Layout from '../components/layouts/article'
import { Prompt } from '../components/PageHeader'
import { primaryButton } from '../lib/brand'
import { getI18nProps } from '../lib/i18n'

const ServerError = () => {
  const t = useTranslations('serverError')
  const notFound = useTranslations('notFound')
  return (
    <Layout>
      <Prompt path="500" />
      <Heading
        as="h1"
        fontSize={{ base: '4xl', md: '6xl' }}
        letterSpacing="-0.03em"
        lineHeight={1.05}
      >
        {t('heading')}
      </Heading>
      <Text mt={4} color="text-muted" maxW="60ch">
        {t('description')}
      </Text>
      <Button asChild mt={7} {...primaryButton}>
        <NextLink href="/">{notFound('back')}</NextLink>
      </Button>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  return { props: { messages } }
}

export default ServerError
