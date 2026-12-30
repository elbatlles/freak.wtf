import { Flex, Heading, Link } from '@chakra-ui/react'
import NextLink from 'next/link'
import { LuArrowRight } from 'react-icons/lu'

interface SectionHeadingProps {
  children: React.ReactNode
  link?: { href: string; label: string }
}

export const SectionHeading = ({ children, link }: SectionHeadingProps) => (
  <Flex
    align="baseline"
    justify="space-between"
    wrap="wrap"
    columnGap={6}
    rowGap={1}
    mb={6}
  >
    <Heading
      as="h2"
      fontSize={{ base: 'xl', md: '2xl' }}
      fontWeight="semibold"
      letterSpacing="-0.02em"
      color="gray.50"
    >
      {children}
    </Heading>
    {link && (
      <Link asChild color="phosphor.300" fontSize="sm" className="group">
        <NextLink href={link.href}>
          {link.label}
          <ArrowIcon />
        </NextLink>
      </Link>
    )}
  </Flex>
)

/** Arrow that nudges forward when its `.group` parent is hovered */
export const ArrowIcon = () => (
  <LuArrowRight
    aria-hidden
    className="nudge"
    style={{ display: 'inline-block', flexShrink: 0 }}
  />
)
