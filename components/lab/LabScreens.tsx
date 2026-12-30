import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  Text,
  VisuallyHidden
} from '@chakra-ui/react'
import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import { useCallback } from 'react'
import { LuExternalLink } from 'react-icons/lu'
import type { LabScreen } from '../../lib/lab-projects'
import { LAB_SRC } from '../../lib/pixel-avatar/lab-atlas'
import {
  FLOOR_GAP,
  FLOOR_H,
  FLOOR_LINE,
  FRAME,
  type LabLanguage,
  SCREEN_H,
  SCREEN_W,
  ScreenScene
} from '../../lib/pixel-avatar/lab-scenes'
import { usePixelScene } from '../../lib/pixel-avatar/usePixelScene'

// CSS pixels for each pixel of the drawings. Phones stack the screens, so
// there they can be larger
const SCALE = { base: 5, md: 3, lg: 4 }
const scaled = (size: number) => ({
  base: `${size * SCALE.base}px`,
  md: `${size * SCALE.md}px`,
  lg: `${size * SCALE.lg}px`
})

const canvasStyle = {
  width: '100%',
  height: '100%',
  imageRendering: 'pixelated'
} as const

/** The line below the screens: Angel and Pam walk on it */
const Floor = () => (
  <Box
    aria-hidden
    data-ledge="start"
    display={{ base: 'none', md: 'block' }}
    position="absolute"
    insetX={0}
    top={scaled(SCREEN_H + FLOOR_LINE)}
    h={scaled(FLOOR_H - FLOOR_LINE)}
    borderTopWidth={scaled(1)}
    borderColor="#54e082"
    bgImage="repeating-linear-gradient(90deg, #10201a 0 4px, transparent 4px 48px)"
    pointerEvents="none"
  />
)

interface ScreenProps {
  screen: LabScreen
}

const Screen = ({ screen: { clue, project } }: ScreenProps) => {
  const t = useTranslations('experiments')
  const ui = useTranslations('ui')
  const language: LabLanguage = useRouter().locale === 'en' ? 'en' : 'es'
  const isOpen = project !== null
  const create = useCallback(
    (sheet: HTMLCanvasElement, _pixels: ImageData, still: boolean) =>
      new ScreenScene(sheet, clue, isOpen, language, still),
    [clue, isOpen, language]
  )
  const { canvasRef, onPointerDown } = usePixelScene(LAB_SRC, create)

  return (
    <Flex as="li" direction="column" align="center" data-spot={clue}>
      <Box
        position="relative"
        w={scaled(SCREEN_W)}
        maxW="full"
        aspectRatio={`${SCREEN_W} / ${SCREEN_H}`}
      >
        <canvas
          ref={canvasRef}
          width={SCREEN_W}
          height={SCREEN_H}
          aria-hidden
          onPointerDown={onPointerDown}
          style={canvasStyle}
        />
        <Box
          data-perch
          position="absolute"
          insetX={0}
          top={`${(FRAME.y / SCREEN_H) * 100}%`}
        />
      </Box>
      {/* The post that holds it, down to the floor */}
      <Box aria-hidden h={{ ...scaled(FLOOR_H), base: 0 }}>
        <Box
          w={scaled(6)}
          h={{ ...scaled(FLOOR_LINE), base: 0 }}
          bg="#12221c"
        />
      </Box>

      <Box mt={4} w="full" textAlign={project ? undefined : 'center'}>
        <Heading
          as="h3"
          fontSize={project ? { base: 'xl', md: '2xl' } : 'md'}
          fontWeight={project ? 'semibold' : 'medium'}
          letterSpacing={project ? '-0.02em' : undefined}
          color={project ? 'gray.50' : 'gray.300'}
        >
          {project ? (
            project.name
          ) : (
            <>
              <VisuallyHidden>{t('soon')}: </VisuallyHidden>
              {t(`clues.${clue}`)}
            </>
          )}
        </Heading>
        {project && (
          <>
            <Text mt={1} fontSize="xs" fontFamily="mono" color="gray.400">
              {project.since} – {ui('today')} · {project.field}
            </Text>
            <Text mt={3} fontSize="sm" lineHeight="tall" color="text-muted">
              {project.description}
            </Text>
            {project.href && (
              <Link
                href={project.href}
                target="_blank"
                rel="noopener noreferrer"
                mt={3}
                fontSize="sm"
                color="phosphor.300"
              >
                {ui('website')} <LuExternalLink aria-hidden size={13} />
              </Link>
            )}
          </>
        )}
      </Box>
    </Flex>
  )
}

/** The projects of the video: each one behind a padlock until it is published. */
export const LabScreens = ({ screens }: { screens: LabScreen[] }) => (
  <Box position="relative">
    <Grid
      as="ul"
      listStyleType="none"
      templateColumns={{
        base: 'minmax(0, 1fr)',
        md: 'repeat(3, minmax(0, 1fr))'
      }}
      columnGap={scaled(FLOOR_GAP)}
      rowGap={12}
    >
      {screens.map(screen => (
        <Screen key={screen.clue} screen={screen} />
      ))}
    </Grid>
    <Floor />
  </Box>
)
