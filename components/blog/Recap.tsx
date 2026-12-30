import { Box, Button, chakra, Flex, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'
import { LuArrowLeft, LuArrowRight } from 'react-icons/lu'
import type { RecapPanel, RecapScene } from '../../lib/blog/recap'
import { outlineButton, pixelBubble, primaryButton } from '../../lib/brand'
import { callAngel } from '../../lib/companion/call'
import { COMPANION_SRC } from '../../lib/pixel-avatar/companion-atlas'
import {
  ANGEL_X,
  RECAP_H,
  RECAP_W,
  RecapPanelScene
} from '../../lib/pixel-avatar/recap-scenes'
import { usePixelScene } from '../../lib/pixel-avatar/usePixelScene'

const Picture = ({ scene }: { scene: RecapScene }) => {
  const create = useCallback(
    (sheet: HTMLCanvasElement, _pixels: ImageData, still: boolean) =>
      new RecapPanelScene(sheet, scene, still),
    [scene]
  )
  const { canvasRef } = usePixelScene(COMPANION_SRC, create)
  return (
    <canvas
      ref={canvasRef}
      width={RECAP_W}
      height={RECAP_H}
      aria-hidden
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        imageRendering: 'pixelated'
      }}
    />
  )
}

// Height of all that goes with the picture on arrival: the navigation, the
// head of the post (pages/blog/[slug].tsx), the bubble and the buttons
const AROUND_PX = 470
/** On short windows the picture shrinks, so that its text can be seen too */
const FITTING_WIDTH = `max(540px, calc((100svh - ${AROUND_PX}px) * ${RECAP_W / RECAP_H}))`

interface RecapProps {
  panels: RecapPanel[]
  /** Takes the reader to where the post starts */
  onRead: () => void
}

/** Angel acts out the post in a few panels, for those who won't read it all */
export const Recap = ({ panels, onRead }: RecapProps) => {
  const t = useTranslations('blog.recap')
  const [current, setCurrent] = useState(0)
  const isLast = current === panels.length - 1
  const next = () => setCurrent(isLast ? 0 : current + 1)

  return (
    <Box
      as="section"
      aria-label={t('title')}
      data-angel
      maxW={{ md: FITTING_WIDTH }}
      mb={{ base: 12, md: 14 }}
    >
      <Flex justify="space-between" align="baseline" gap={4} mb={3}>
        <Text fontFamily="mono" fontSize="sm" color="phosphor.300">
          {t('title')}
        </Text>
        {/* Whoever came to read should not have to go through the panels */}
        {!isLast && (
          <chakra.button
            type="button"
            flexShrink={0}
            fontSize="sm"
            color="gray.300"
            cursor="pointer"
            _hover={{ color: 'phosphor.300' }}
            onClick={onRead}
          >
            {t('skip')} <chakra.span aria-hidden>↓</chakra.span>
          </chakra.button>
        )}
      </Flex>

      {/* The buttons below do the same for the keyboard */}
      <Box
        aspectRatio={`${RECAP_W} / ${RECAP_H}`}
        border="3px solid"
        borderColor="phosphor.700"
        bg="#0c1a14"
        cursor="pointer"
        onClick={next}
      >
        <Picture scene={panels[current].scene} />
      </Box>

      <Box
        as="ol"
        listStyleType="none"
        position="relative"
        mt="14px"
        px={{ base: 4, md: 5 }}
        py={3}
        display="grid"
        fontSize={{ base: 'sm', md: 'md' }}
        {...pixelBubble}
        lineHeight={1.5}
        color="gray.50"
        _before={{
          content: '""',
          position: 'absolute',
          w: '11px',
          h: '11px',
          bg: 'phosphor.400',
          bottom: '100%',
          left: `${(ANGEL_X / RECAP_W) * 100}%`,
          ml: '-5px'
        }}
      >
        {panels.map(({ scene, text }, i) => (
          // All in the same place: the bubble is always as tall as the longest,
          // and the rest are still there for screen readers and search engines
          <Box
            as="li"
            key={scene}
            gridArea="1 / 1"
            opacity={i === current ? 1 : 0}
          >
            {text}
          </Box>
        ))}
      </Box>

      <Flex mt={4} gap={3} align="center" justify="space-between" wrap="wrap">
        <Flex gap={2}>
          {panels.map(({ scene }, i) => (
            <chakra.button
              key={scene}
              type="button"
              aria-label={t('goTo', { number: i + 1 })}
              aria-current={i === current ? 'step' : undefined}
              py={2}
              cursor="pointer"
              onClick={() => setCurrent(i)}
            >
              <Box
                w={{ base: '26px', md: '36px' }}
                h="6px"
                bg={i <= current ? 'phosphor.400' : 'phosphor.900'}
              />
            </chakra.button>
          ))}
        </Flex>
        <Flex gap={3}>
          {isLast ? (
            <>
              <Button
                size="sm"
                variant="outline"
                {...outlineButton}
                onClick={() => {
                  onRead()
                  callAngel()
                }}
              >
                {t('ask')}
              </Button>
              <Button size="sm" {...primaryButton} onClick={onRead}>
                {t('read')}
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="outline"
                {...outlineButton}
                aria-label={t('previous')}
                disabled={current === 0}
                onClick={() => setCurrent(current - 1)}
              >
                <LuArrowLeft aria-hidden />
              </Button>
              <Button size="sm" {...primaryButton} onClick={next}>
                {t('next')} <LuArrowRight aria-hidden />
              </Button>
            </>
          )}
        </Flex>
      </Flex>
    </Box>
  )
}
