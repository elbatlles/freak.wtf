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
import { useCallback, useEffect, useRef } from 'react'
import { LuExternalLink } from 'react-icons/lu'
import type { LabScreen } from '../../lib/lab-projects'
import { LAB_SRC } from '../../lib/pixel-avatar/lab-atlas'
import {
  type LabLanguage,
  ROAD_GAP,
  ROAD_H,
  RoadScene,
  SCREEN_H,
  SCREEN_W,
  ScreenScene
} from '../../lib/pixel-avatar/lab-scenes'
import {
  type PixelSceneHandle,
  usePixelScene
} from '../../lib/pixel-avatar/usePixelScene'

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

const createRoad = (
  sheet: HTMLCanvasElement,
  _pixels: ImageData,
  still: boolean
) => new RoadScene(sheet, still)

/** The ground below the screens, with Angel and Pam going from one to another */
const Road = ({ ref }: { ref: React.Ref<PixelSceneHandle> }) => {
  const boxRef = useRef<HTMLDivElement>(null)
  const { canvasRef } = usePixelScene(LAB_SRC, createRoad, ref)

  // As many whole pixels as fit in the page
  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!box || !canvas) return
    const observer = new ResizeObserver(() => {
      const scale = box.clientHeight / ROAD_H
      if (!scale) return
      canvas.width = Math.floor(box.clientWidth / scale)
      canvas.style.width = `${canvas.width * scale}px`
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [canvasRef])

  return (
    <Box
      ref={boxRef}
      display={{ base: 'none', md: 'block' }}
      position="absolute"
      insetX={0}
      top={scaled(SCREEN_H)}
      h={scaled(ROAD_H)}
      pointerEvents="none"
      data-angel
    >
      <canvas ref={canvasRef} height={ROAD_H} aria-hidden style={canvasStyle} />
    </Box>
  )
}

interface ScreenProps {
  screen: LabScreen
  onVisit: () => void
}

const Screen = ({ screen: { clue, project }, onVisit }: ScreenProps) => {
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
    <Flex
      as="li"
      direction="column"
      align="center"
      onPointerEnter={onVisit}
      onPointerDown={onVisit}
    >
      <Box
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
      </Box>
      {/* The road goes through here */}
      <Box aria-hidden h={{ ...scaled(ROAD_H), base: 0 }} />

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
export const LabScreens = ({ screens }: { screens: LabScreen[] }) => {
  const roadRef = useRef<PixelSceneHandle>(null)

  return (
    <Box position="relative">
      <Grid
        as="ul"
        listStyleType="none"
        templateColumns={{
          base: 'minmax(0, 1fr)',
          md: 'repeat(3, minmax(0, 1fr))'
        }}
        columnGap={scaled(ROAD_GAP)}
        rowGap={12}
      >
        {screens.map((screen, i) => (
          <Screen
            key={screen.clue}
            screen={screen}
            onVisit={() => roadRef.current?.react({ type: 'visit', screen: i })}
          />
        ))}
      </Grid>
      <Road ref={roadRef} />
    </Box>
  )
}
