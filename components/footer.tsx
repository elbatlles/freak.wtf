import { Box, Container, chakra, Flex, Link, Text } from '@chakra-ui/react'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { setCompanionOut, useIsCompanionOut } from '../lib/companion/preference'
import { EMAIL, GITHUB_URL, LINKEDIN_URL } from '../lib/contact'

const Footer = () => {
  const t = useTranslations('footer')
  const nav = useTranslations('navbar')
  const isCompanionOut = useIsCompanionOut()
  return (
    <Box
      as="footer"
      id="footer"
      position="relative"
      zIndex={1}
      mt={{ base: 16, md: 24 }}
      borderTop="1px solid"
      borderColor="line"
    >
      <Container maxW="6xl" py={{ base: 10, md: 12 }}>
        <Flex
          direction={{ base: 'column', md: 'row' }}
          justify="space-between"
          gap={8}
        >
          <Box>
            <Text color="text-muted">{t('lead')}</Text>
            <Link
              href={`mailto:${EMAIL}`}
              mt={1}
              fontFamily="heading"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="semibold"
              letterSpacing="-0.02em"
              color="phosphor.300"
            >
              {EMAIL}
            </Link>
          </Box>
          <Flex
            as="ul"
            listStyleType="none"
            wrap="wrap"
            columnGap={6}
            rowGap={3}
            alignSelf={{ md: 'flex-end' }}
            fontSize="sm"
          >
            {[
              { href: '/experience', label: nav('experience') },
              { href: '/lab', label: nav('experiments') },
              { href: '/blog', label: nav('writing') },
              { href: '/timeline', label: nav('timeline') },
              { href: LINKEDIN_URL, label: 'LinkedIn' },
              { href: GITHUB_URL, label: 'GitHub' }
            ].map(({ href, label }) => (
              <li key={href}>
                <Link
                  asChild
                  color="gray.300"
                  _hover={{ color: 'phosphor.300' }}
                >
                  <NextLink href={href}>{label}</NextLink>
                </Link>
              </li>
            ))}
          </Flex>
        </Flex>
        <Flex
          mt={10}
          wrap="wrap"
          justify="space-between"
          columnGap={6}
          rowGap={3}
          fontSize="xs"
          color="gray.400"
        >
          <Text>
            &copy; {new Date().getFullYear()} Angel Batlles. {t('rights')}
          </Text>
          {isCompanionOut && (
            <chakra.button
              type="button"
              cursor="pointer"
              _hover={{ color: 'phosphor.300' }}
              onClick={() => setCompanionOut(false)}
            >
              {t('sendHome')}
            </chakra.button>
          )}
        </Flex>
      </Container>
    </Box>
  )
}

export default Footer
