import { Box, Heading, Text } from '@chakra-ui/react'
import Image from 'next/image'
import NextLink from 'next/link'
import { getProject } from '../../lib/projects'
import { PixelReveal } from '../motion/PixelReveal'

interface ProjectCardProps {
  id: string
  title: string
  children: React.ReactNode
}

export const ProjectCard = ({ id, title, children }: ProjectCardProps) => {
  const { images, stack } = getProject(id)
  return (
    <Box
      asChild
      display="block"
      className="group reveal"
      data-spot={id}
      data-ledge
    >
      <NextLink href={`/projects/${id}`}>
        <PixelReveal
          aspectRatio="2 / 1"
          bg="surface"
          border="1px solid"
          borderColor="line"
          borderRadius="lg"
          mb={4}
          transition="border-color 0.25s ease"
          _groupHover={{ borderColor: 'phosphor.600' }}
        >
          <Image
            src={images[0].src}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 550px"
            className="shot"
          />
        </PixelReveal>
        <Heading
          as="h3"
          fontSize="lg"
          fontWeight="semibold"
          color="gray.50"
          transition="color 0.2s ease"
          _groupHover={{ color: 'phosphor.300' }}
        >
          {title}
        </Heading>
        <Text mt={1} fontSize="sm" lineHeight="tall" color="text-muted">
          {children}
        </Text>
        <Text mt={2} fontSize="xs" fontFamily="mono" color="gray.400">
          {stack}
        </Text>
      </NextLink>
    </Box>
  )
}
