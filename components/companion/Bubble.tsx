import { Box, type BoxProps } from '@chakra-ui/react'
import type { Ref } from 'react'
import { pixelBubble } from '../../lib/brand'

/** Angel's speech bubble. Whoever moves him sets where its tail is. */
export const Bubble = (props: BoxProps & { ref?: Ref<HTMLDivElement> }) => (
  <Box
    position="absolute"
    top={0}
    left={0}
    w="max-content"
    maxW="220px"
    px={3}
    py={2}
    fontSize="xs"
    {...pixelBubble}
    _after={{
      content: '""',
      position: 'absolute',
      w: '8px',
      h: '8px',
      top: '100%',
      left: 'var(--tail, 50%)',
      ml: '-7px',
      bg: 'phosphor.400'
    }}
    {...props}
  />
)
