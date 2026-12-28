import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  SimpleGrid,
  Text
} from '@chakra-ui/react'
import type { GetStaticProps } from 'next'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { LuExternalLink } from 'react-icons/lu'
import Layout from '../components/layouts/article'
import { PageHeader } from '../components/PageHeader'
import { ProjectCard } from '../components/project/ProjectCard'
import { ArrowIcon, SectionHeading } from '../components/SectionHeading'
import { GITHUB_URL } from '../lib/contact'
import { getI18nProps } from '../lib/i18n'
import { PROJECTS } from '../lib/projects'

interface ExperimentProps {
  name: string
  period: string
  field: string
  description: string
  link?: { href: string; label: string }
  /** Id of the project page, when it has one */
  projectId?: string
  active?: boolean
}

const Experiment = ({
  name,
  period,
  field,
  description,
  link,
  projectId,
  active
}: ExperimentProps) => {
  const t = useTranslations('experiments')
  return (
    <Grid
      as="li"
      className="reveal"
      templateColumns={{ base: '1fr', md: '220px 1fr' }}
      columnGap={12}
      rowGap={3}
      py={{ base: 7, md: 8 }}
      borderTop="1px solid"
      borderColor="line"
    >
      <Box>
        <Flex align="center" gap={2} fontSize="sm" color="gray.400">
          <Box
            aria-hidden
            boxSize="8px"
            bg={active ? 'phosphor.400' : 'gray.500'}
            animation={
              active ? 'status-pulse 1.6s steps(2) infinite' : undefined
            }
          />
          {active ? t('active') : t('hobby')}
        </Flex>
        <Text mt={1} fontSize="sm" color="gray.400">
          {period}
        </Text>
      </Box>
      <Box>
        <Heading
          as="h3"
          fontSize={{ base: 'xl', md: '2xl' }}
          fontWeight="semibold"
          letterSpacing="-0.02em"
          color="gray.50"
        >
          {name}
        </Heading>
        <Text mt={2} maxW="65ch" lineHeight="tall" color="text-muted">
          {description}
        </Text>
        <Flex mt={3} columnGap={6} rowGap={2} wrap="wrap" align="center">
          <Text fontSize="xs" fontFamily="mono" color="gray.400">
            {field}
          </Text>
          {projectId && (
            <Link asChild fontSize="sm" color="phosphor.300" className="group">
              <NextLink href={`/projects/${projectId}`}>
                {t('viewProject')} <ArrowIcon />
              </NextLink>
            </Link>
          )}
          {link && (
            <Link
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              fontSize="sm"
              color="phosphor.300"
            >
              {link.label} <LuExternalLink aria-hidden size={13} />
            </Link>
          )}
        </Flex>
      </Box>
    </Grid>
  )
}

const Lab = () => {
  const t = useTranslations('experiments')
  const ui = useTranslations('ui')
  const work = useTranslations('works')

  return (
    <Layout title={t('title')}>
      <PageHeader path="lab" title={t('title')} lead={t('lead')} />

      <Box as="section" mb={{ base: 16, md: 24 }}>
        <SectionHeading>{t('buildingNow')}</SectionHeading>
        <Box as="ul" listStyleType="none">
          <Experiment
            active
            name="freak.wtf"
            period={`2024 – ${ui('today')}`}
            field="Next.js / Three.js / RAG"
            description={t('freakwtf')}
            link={{ href: GITHUB_URL, label: ui('source') }}
          />
          <Experiment
            active
            name="auren"
            period={`2025 – ${ui('today')}`}
            field="FinTech"
            description={t('auren')}
            link={{
              href: 'https://finance-landing-three.vercel.app/',
              label: ui('website')
            }}
          />
          <Experiment
            active
            name="beefy-guardian"
            period={`2025 – ${ui('today')}`}
            field="DeFi / Node.js"
            description={t('beefyGuardian')}
            projectId="beefy-guardian"
          />
          <Experiment
            active
            name="NoRepDetect"
            period={`2026 – ${ui('today')}`}
            field="Computer vision / Python"
            description={t('noRepDetect')}
            projectId="norepdetect"
          />
          <Experiment
            active
            name="ai-dev-flow"
            period={`2025 – ${ui('today')}`}
            field="AI / Multi-agent"
            description={t('aiDevFlow')}
          />
          <Experiment
            name="Home Assistant"
            period={t('ongoing')}
            field="Home automation"
            description={t('homeAssistant')}
          />
        </Box>
      </Box>

      <Box as="section" mb={{ base: 16, md: 24 }}>
        <SectionHeading>{t('pastExperiments')}</SectionHeading>
        <SimpleGrid columns={{ base: 1, md: 3 }} gap={{ base: 10, md: 8 }}>
          <ProjectCard id="pideme" title="Pídeme">
            {t('textPideme')}
          </ProjectCard>
          <ProjectCard id="media" title="IA-Prevent">
            {t('textMedia')}
          </ProjectCard>
          <ProjectCard id="personalweb" title={work('namePersonal')}>
            {t('textPersonal')}
          </ProjectCard>
        </SimpleGrid>
      </Box>

      <Box as="section">
        <SectionHeading>{t('learningProjects')}</SectionHeading>
        <Box as="ul" listStyleType="none">
          {PROJECTS.filter(p => p.group === 'learning').map(project => (
            <Box
              as="li"
              key={project.id}
              borderTop="1px solid"
              borderColor="line"
            >
              <Flex
                asChild
                py={4}
                gap={4}
                align="center"
                justify="space-between"
                className="group"
              >
                <NextLink href={`/projects/${project.id}`}>
                  <Text
                    as="span"
                    flex={1}
                    fontWeight="medium"
                    color="gray.100"
                    transition="color 0.2s ease"
                    _groupHover={{ color: 'phosphor.300' }}
                  >
                    {project.nameKey ? work(project.nameKey) : project.name}
                  </Text>
                  <Text
                    as="span"
                    display={{ base: 'none', md: 'block' }}
                    flex={1}
                    fontSize="xs"
                    fontFamily="mono"
                    color="gray.400"
                  >
                    {project.stack}
                  </Text>
                  <ArrowIcon />
                </NextLink>
              </Flex>
            </Box>
          ))}
        </Box>
      </Box>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  return { props: { messages } }
}

export default Lab
