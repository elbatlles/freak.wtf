import { Box, Button, Grid, Heading, SimpleGrid, Text } from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import Layout from '../components/layouts/article'
import { PageHeader } from '../components/PageHeader'
import { ProjectCard } from '../components/project/ProjectCard'
import { outlineButton } from '../lib/brand'
import { getI18nProps } from '../lib/i18n'

interface CompanyProps {
  name: string
  period?: string
  role?: string
  children: React.ReactNode
}

/** Company on the left, staying in view while its work scrolls past */
const Company = ({ name, period, role, children }: CompanyProps) => (
  <Grid
    as="section"
    data-spot={name}
    data-ledge
    templateColumns={{ base: '1fr', md: '220px 1fr' }}
    gap={{ base: 6, md: 12 }}
    py={{ base: 10, md: 14 }}
    borderTop="1px solid"
    borderColor="line"
  >
    <Box position={{ md: 'sticky' }} top={{ md: 24 }} alignSelf="start">
      <Heading
        as="h2"
        fontSize={{ base: '2xl', md: '3xl' }}
        fontWeight="semibold"
        letterSpacing="-0.02em"
        lineHeight={1.2}
        color="gray.50"
      >
        {name}
      </Heading>
      {period && (
        <Text mt={2} fontSize="sm" color="phosphor.300">
          {period}
        </Text>
      )}
      {role && (
        <Text mt={1} fontSize="sm" color="gray.400">
          {role}
        </Text>
      )}
    </Box>
    {children}
  </Grid>
)

/** What I do or did at a company, told in a paragraph */
const Job = ({
  text,
  children
}: {
  text: string
  children?: React.ReactNode
}) => (
  <Box>
    <Text
      fontSize={{ base: 'lg', md: '2xl' }}
      lineHeight={1.5}
      letterSpacing="-0.01em"
      color="gray.100"
      maxW="40em"
    >
      {text}
    </Text>
    {children}
  </Box>
)

const Experience = () => {
  const t = useTranslations('experience')
  const ui = useTranslations('ui')

  return (
    <Layout>
      <PageHeader title={t('title')} lead={t('lead')} />

      <Company
        name="Cognizant"
        period={`${t('cognizantStart')} – ${ui('today')}`}
        role={t('cognizantRole')}
      >
        <Job text={t('cognizantDescription')} />
      </Company>

      <Company
        name="Travelport"
        period="2022 – 2026"
        role={t('travelportRole')}
      >
        <Job text={t('travelportDescription')}>
          <Button asChild variant="outline" mt={7} {...outlineButton}>
            <NextLink href="/projects/travelport">
              {t('travelportCta')}
            </NextLink>
          </Button>
        </Job>
      </Company>

      <Company name="Kumux" period="2020 – 2021">
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={{ base: 10, sm: 8 }}>
          <ProjectCard id="kumux" title={t('kumuxTitle')}>
            {t('kumuxText')}
          </ProjectCard>
          <ProjectCard id="appKumux" title={t('appKumuxTitle')}>
            {t('textAppkumux')}
          </ProjectCard>
        </SimpleGrid>
      </Company>

      <Company name="Grafix">
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={{ base: 10, sm: 8 }}>
          <ProjectCard id="aqdindustrial" title="AQD Industrial">
            {t('textAQD')}
          </ProjectCard>
          <ProjectCard id="littlebox" title="Littlebox">
            {t('textLittlebox')}
          </ProjectCard>
        </SimpleGrid>
      </Company>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  return { props: { messages } }
}

export default Experience
