import { Text } from '@chakra-ui/react'
import { useFormatter, useTranslations } from 'next-intl'
import type { PostSummary } from '../../lib/blog/summary'

/** Date and reading time, both in the page's language */
export const PostMeta = ({
  post
}: {
  post: Pick<PostSummary, 'date' | 'readingTime'>
}) => {
  const t = useTranslations('blog')
  const format = useFormatter()
  return (
    <>
      <Text
        as="time"
        {...{ dateTime: post.date }}
        fontSize="sm"
        color="gray.400"
      >
        {format.dateTime(new Date(post.date), {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        })}
      </Text>
      <Text fontSize="sm" color="gray.400">
        {t('minRead', { min: Number.parseInt(post.readingTime, 10) })}
      </Text>
    </>
  )
}
