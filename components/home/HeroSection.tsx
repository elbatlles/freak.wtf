import {
  Box,
  Button,
  Grid,
  GridItem,
  Heading,
  HStack,
  useBreakpointValue,
  VStack
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import dynamic from 'next/dynamic'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { outlineButton, primaryButton } from '../../lib/brand'
import { Prompt } from '../PageHeader'
import { ArrowIcon } from '../SectionHeading'

const MotionBox = motion.create(Box)

const VoxelMeHomepage = dynamic(() => import('./VoxelMeHomepage'), {
  ssr: false,
  loading: () => <Box />
})
const MiniTerminal = dynamic(() => import('./MiniTerminal'), {
  ssr: false,
  // Same height as the terminal, so nothing jumps when it arrives
  loading: () => <Box h={{ base: '360px', md: '300px' }} />
})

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
  // Default to terminal on mobile so Three.js doesn't block initial load.
  // On desktop, Three.js is deferred via requestIdleCallback.
  const [showTerminal, setShowTerminal] = useState(true)
  const [loadThreeD, setLoadThreeD] = useState(false)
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
    <Box>
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
        gap={{ base: 6, md: 6 }}
        alignItems="center"
      >
        <GridItem colSpan={{ base: 1, md: 2 }} minW={0} overflow="hidden">
          <VStack align="stretch" gap={6} w="full" minW={0}>
            <Box>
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
                    color={
                      i === segments.length - 1 ? 'phosphor.300' : 'gray.50'
                    }
                  >
                    {segment.trim()}
                  </Box>
                ))}
              </Heading>
            </Box>

            {/* Mobile toggle */}
            <HStack display={{ base: 'flex', md: 'none' }} gap={2} mt={-1}>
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
                    showTerminal === value
                      ? 'rgba(96,224,128,0.12)'
                      : 'transparent'
                  }
                  color={showTerminal === value ? 'phosphor.300' : 'gray.400'}
                  onClick={() => {
                    setShowTerminal(value)
                    // Trigger Three.js load when user explicitly requests 3D
                    if (!value) setLoadThreeD(true)
                  }}
                >
                  {label}
                </Box>
              ))}
            </HStack>

            {/* Mobile VoxelMe — only render when user explicitly requests 3D */}
            {!showTerminal && loadThreeD && (
              <Box
                display={{ base: 'block', md: 'none' }}
                h="300px"
                w="full"
                position="relative"
              >
                <VoxelMeHomepage />
              </Box>
            )}

            {/* Mobile: auto-animated interview (no AI, instant load) */}
            {showTerminal && (
              <MotionBox
                display={{ base: 'block', md: 'none' }}
                w="full"
                mt={{ base: -3, md: 0 }}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
              >
                <MiniTerminal h="360px" locale={locale} />
              </MotionBox>
            )}

            {/* Desktop: full AI terminal */}
            {!isMobile && (
              <MotionBox
                w="full"
                mt={{ base: -3, md: 0 }}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
              >
                <MiniTerminal
                  h={{ base: '360px', md: '300px' }}
                  locale={locale}
                />
              </MotionBox>
            )}

            <HStack gap={3} flexWrap="wrap">
              <Button asChild size="lg" {...primaryButton}>
                <NextLink href="/experience" className="group">
                  {t('bottomPortfolio')} <ArrowIcon />
                </NextLink>
              </Button>
              <Button asChild size="lg" variant="outline" {...outlineButton}>
                <NextLink href="/blog">Blog</NextLink>
              </Button>
            </HStack>
          </VStack>
        </GridItem>

        {/* Desktop 3D model */}
        <GridItem
          colSpan={1}
          display={{ base: 'none', md: 'flex' }}
          justifyContent="center"
          alignItems="center"
          minH="400px"
        >
          <MotionBox
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            w="full"
            h="400px"
            position="relative"
            display="flex"
            justifyContent="center"
            alignItems="center"
            style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}
          >
            <Box
              position="absolute"
              inset="0"
              borderRadius="2xl"
              bg="radial-gradient(circle at 50% 50%, rgba(96, 224, 128, 0.1), transparent 70%)"
              filter="blur(40px)"
              pointerEvents="none"
            />
            {/* Three.js deferred until browser idle — prevents blocking LCP */}
            {loadThreeD && <VoxelMeHomepage />}
          </MotionBox>
        </GridItem>
      </Grid>
    </Box>
  )
}
