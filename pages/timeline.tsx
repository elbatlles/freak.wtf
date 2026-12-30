import { Box, Grid, Heading, Text } from '@chakra-ui/react'
import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import type { GetStaticProps } from 'next'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import Layout from '../components/layouts/article'
import { PageHeader } from '../components/PageHeader'
import { getI18nProps } from '../lib/i18n'

// Horizontal centre of the line, shared by the track and the marker
const LINE_X = { base: '11px', md: '131px' }

const Timeline = () => {
  const t = useTranslations('timeline')
  const years = Object.keys(t.raw('events') as Record<string, unknown>)

  const listRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ['start 55%', 'end 55%']
  })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28 })
  const markerTop = useTransform(progress, p => `${p * 100}%`)

  return (
    <Layout title="Timeline">
      <PageHeader title={t('title')} lead={t('subtitle')} />

      <Box ref={listRef} position="relative" maxW="4xl">
        <Box
          aria-hidden
          position="absolute"
          top={0}
          bottom={0}
          left={LINE_X}
          w="2px"
          bg="line"
        >
          <motion.div
            className="motion-only"
            style={{
              scaleY: progress,
              transformOrigin: 'top',
              height: '100%',
              background: '#46c866'
            }}
          />
          {/* The logo walks down the line as you scroll */}
          <motion.div
            className="motion-only"
            style={{
              position: 'absolute',
              top: markerTop,
              left: -11,
              width: 24,
              marginTop: -12,
              background: '#0a0e0b',
              zIndex: 1
            }}
          >
            <Image
              src="/logo.png"
              alt=""
              width={48}
              height={49}
              style={{ width: 24, height: 'auto', imageRendering: 'pixelated' }}
            />
          </motion.div>
        </Box>

        <Box as="ol" listStyleType="none">
          {years.map(year => (
            <Grid
              as="li"
              key={year}
              className="reveal"
              data-spot={year}
              templateColumns={{ base: '1fr', md: '100px 1fr' }}
              columnGap={16}
              pl={{ base: 10, md: 0 }}
              pb={{ base: 10, md: 14 }}
            >
              <Text
                as="time"
                fontFamily="heading"
                fontSize={{ base: 'lg', md: '3xl' }}
                fontWeight="semibold"
                lineHeight={1.2}
                letterSpacing="-0.02em"
                color="phosphor.300"
                textAlign={{ md: 'right' }}
              >
                {year}
              </Text>
              <Box pt={{ md: 1 }}>
                <Heading
                  as="h2"
                  fontSize="lg"
                  fontWeight="semibold"
                  color="gray.50"
                >
                  {t(`events.${year}.title`)}
                </Heading>
                <Text
                  mt={1.5}
                  maxW="62ch"
                  lineHeight="tall"
                  color="text-muted"
                  css={{ '& a': { color: '{colors.phosphor.300} !important' } }}
                  dangerouslySetInnerHTML={{
                    __html: t.raw(`events.${year}.description`) as string
                  }}
                />
              </Box>
            </Grid>
          ))}
        </Box>
      </Box>

      <Box pl={{ base: 10, md: '164px' }} maxW="4xl" className="reveal">
        <Heading as="h2" fontSize="2xl" letterSpacing="-0.02em">
          {t('whatNext')}
        </Heading>
        <Text mt={2} maxW="62ch" lineHeight="tall" color="text-muted">
          {t('continues')}
        </Text>
      </Box>
    </Layout>
  )
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  const { messages } = await getI18nProps(locale)
  return { props: { messages } }
}

export default Timeline
