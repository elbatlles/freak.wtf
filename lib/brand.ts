/** Style props shared by the site's two button variants */
export const primaryButton = {
  bg: 'phosphor.400',
  color: '#0a0e0b',
  fontWeight: 'semibold',
  borderRadius: 'md',
  _hover: { bg: 'phosphor.300' },
  _active: { transform: 'translateY(1px)' }
} as const

export const outlineButton = {
  borderColor: 'phosphor.700',
  color: 'phosphor.200',
  borderRadius: 'md',
  _hover: { bg: 'rgba(96, 224, 128, 0.1)', borderColor: 'phosphor.400' },
  _active: { transform: 'translateY(1px)' }
} as const

/** Speech bubble: square and thick, like the pixel drawings it belongs to */
export const pixelBubble = {
  fontFamily: 'mono',
  lineHeight: 1.35,
  color: 'phosphor.200',
  bg: '#0a0e0e',
  border: '3px solid',
  borderColor: 'phosphor.400',
  animation: 'fade-in 0.2s ease-out'
} as const

export const accentGradient =
  'linear-gradient(100deg, #7deda4, #46c866)' as const

/** Inline CSS helper for gradient text */
export const gradientTextStyle = {
  WebkitBackgroundClip: 'text' as const,
  WebkitTextFillColor: 'transparent' as const,
  backgroundClip: 'text' as const
}
