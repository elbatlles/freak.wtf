import { Box, Heading, Text } from '@chakra-ui/react'

interface PageHeaderProps {
  title: string
  lead?: string
}

/** Terminal path with a blinking cursor, e.g. ~/500 */
export const Prompt = ({ path }: { path: string }) => (
  <Text fontFamily="mono" fontSize="sm" color="gray.400" mb={3}>
    ~/
    <Box as="span" color="phosphor.300">
      {path}
    </Box>
    <Box
      as="span"
      aria-hidden
      ml={1.5}
      color="phosphor.400"
      animation="blink 1.1s step-end infinite"
    >
      ▮
    </Box>
  </Text>
)

export const PageHeader = ({ title, lead }: PageHeaderProps) => (
  <Box as="header" mb={{ base: 10, md: 16 }}>
    <Heading
      as="h1"
      fontSize={{ base: '4xl', md: '6xl' }}
      fontWeight="bold"
      lineHeight={1.05}
      letterSpacing="-0.03em"
      color="gray.50"
    >
      {title}
    </Heading>
    {lead && (
      <Text
        mt={4}
        fontSize={{ base: 'md', md: 'lg' }}
        lineHeight="tall"
        color="text-muted"
        maxW="60ch"
      >
        {lead}
      </Text>
    )}
  </Box>
)
