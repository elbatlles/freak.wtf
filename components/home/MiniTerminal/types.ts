export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  streaming?: boolean
}

export interface MiniTerminalProps {
  locale?: string
}

export type Segment = {
  type: 'text' | 'link' | 'image'
  value: string
  label?: string
}
