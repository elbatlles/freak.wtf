import { ChakraProvider } from '@chakra-ui/react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { MotionConfig } from 'framer-motion'
import type { AppProps } from 'next/app'
import Script from 'next/script'
import { NextIntlClientProvider } from 'next-intl'
import { useEffect } from 'react'
import Atmosphere from '../components/Atmosphere'
import Layout from '../components/layouts/main'
import { fontVariables } from '../lib/fonts'
import { pageState } from '../lib/page-state'
import { system } from '../lib/theme'
import '../styles/globals.css'

const SUPPORTED_LOCALES = ['en', 'es'] as const
type Locale = (typeof SUPPORTED_LOCALES)[number]

const GA_ID = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS

declare global {
  interface Window {
    gtag?: (..._args: unknown[]) => void
  }
}

function Website({ Component, pageProps, router }: AppProps) {
  const locale = (
    SUPPORTED_LOCALES.includes(router.locale as Locale) ? router.locale : 'es'
  ) as Locale
  const messages = (pageProps.messages ?? {}) as Record<string, unknown>
  useEffect(() => {
    pageState.hydrated = true
  }, [])
  useEffect(() => {
    if (!GA_ID) return
    const handleRouteChange = (url: string) => {
      window.gtag?.('config', GA_ID, { page_path: url })
    }
    router.events.on('routeChangeComplete', handleRouteChange)
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange)
    }
  }, [router.events])
  return (
    <div className={fontVariables}>
      <NextIntlClientProvider
        locale={locale}
        messages={messages}
        timeZone="Europe/Madrid"
      >
        <ChakraProvider value={system}>
          <Atmosphere />
          <MotionConfig reducedMotion="user">
            <Layout router={router} seo={pageProps.seo}>
              <Component {...pageProps} key={router.asPath.split(/[?#]/)[0]} />
            </Layout>
          </MotionConfig>
          <Analytics />
          <SpeedInsights />
          {GA_ID && (
            <>
              <Script
                src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
                strategy="lazyOnload"
              />
              <Script id="ga-init" strategy="lazyOnload">
                {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}', { page_path: window.location.pathname });`}
              </Script>
            </>
          )}
        </ChakraProvider>
      </NextIntlClientProvider>
    </div>
  )
}

export default Website
