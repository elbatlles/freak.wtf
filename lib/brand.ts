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

export const accentGradient =
  'linear-gradient(100deg, #7deda4, #46c866)' as const

/** Inline CSS helper for gradient text */
export const gradientTextStyle = {
  WebkitBackgroundClip: 'text' as const,
  WebkitTextFillColor: 'transparent' as const,
  backgroundClip: 'text' as const
}
