import { Box } from '@chakra-ui/react'
import type { Ref } from 'react'
import {
  CREW_H,
  CREW_SRC,
  CREW_W,
  CrewScene
} from '../../lib/pixel-avatar/crew-scene'
import {
  type PixelSceneHandle,
  usePixelScene
} from '../../lib/pixel-avatar/usePixelScene'

const SCALE = 2
/** Room the crew needs above the chat, in CSS pixels */
export const CREW_HEIGHT = CREW_H * SCALE

const createScene = (
  sheet: HTMLCanvasElement,
  _pixels: ImageData,
  still: boolean
) => new CrewScene(sheet, still)

/** Claude, Codex and Gemini, standing on the upper edge of what follows. */
export const ChatCrew = ({ ref }: { ref?: Ref<PixelSceneHandle> }) => {
  const { canvasRef, onPointerDown } = usePixelScene(CREW_SRC, createScene, ref)

  return (
    <Box
      position="absolute"
      bottom="100%"
      right={{ base: 2, md: 4 }}
      w={`${CREW_W * SCALE}px`}
      h={`${CREW_HEIGHT}px`}
    >
      {/* A plain canvas: Chakra would take width and height as styles */}
      <canvas
        ref={canvasRef}
        width={CREW_W}
        height={CREW_H}
        aria-hidden
        onPointerDown={onPointerDown}
        style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
      />
    </Box>
  )
}
