import { Box, Flex, IconButton } from '@chakra-ui/react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import type { Project } from '../../lib/projects'
import { PixelReveal } from '../motion/PixelReveal'

interface ProjectGalleryProps {
  name: string
  images: Project['images']
}

export const ProjectGallery = ({ name, images }: ProjectGalleryProps) => {
  const t = useTranslations('works')
  const [current, setCurrent] = useState(0)
  const isPortrait = images[0].height > images[0].width

  // Phone screenshots fit side by side, so there is nothing to page through
  if (isPortrait) {
    return (
      <Flex gap={{ base: 3, md: 8 }} justify="center">
        {images.map(({ src, width, height }, i) => (
          <PixelReveal
            key={src}
            maxW="300px"
            borderRadius="xl"
            border="1px solid"
            borderColor="line"
          >
            <Image
              src={src}
              alt={t('screenshot', { n: i + 1, name })}
              width={width}
              height={height}
              style={{ width: '100%', height: 'auto' }}
            />
          </PixelReveal>
        ))}
      </Flex>
    )
  }

  const { width, height } = images[0]
  const go = (step: number) =>
    setCurrent(i => (i + step + images.length) % images.length)

  return (
    <Box>
      <PixelReveal
        aspectRatio={`${width} / ${height}`}
        bg="surface"
        borderRadius="xl"
        border="1px solid"
        borderColor="line"
      >
        {images.map((image, i) => (
          <Image
            key={image.src}
            src={image.src}
            alt={t('screenshot', { n: i + 1, name })}
            fill
            priority={i === 0}
            sizes="(max-width: 1152px) 100vw, 1100px"
            aria-hidden={i !== current}
            style={{
              objectFit: 'contain',
              opacity: i === current ? 1 : 0,
              transform: i === current ? 'none' : 'scale(1.02)',
              transition: 'opacity 0.35s ease, transform 0.5s ease'
            }}
          />
        ))}
      </PixelReveal>

      {images.length > 1 && (
        <Flex mt={4} align="center" justify="space-between">
          <Flex gap={1}>
            {images.map((image, i) => (
              <Box
                key={image.src}
                as="button"
                aria-label={t('goToImage', { n: i + 1 })}
                aria-current={i === current}
                onClick={() => setCurrent(i)}
                py={3}
                cursor="pointer"
              >
                <Box
                  h="4px"
                  w={i === current ? '40px' : '20px'}
                  bg={i === current ? 'phosphor.400' : 'gray.600'}
                  transition="width 0.3s ease, background 0.3s ease"
                />
              </Box>
            ))}
          </Flex>
          <Flex gap={2}>
            {[
              { step: -1, label: t('prevImage'), icon: <LuChevronLeft /> },
              { step: 1, label: t('nextImage'), icon: <LuChevronRight /> }
            ].map(({ step, label, icon }) => (
              <IconButton
                key={step}
                aria-label={label}
                variant="outline"
                borderColor="line"
                color="gray.200"
                _hover={{ borderColor: 'phosphor.400', bg: 'transparent' }}
                onClick={() => go(step)}
              >
                {icon}
              </IconButton>
            ))}
          </Flex>
        </Flex>
      )}
    </Box>
  )
}
