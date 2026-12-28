import {
  Box,
  Button,
  Grid,
  Heading,
  HStack,
  useBreakpointValue
} from '@chakra-ui/react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { outlineButton, primaryButton } from '../../lib/brand'
import { Prompt } from '../PageHeader'
import { ArrowIcon } from '../SectionHeading'
import MiniTerminal from './MiniTerminal'

const VoxelMeHomepage = dynamic(() => import('./VoxelMeHomepage'), {
  ssr: false
})

// The viewport minus the navbar and the peek of the next section
const HERO_HEIGHT = 'min(100svh - 176px, 760px)'

const TOGGLE_OPTIONS = [
  { label: '◎ 3D', value: false },
  { label: '> terminal', value: true }
] as const

interface HeroSectionProps {
  locale: string | undefined
}

export const HeroSection = ({ locale }: HeroSectionProps) => {
  const t = useTranslations('home')
  // "Software engineer / AI & CrossFit / Always in beta": one line each
  const segments = (t('subName') as string).split('/')
  // On mobile the terminal and the 3D model share one spot, terminal first so
  // Three.js doesn't block the initial load.
  const [showTerminal, setShowTerminal] = useState(true)
  const [loadThreeD, setLoadThreeD] = useState(false)
  const [modelReady, setModelReady] = useState(false)
  // undefined during SSR/hydration — default to true (mobile-first: don't mount 3D)
  const isMobile = useBreakpointValue({ base: true, md: false }) ?? true

  useEffect(() => {
    // Load Three.js only AFTER LCP has been observed (or after 5s fallback).
    // requestIdleCallback fires too early on desktop (immediately after hydration),
    // causing Three.js WebGL compilation to block the main thread during TBT window.
    let settled = false
    const load = () => {
      if (settled) return
      settled = true
      setLoadThreeD(true)
    }

    // Wait for LCP to fire, then load Three.js on the next idle frame
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const po = new PerformanceObserver(list => {
          // LCP entries can keep firing; schedule load after the last one
          list.getEntries()
          // Give the browser one more frame after LCP before loading
          requestAnimationFrame(() => setTimeout(load, 300))
        })
        po.observe({ type: 'largest-contentful-paint', buffered: true })
        // Fallback: load after 5s regardless
        const fallback = setTimeout(load, 5000)
        return () => {
          po.disconnect()
          clearTimeout(fallback)
        }
      } catch {
        // PerformanceObserver not supported
      }
    }
    // Final fallback for old browsers
    const id = setTimeout(load, 3000)
    return () => clearTimeout(id)
  }, [])

  return (
    <Grid
      as="section"
      templateAreas={{
        base: '"intro" "toggle" "panel" "actions"',
        md: '"intro model" "panel model" "actions model"'
      }}
      templateColumns={{
        base: 'minmax(0, 1fr)',
        md: 'minmax(0, 7fr) minmax(0, 5fr)'
      }}
      templateRows={{ md: 'auto auto 1fr' }}
      columnGap={{ md: 8, lg: 12 }}
      rowGap={6}
      // Leaves the top of the next section in view, so there is a reason to
      // scroll
      minH={{ md: `calc(${HERO_HEIGHT})` }}
      borderBottom={{ md: '1px solid' }}
      borderColor={{ md: 'line' }}
    >
      <Box gridArea="intro" alignSelf="end" pt={{ md: 10 }}>
        <Prompt path="angel" />
        <Heading
          as="h1"
          fontSize={{ base: '4xl', md: '5xl', lg: '6xl' }}
          fontWeight="bold"
          lineHeight={1.05}
          letterSpacing="-0.03em"
        >
          {segments.map((segment, i) => (
            <Box
              as="span"
              display="block"
              key={segment}
              color={i === segments.length - 1 ? 'phosphor.300' : 'gray.50'}
            >
              {segment.trim()}
            </Box>
          ))}
        </Heading>
      </Box>

      <HStack gridArea="toggle" display={{ base: 'flex', md: 'none' }} gap={2}>
        {TOGGLE_OPTIONS.map(({ label, value }) => (
          <Box
            key={label}
            as="button"
            aria-pressed={showTerminal === value}
            px={3}
            py={2}
            borderRadius="md"
            fontSize="xs"
            fontFamily="mono"
            letterSpacing="0.05em"
            border="1px solid"
            borderColor={
              showTerminal === value
                ? 'rgba(96,224,128,0.55)'
                : 'rgba(96,224,128,0.22)'
            }
            bg={
              showTerminal === value ? 'rgba(96,224,128,0.12)' : 'transparent'
            }
            color={showTerminal === value ? 'phosphor.300' : 'gray.400'}
            onClick={() => {
              setShowTerminal(value)
              // Trigger Three.js load when user explicitly requests 3D
              if (!value) setLoadThreeD(true)
              else setModelReady(false)
            }}
          >
            {label}
          </Box>
        ))}
      </HStack>

      <Box
        gridArea="panel"
        display={{ base: showTerminal ? 'block' : 'none', md: 'block' }}
      >
        <MiniTerminal locale={locale} />
      </Box>

      <Box
        gridArea={{ base: 'panel', md: 'model' }}
        display={{ base: showTerminal ? 'none' : 'block', md: 'block' }}
        position="relative"
        // Fixed, so the model doesn't rescale when the terminal opens up
        h={{ base: '400px', md: `calc(${HERO_HEIGHT} - 32px)` }}
        alignSelf="end"
        // On mobile the air above the head overlaps the toggle, which has to
        // stay clickable
        mt={{ base: '-72px', md: 0 }}
        pointerEvents={{ base: 'none', md: 'auto' }}
      >
        <Box
          aria-hidden
          position="absolute"
          inset="0"
          bg="radial-gradient(ellipse 60% 55% at 50% 55%, rgba(96, 224, 128, 0.2), transparent 75%)"
        />
        {/* Stands in for the model until it loads, in the same pose and place */}
        <Image
          src="/images/angel-poster.webp"
          alt="Angel Batlles"
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
          style={{
            objectFit: 'contain',
            objectPosition: 'bottom',
            opacity: modelReady ? 0 : 1,
            transition: 'opacity 0.3s ease'
          }}
        />
        {loadThreeD && (!isMobile || !showTerminal) && (
          <Box
            position="absolute"
            inset="0"
            opacity={modelReady ? 1 : 0}
            transition="opacity 0.3s ease"
          >
            <VoxelMeHomepage onReady={() => setModelReady(true)} />
          </Box>
        )}
      </Box>

      <HStack gridArea="actions" alignSelf="start" gap={3} flexWrap="wrap">
        <Button asChild size="lg" {...primaryButton}>
          <NextLink href="/experience" className="group">
            {t('bottomPortfolio')} <ArrowIcon />
          </NextLink>
        </Button>
        <Button asChild size="lg" variant="outline" {...outlineButton}>
          <NextLink href="/blog">Blog</NextLink>
        </Button>
      </HStack>
    </Grid>
  )
}
