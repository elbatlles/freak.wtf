import { Box, Button, Flex, Grid, Link, Text } from '@chakra-ui/react'
import NextLink from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LuCheck, LuCopy } from 'react-icons/lu'
import { outlineButton } from '../../lib/brand'
import { EMAIL, LINKEDIN_URL } from '../../lib/contact'
import { ArrowIcon, SectionHeading } from '../SectionHeading'

export const AboutSection = () => {
  const t = useTranslations('home')
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(EMAIL).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <Grid
      as="section"
      className="reveal"
      templateColumns={{ base: '1fr', md: '2fr 1fr' }}
      gap={{ base: 12, md: 16 }}
    >
      <Box>
        <SectionHeading>{t('aboutMe')}</SectionHeading>
        <Text
          fontSize={{ base: 'xl', md: '2xl' }}
          lineHeight={1.45}
          letterSpacing="-0.01em"
          color="gray.100"
          css={{ textWrap: 'pretty' }}
        >
          {t('aboutDescription')}
        </Text>
        <Text mt={4} lineHeight="tall" color="text-muted">
          {t('aboutContext')}
        </Text>
        <Text mt={1} color="gray.400" fontSize="sm">
          {t('jobBadge')}, {t('locationBadge')}
        </Text>
        <Button asChild mt={6} variant="outline" {...outlineButton}>
          <NextLink href="/lab" className="group">
            {t('experimentsBtn')} <ArrowIcon />
          </NextLink>
        </Button>
      </Box>

      <Box>
        <SectionHeading>{t('connectTitle')}</SectionHeading>
        <Flex align="center" gap={3} wrap="wrap">
          <Link href={`mailto:${EMAIL}`} color="phosphor.300">
            {EMAIL}
          </Link>
          <Button
            size="xs"
            variant="outline"
            onClick={handleCopy}
            {...outlineButton}
          >
            {copied ? <LuCheck /> : <LuCopy />}
            <span aria-live="polite">
              {copied ? t('connectCopied') : t('connectCopy')}
            </span>
          </Button>
        </Flex>
        <Link
          href={LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          mt={3}
          color="phosphor.300"
        >
          LinkedIn
        </Link>
      </Box>
    </Grid>
  )
}
