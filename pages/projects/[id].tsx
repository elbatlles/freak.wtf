import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  Link,
  List,
  Text
} from '@chakra-ui/react'
import type { GetStaticPaths, GetStaticProps } from 'next'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { LuArrowLeft, LuExternalLink } from 'react-icons/lu'
import Layout from '../../components/layouts/article'
import { ProjectGallery } from '../../components/project/ProjectGallery'
import { ArrowIcon, SectionHeading } from '../../components/SectionHeading'
import { outlineButton, primaryButton } from '../../lib/brand'
import { getI18nProps } from '../../lib/i18n'
import { getProject, PROJECTS, type Project } from '../../lib/projects'
import { metaDescription, type PageSeo } from '../../lib/seo'

const Fact = ({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}) => (
  <Box>
    <Text as="dt" fontSize="sm" color="gray.400">
      {label}
    </Text>
    <Text as="dd" mt={1} color="gray.100">
      {children}
    </Text>
  </Box>
)

const TravelportDetails = () => {
  const t = useTranslations('works')
  return (
    <Box as="section" className="reveal">
      <SectionHeading>{t('travelportWhatIWorkOn')}</SectionHeading>
      <List.Root
        maxW="65ch"
        gap={4}
        pl={5}
        css={{ '& li::marker': { color: 'phosphor.400' } }}
      >
        {['travelportItem1', 'travelportItem2', 'travelportItem3'].map(key => (
          <List.Item key={key} lineHeight="tall" color="text-muted">
            {t(key)}
          </List.Item>
        ))}
      </List.Root>
      <Text mt={6} maxW="65ch" fontSize="sm" lineHeight="tall" color="gray.400">
        {t('travelportGdsNote')}
      </Text>
    </Box>
  )
}

const ProjectCase = ({ project }: { project: Project }) => {
  const t = useTranslations('works')
  const parts = [
    { key: 'problem', title: t('caseProblem') },
    { key: 'role', title: t('caseRole') },
    { key: 'outcome', title: t('caseResult') }
  ]
  return (
    <Grid
      templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
      gap={{ base: 10, md: 8 }}
      mb={{ base: 10, md: 14 }}
    >
      {parts.map(({ key, title }) => (
        <Box as="section" key={key}>
          <SectionHeading>{title}</SectionHeading>
          <Text maxW="65ch" lineHeight="tall" color="text-muted">
            {t(`cases.${project.caseKey}.${key}`)}
          </Text>
        </Box>
      ))}
    </Grid>
  )
}

const ProjectPage = ({ id }: { id: string }) => {
  const t = useTranslations('works')
  const ui = useTranslations('ui')

  const project = getProject(id)
  const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length]
  const nameOf = (p: Project) => (p.nameKey ? t(p.nameKey) : p.name)
  const name = nameOf(project)
  const back =
    project.group === 'work'
      ? { href: '/experience', label: t('backExperience') }
      : { href: '/lab', label: t('backLab') }

  return (
    <Layout>
      <Link asChild color="phosphor.300" fontSize="sm" mb={6}>
        <NextLink href={back.href}>
          <LuArrowLeft aria-hidden /> {back.label}
        </NextLink>
      </Link>

      <Grid
        templateColumns={{ base: '1fr', md: '3fr 2fr' }}
        gap={{ base: 8, md: 16 }}
        mb={{ base: 10, md: 14 }}
      >
        <Box>
          <Heading
            as="h1"
            fontSize={{ base: '4xl', md: '6xl' }}
            lineHeight={1.05}
            letterSpacing="-0.03em"
            color="gray.50"
          >
            {name}
          </Heading>
          <Text
            mt={5}
            fontSize={{ base: 'md', md: 'lg' }}
            lineHeight="tall"
            color="text-muted"
            maxW="60ch"
          >
            {t(project.textKey)}
          </Text>
          {project.links.length > 0 && (
            <Flex mt={7} gap={3} wrap="wrap">
              {project.links.map(({ kind, href }, i) => (
                <Button
                  key={href}
                  asChild
                  variant={i === 0 ? 'solid' : 'outline'}
                  {...(i === 0 ? primaryButton : outlineButton)}
                >
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {ui(kind)} <LuExternalLink aria-hidden />
                  </a>
                </Button>
              ))}
            </Flex>
          )}
        </Box>

        <Grid as="dl" gap={5} alignContent="start" pt={{ md: 3 }}>
          <Fact label={t('year')}>
            {project.period}
            {project.period.endsWith('–') && ` ${ui('today')}`}
          </Fact>
          {id === 'travelport' && (
            <>
              <Fact label={t('role')}>{t('travelportRoleName')}</Fact>
              <Fact label={t('location')}>{t('travelportPlace')}</Fact>
            </>
          )}
          <Fact label={t('stack')}>{project.stack}</Fact>
        </Grid>
      </Grid>

      {project.caseKey && <ProjectCase project={project} />}

      {project.images.length > 0 && (
        <ProjectGallery name={name} images={project.images} />
      )}

      {id === 'travelport' && <TravelportDetails />}

      {project.video && (
        <Box
          mt={{ base: 10, md: 14 }}
          aspectRatio="16 / 9"
          borderRadius="xl"
          overflow="hidden"
          bg="surface"
          border="1px solid"
          borderColor="line"
        >
          <iframe
            src={project.video}
            title={t('video', { name })}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            style={{ border: 0, width: '100%', height: '100%' }}
          />
        </Box>
      )}

      <Box
        asChild
        display="block"
        mt={{ base: 14, md: 20 }}
        pt={8}
        data-ledge
        borderTop="1px solid"
        borderColor="line"
        className="group"
      >
        <NextLink href={`/projects/${next.id}`}>
          <Text fontSize="sm" color="gray.400">
            {t('nextProject')}
          </Text>
          <Flex
            mt={1}
            align="center"
            gap={3}
            fontFamily="heading"
            fontSize={{ base: '2xl', md: '3xl' }}
            fontWeight="semibold"
            letterSpacing="-0.02em"
            color="gray.50"
            transition="color 0.2s ease"
            _groupHover={{ color: 'phosphor.300' }}
          >
            {nameOf(next)}
            <ArrowIcon />
          </Flex>
        </NextLink>
      </Box>
    </Layout>
  )
}

export const getStaticPaths: GetStaticPaths = ({ locales = ['es'] }) => ({
  paths: PROJECTS.flatMap(({ id }) =>
    locales.map(locale => ({ params: { id }, locale }))
  ),
  fallback: false
})

export const getStaticProps: GetStaticProps = async ({ params, locale }) => {
  const { messages } = await getI18nProps(locale)
  const { id, name, nameKey, textKey, images } = getProject(
    params?.id as string
  )
  const texts: Record<string, string> = messages.works
  const headline = nameKey ? texts[nameKey] : name
  const seo: PageSeo = {
    title: `${headline} - Angel Batlles`,
    headline,
    description: metaDescription(texts[textKey]),
    ...(images[0] && { image: images[0] })
  }
  return { props: { messages, id, seo } }
}

export default ProjectPage
