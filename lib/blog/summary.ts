import type { BlogPost } from './api'

export type PostSummary = Pick<
  BlogPost,
  'slug' | 'title' | 'date' | 'excerpt' | 'readingTime' | 'category' | 'image'
>

/** What a list needs from a post, so its body isn't sent to the browser */
export const toSummary = (post: BlogPost): PostSummary => ({
  slug: post.slug,
  title: post.title,
  date: post.date,
  excerpt: post.excerpt,
  readingTime: post.readingTime,
  category: post.category,
  image: post.image
})
