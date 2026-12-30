import {
  Box,
  Button,
  Container,
  DrawerBackdrop,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerContent,
  DrawerPositioner,
  DrawerRoot,
  Flex,
  IconButton,
  Link,
  Portal
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { IoLogoGithub } from 'react-icons/io5'
import { LuMenu, LuX } from 'react-icons/lu'
import { GITHUB_URL } from '../lib/contact'
import { getProject, PROJECTS } from '../lib/projects'
import Logo from './logo'

/** Top-level section a path belongs to, so subpages keep their link lit */
const sectionOf = (path: string) => {
  const [, segment, id] = path.split(/[?#]/)[0].split('/')
  if (segment !== 'projects') return `/${segment}`
  if (!PROJECTS.some(p => p.id === id)) return ''
  return getProject(id).group === 'work' ? '/experience' : '/lab'
}

const LanguageSwitch = ({ onChange }: { onChange?: () => void }) => {
  const router = useRouter()
  const t = useTranslations('ui')
  return (
    <Flex as="fieldset" aria-label={t('language')} gap={1}>
      {(['es', 'en'] as const).map(lang => {
        const active = router.locale === lang
        return (
          <Button
            key={lang}
            size="xs"
            variant="ghost"
            aria-pressed={active}
            onClick={() => {
              router.push(router.pathname, router.asPath, { locale: lang })
              onChange?.()
            }}
            fontFamily="mono"
            textTransform="uppercase"
            color={active ? 'phosphor.300' : 'gray.400'}
            _hover={{ bg: 'transparent', color: 'phosphor.200' }}
          >
            {lang}
          </Button>
        )
      })}
    </Flex>
  )
}

const Navbar = ({ path }: { path: string }) => {
  const t = useTranslations('navbar')
  const ui = useTranslations('ui')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const section = sectionOf(path)

  const links = [
    { href: '/experience', label: t('experience') },
    { href: '/lab', label: t('experiments') },
    { href: '/blog', label: t('writing') },
    { href: '/timeline', label: t('timeline') }
  ]

  return (
    <Box
      as="header"
      position="fixed"
      top={0}
      w="100%"
      bg="rgba(10, 14, 11, 0.82)"
      backdropFilter="blur(16px)"
      borderBottom="1px solid"
      borderColor="line"
      zIndex={1000}
    >
      <Container
        maxW="6xl"
        h={16}
        display="flex"
        alignItems="center"
        justifyContent="space-between"
      >
        <Logo />

        <Flex
          as="nav"
          aria-label={ui('mainNav')}
          display={{ base: 'none', md: 'flex' }}
          alignItems="center"
          gap={1}
        >
          {links.map(({ href, label }) => {
            const active = section === href
            return (
              <Link
                key={href}
                asChild
                position="relative"
                px={3}
                py={2}
                fontSize="sm"
                fontWeight="medium"
                color={active ? 'phosphor.200' : 'gray.300'}
                _hover={{ color: 'phosphor.200', textDecoration: 'none' }}
              >
                <NextLink
                  href={href}
                  aria-current={active ? 'page' : undefined}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 36
                      }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 6,
                        background: 'rgba(96, 224, 128, 0.14)'
                      }}
                    />
                  )}
                  <span style={{ position: 'relative' }}>{label}</span>
                </NextLink>
              </Link>
            )
          })}
        </Flex>

        <Flex alignItems="center" gap={2}>
          <Box display={{ base: 'none', md: 'block' }}>
            <LanguageSwitch />
          </Box>
          <IconButton
            asChild
            variant="ghost"
            size="sm"
            color="gray.300"
            display={{ base: 'none', md: 'inline-flex' }}
            _hover={{ bg: 'transparent', color: 'phosphor.200' }}
          >
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t('source')} (GitHub)`}
            >
              <IoLogoGithub />
            </a>
          </IconButton>
          <IconButton
            display={{ base: 'inline-flex', md: 'none' }}
            variant="ghost"
            aria-label={ui('openMenu')}
            onClick={() => setDrawerOpen(true)}
            color="gray.200"
            _hover={{ bg: 'rgba(96, 224, 128, 0.1)' }}
          >
            <LuMenu size={22} />
          </IconButton>
        </Flex>
      </Container>

      <DrawerRoot
        open={drawerOpen}
        onOpenChange={e => setDrawerOpen(e.open)}
        placement="end"
        size="full"
      >
        <Portal>
          <DrawerBackdrop />
          <DrawerPositioner>
            <DrawerContent bg="#0a0e0b" aria-label={ui('mainNav')}>
              <DrawerBody
                p={4}
                pt={3}
                pb={8}
                display="flex"
                flexDirection="column"
              >
                <Flex justify="space-between" align="center" mb={10}>
                  <Box onClick={() => setDrawerOpen(false)}>
                    <Logo />
                  </Box>
                  <DrawerCloseTrigger asChild position="static">
                    <IconButton
                      variant="ghost"
                      aria-label={ui('closeMenu')}
                      color="gray.200"
                      _hover={{ bg: 'rgba(96, 224, 128, 0.1)' }}
                    >
                      <LuX size={22} />
                    </IconButton>
                  </DrawerCloseTrigger>
                </Flex>

                <Flex as="nav" direction="column" flex={1}>
                  {[...links, { href: GITHUB_URL, label: t('source') }].map(
                    ({ href, label }) => (
                      <Link
                        key={href}
                        asChild
                        py={4}
                        px={2}
                        borderBottom="1px solid"
                        borderColor="line"
                        fontFamily="heading"
                        fontSize="3xl"
                        fontWeight="semibold"
                        letterSpacing="-0.02em"
                        color={section === href ? 'phosphor.300' : 'gray.100'}
                        _hover={{ textDecoration: 'none' }}
                      >
                        <NextLink
                          href={href}
                          aria-current={section === href ? 'page' : undefined}
                          onClick={() => setDrawerOpen(false)}
                        >
                          {label}
                        </NextLink>
                      </Link>
                    )
                  )}
                </Flex>

                <LanguageSwitch onChange={() => setDrawerOpen(false)} />
              </DrawerBody>
            </DrawerContent>
          </DrawerPositioner>
        </Portal>
      </DrawerRoot>
    </Box>
  )
}

export default Navbar
