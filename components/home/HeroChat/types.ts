import type { AvatarEvent } from '../../../lib/pixel-avatar/scene'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  streaming?: boolean
  /** There is no credit left: offers the email instead */
  isResting?: boolean
}

export interface HeroChatProps {
  locale?: string
  /** Tells the avatar what is going on */
  /** Types questions in the empty field, to show what it is for */
  isInviting?: boolean
  onEvent?: (event: AvatarEvent) => void
}

export type Segment = {
  type: 'text' | 'link' | 'image'
  value: string
  label?: string
}
