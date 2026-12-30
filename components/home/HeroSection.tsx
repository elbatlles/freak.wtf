import { Box, Button, Grid, Heading, HStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { useCallback, useRef, useState } from 'react'
import { outlineButton, primaryButton } from '../../lib/brand'
import type { AvatarEvent, Nudge } from '../../lib/pixel-avatar/scene'
import type { PixelSceneHandle } from '../../lib/pixel-avatar/usePixelScene'
import { ArrowIcon } from '../SectionHeading'
import { ChatCrew, CREW_HEIGHT } from './ChatCrew'
import { HeroChat } from './HeroChat'
import { PixelAvatar } from './PixelAvatar'
import { useNudges } from './useNudges'

// The viewport minus the navbar and the peek of the next section
const HERO_HEIGHT = 'min(100svh - 176px, 760px)'

interface HeroSectionProps {
  locale: string | undefined
}

export const HeroSection = ({ locale }: HeroSectionProps) => {
  const t = useTranslations('home')
  // "Software engineer / AI & CrossFit / Always in beta": one line each
  const segments = (t('subName') as string).split('/')
  const avatarRef = useRef<PixelSceneHandle>(null)
  const crewRef = useRef<PixelSceneHandle>(null)
  const tellEveryone = useCallback((event: AvatarEvent) => {
    avatarRef.current?.react(event)
    crewRef.current?.react(event)
  }, [])

  const tNudge = useTranslations('chat.nudges')
  const sectionRef = useRef<HTMLDivElement>(null)
  // From the moment Pam brings a question until someone uses the chat
  const [isInviting, setIsInviting] = useState(false)
  const handleNudge = useCallback(
    (nudge: Nudge) => {
      if (nudge === 'fetch') setIsInviting(true)
      tellEveryone({ type: 'nudge', nudge })
    },
    [tellEveryone]
  )
  const { saying, stop: stopNudges } = useNudges(sectionRef, handleNudge)
  const handleChatEvent = useCallback(
    (event: AvatarEvent) => {
      stopNudges()
      setIsInviting(false)
      tellEveryone(event)
    },
    [stopNudges, tellEveryone]
  )

  return (
    <Box
      as="section"
      ref={sectionRef}
      // Leaves the top of the next section in view, so there is a reason to
      // scroll
      minH={{ md: `calc(${HERO_HEIGHT})` }}
      borderBottom={{ md: '1px solid' }}
      borderColor={{ md: 'line' }}
    >
      {/* The office sets the height and the chat takes what is left of it, so
          both columns always end on the same line */}
      <Grid
        templateAreas={{
          base: '"intro" "avatar" "panel" "actions"',
          md: '"intro intro" "panel avatar" "actions actions"',
          lg: '"intro avatar" "panel avatar" "actions avatar"'
        }}
        templateColumns={{ base: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) auto' }}
        templateRows={{ md: 'auto 1fr auto' }}
        columnGap={{ md: 8, lg: 12 }}
        rowGap={{ base: 4, md: 6 }}
        py={{ md: 6 }}
      >
        {/* The crew stands on the chat: next to the title when there is room */}
        <Box gridArea="intro" pb={{ md: 10, lg: 0 }}>
          <Heading
            as="h1"
            fontSize={{ base: '2xl', md: '3xl', lg: '4xl' }}
            fontWeight="bold"
            lineHeight={1.12}
            letterSpacing="-0.02em"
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

        <Box gridArea="avatar" alignSelf="start">
          <PixelAvatar ref={avatarRef} says={saying && tNudge(saying)} />
        </Box>

        <Box
          gridArea="panel"
          position="relative"
          mt={{ base: `${CREW_HEIGHT - 16}px`, md: 0 }}
          minH={{ md: '280px' }}
        >
          <ChatCrew ref={crewRef} />
          {/* Out of the flow: a long conversation scrolls instead of growing */}
          <Box position={{ md: 'absolute' }} inset={{ md: 0 }}>
            <HeroChat
              locale={locale}
              isInviting={isInviting}
              onEvent={handleChatEvent}
            />
          </Box>
        </Box>

        <HStack gridArea="actions" gap={3} flexWrap="wrap">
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
    </Box>
  )
}
