import { Box, chakra } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { pixelBubble } from '../../lib/brand'
import {
  setCompanionOut,
  useIsCompanionOut
} from '../../lib/companion/preference'
import { Face } from '../home/HeroChat/ChatBubble'

/**
 * Brings Angel and Pam back once they are at home. It goes right before the
 * footer: it stays in the corner of the screen without ever covering it.
 */
export const CallButton = () => {
  const t = useTranslations('companion')
  const isOut = useIsCompanionOut()
  if (isOut) return null
  return (
    <Box position="sticky" bottom={3} h={0} zIndex={10} pointerEvents="none">
      <chakra.button
        type="button"
        position="absolute"
        bottom={0}
        right={3}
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
    </Box>
  )
}
