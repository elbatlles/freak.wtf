import { Box, Container, chakra } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { pixelBubble } from '../../lib/brand'
import {
  setCompanionOut,
  useIsCompanionOut
} from '../../lib/companion/preference'
import { Face } from '../home/HeroChat/ChatBubble'

/**
 * Brings Angel and Pam back once they are at home. It goes right before the
 * footer, on the edge of the page's column: it stays at the bottom of the
 * screen without ever covering the footer.
 */
export const CallButton = () => {
  const t = useTranslations('companion')
  const isOut = useIsCompanionOut()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const wasOutRef = useRef(isOut)

  // It takes the place of the button that sent them home
  useEffect(() => {
    if (wasOutRef.current && !isOut) {
      buttonRef.current?.focus({ preventScroll: true })
    }
    wasOutRef.current = isOut
  }, [isOut])

  if (isOut) return null
  return (
    <Box position="sticky" bottom={3} h={0} zIndex={10} pointerEvents="none">
      <Container maxW="6xl" position="relative">
        <chakra.button
          ref={buttonRef}
          type="button"
          position="absolute"
          bottom={0}
          right={{ base: 4, md: 6, lg: 8 }}
          display="flex"
          alignItems="center"
          gap={2}
          pl={1}
          pr={3}
          py={1}
          fontSize="xs"
          cursor="pointer"
          pointerEvents="auto"
          {...pixelBubble}
          _hover={{ borderColor: 'phosphor.200' }}
          onClick={() => setCompanionOut(true)}
        >
          <Face size={28} />
          {t('call')}
        </chakra.button>
      </Container>
    </Box>
  )
}
