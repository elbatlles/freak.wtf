import { Box, Flex, HStack } from '@chakra-ui/react'
import Image from 'next/image'
import type { ReactNode } from 'react'
import face from '../../../lib/pixel-avatar/images/angel-face.webp'

export const Face = ({ size }: { size: number }) => (
  <Box
    flexShrink={0}
    borderRadius="md"
    overflow="hidden"
    bg="rgba(96, 224, 128, 0.16)"
    css={{ '& img': { imageRendering: 'pixelated' } }}
  >
    <Image src={face} alt="" width={size} height={size} unoptimized />
  </Box>
)

export const TypingDots = ({ label }: { label: string }) => (
  <HStack role="img" aria-label={label} gap={1} h="1.5em">
    {[0, 1, 2].map(i => (
      <Box
        key={i}
        w="6px"
        h="6px"
        bg="phosphor.300"
        animation="pulse 1s ease-in-out infinite"
        animationDelay={`${i * 0.18}s`}
        _motionReduce={{ animation: 'none' }}
      />
    ))}
  </HStack>
)

interface ChatBubbleProps {
  from: 'user' | 'assistant'
  children: ReactNode
}

export const ChatBubble = ({ from, children }: ChatBubbleProps) => {
  const isUser = from === 'user'
  return (
    <Flex gap={2} align="flex-end" justify={isUser ? 'flex-end' : 'flex-start'}>
      {!isUser && <Face size={30} />}
      <Box
        maxW="85%"
        px={3}
        py={2}
        borderRadius="xl"
        // The corner next to whoever is speaking
        borderBottomLeftRadius={isUser ? 'xl' : 'xs'}
        borderBottomRightRadius={isUser ? 'xs' : 'xl'}
        bg={isUser ? 'phosphor.400' : 'rgba(255, 255, 255, 0.08)'}
        color={isUser ? '#0a0e0b' : 'gray.100'}
        lineHeight={1.5}
        whiteSpace="pre-wrap"
        overflowWrap="anywhere"
      >
        {children}
      </Box>
    </Flex>
  )
}
