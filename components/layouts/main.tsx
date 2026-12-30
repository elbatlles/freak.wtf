import { Box, Container, Link } from '@chakra-ui/react'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import type { NextRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import type { PageSeo } from '../../lib/seo'
import { CallButton } from '../companion/CallButton'
import Footer from '../footer'
import NavBar from '../navbar'
import SEO from '../seo'

const StarryBackground = dynamic(() => import('../home/StarryBackground'), {
  ssr: false
})

// Decoration: it can wait until the page is up and running
const Companion = dynamic(
  () => import('../companion/Companion').then(module => module.Companion),
  { ssr: false }
)

interface MainProps {
  children: React.ReactNode
  router: NextRouter
  /** For pages whose texts depend on their content, like a post */
  seo?: PageSeo
}

const Main = ({ children, router, seo }: MainProps) => {
  const t = useTranslations('seo')
  const ui = useTranslations('ui')
  const isHomepage = router.pathname === '/'

  // Dedicated full-screen pages skip the layout shell entirely
  if (router.pathname === '/terminal') {
    return <>{children}</>
  }

  // Also the page's key in the `seo` messages, unless it brings its own texts
  const page = router.pathname.split('/')[1] || 'home'
  const isError = page === '404' || page === '500'

  return (
    <Box minH="100vh" bg="#0a0e0b" position="relative">
      <SEO
        {...(seo ?? {
          title: t(`${page}.title`),
          description: t(`${page}.description`)
        })}
        noindex={isError}
      />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="author" content="Angel Batlles" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="48x48"
          href="/favicon-48x48.png"
        />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="512x512"
          href="/android-chrome-512x512.png"
        />
        {/* Meta tags now handled by SEO component to avoid duplication */}
      </Head>

      <Link
        href="#content"
        position="fixed"
        top={2}
        left={2}
        zIndex={1001}
        px={4}
        py={2}
        bg="phosphor.400"
        color="#0a0e0b"
        transform="translateY(-200%)"
        _focusVisible={{ transform: 'none' }}
      >
        {ui('skip')}
      </Link>
      {isHomepage && <StarryBackground />}
      <NavBar path={router.asPath} />

      <Container
        as="main"
        id="content"
        maxW="6xl"
        minH="80vh"
        position="relative"
        zIndex={1}
        // On the homepage the hero starts right under the navbar
        pt={isHomepage ? { base: 24, md: 16 } : { base: 24, md: 32 }}
      >
        {children}
      </Container>
      <CallButton />
      <Footer />
      <Companion />
    </Box>
  )
}

export default Main
