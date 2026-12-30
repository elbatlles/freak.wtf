import { Box } from '@chakra-ui/react'
import Image from 'next/image'
import type { Ref } from 'react'
import { ATLAS_SRC } from '../../lib/pixel-avatar/atlas'
import stillPicture from '../../lib/pixel-avatar/images/angel-pixel.webp'
import {
  OfficeScene,
  SCENE_H,
  SCENE_W
} from '../../lib/pixel-avatar/office-scene'
import {
  type PixelSceneHandle,
  usePixelScene
} from '../../lib/pixel-avatar/usePixelScene'

// On phones only this slice of the drawing is shown: from above his head down
// to Pam's face
const MOBILE_TOP = 35
const MOBILE_ROWS = 69

const createScene = (
  sheet: HTMLCanvasElement,
  pixels: ImageData,
  still: boolean
) => new OfficeScene(sheet, pixels, still)

/** Beside his head on phones, where there is nothing above it; else on top */
const Speech = ({ children }: { children: string }) => (
  <Box
    aria-hidden
    position="absolute"
    left={{ base: 2, md: '57%' }}
    top={{ base: 2, md: 'auto' }}
    bottom={{ md: '71%' }}
    transform={{ md: 'translateX(-50%)' }}
    w="max-content"
    maxW={{ base: '34%', md: '78%' }}
    px={{ base: 2, md: 3 }}
    py={{ base: 1.5, md: 2 }}
    fontFamily="mono"
    fontSize={{ base: 'xs', lg: 'sm' }}
    lineHeight={1.35}
    textAlign={{ md: 'center' }}
    color="phosphor.200"
    bg="#0a0e0e"
    // Square and thick, like the rest of the drawing
    border="3px solid"
    borderColor="phosphor.400"
    pointerEvents="none"
    animation="fade-in 0.2s ease-out"
    _after={{
      content: '""',
      position: 'absolute',
      w: '10px',
      h: '10px',
      bg: 'phosphor.400',
      left: { base: '100%', md: '50%' },
      top: { base: '50%', md: '100%' },
      ml: { md: '-5px' }
    }}
  >
    {children}
  </Box>
)

interface PixelAvatarProps {
  ref?: Ref<PixelSceneHandle>
  /** Words to put in his mouth */
  says?: string | null
}

/** Angel and Pam in the office, acting out what happens in the chat. */
export const PixelAvatar = ({ ref, says }: PixelAvatarProps) => {
  const { canvasRef, ready, onPointerDown } = usePixelScene(
    ATLAS_SRC,
    createScene,
    ref
  )

  return (
    <Box
      position="relative"
      overflow="hidden"
      // Whole multiples of the drawing, so every pixel has the same size
      w={{ base: 'full', md: '270px', lg: '360px' }}
      aspectRatio={{
        base: `${SCENE_W} / ${MOBILE_ROWS}`,
        md: `${SCENE_W} / ${SCENE_H}`
      }}
      css={{
        '@media (min-width: 1280px) and (min-height: 860px)': {
          width: '450px'
        }
      }}
      bg="#141c17"
      borderRadius="xl"
      // The edge is a shadow: a border would take room from the drawing
      boxShadow="0 0 0 1px rgba(96, 224, 128, 0.28), 0 16px 48px rgba(0, 0, 0, 0.5), 0 0 48px rgba(96, 224, 128, 0.08)"
      onPointerDown={onPointerDown}
    >
      <Box
        position="absolute"
        insetX={0}
        top={{ base: `-${(MOBILE_TOP / MOBILE_ROWS) * 100}%`, md: 0 }}
        aspectRatio={`${SCENE_W} / ${SCENE_H}`}
        css={{ '& > *': { imageRendering: 'pixelated' } }}
      >
        {/* Stands in until the office is drawn, in the same pose and place */}
        <Image
          src={stillPicture}
          alt="Angel Batlles"
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
        />
        <Box
          asChild
          position="absolute"
          inset={0}
          w="full"
          h="full"
          opacity={ready ? 1 : 0}
          transition="opacity 0.3s ease"
        >
          <canvas
            ref={canvasRef}
            width={SCENE_W}
            height={SCENE_H}
            aria-hidden
          />
        </Box>
      </Box>
      {says && <Speech>{says}</Speech>}
    </Box>
  )
}
