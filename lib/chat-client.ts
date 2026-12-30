import { hoursToWait } from './chat-wait'
import type { Seen } from './companion/seen'

export interface Turn {
  role: 'user' | 'assistant'
  content: string
}

export type ChatProblem =
  /** No credit left: it will not work until Angel fixes it */
  | 'resting'
  | 'tooMany'
  | 'dailyLimit'
  /** The server could not get an answer */
  | 'connect'
  /** The visitor lost the connection, or it was cut halfway */
  | 'disconnect'

export class ChatError extends Error {
  constructor(
    readonly problem: ChatProblem,
    /** Until the daily limit makes room for another message */
    readonly hours = 0
  ) {
    super(problem)
  }
}

const MESSAGE_KEY: Record<ChatProblem, string> = {
  resting: 'errorResting',
  tooMany: 'errorTooMany',
  dailyLimit: 'errorDailyLimit',
  connect: 'errorConnect',
  disconnect: 'errorDisconnect'
}

/** What to tell the visitor, given the translations under `chat` */
export const explain = (
  { problem, hours }: ChatError,
  t: (key: string, values?: { hours: number }) => string
) => t(MESSAGE_KEY[problem], { hours })

const problemOf = async (res: Response) => {
  if (res.status === 429) {
    const hours = hoursToWait(res.headers)
    return new ChatError(hours > 0 ? 'dailyLimit' : 'tooMany', hours)
  }
  const body = await res.json().catch(() => null)
  return new ChatError(body?.code === 'resting' ? 'resting' : 'connect')
}

interface Question {
  /** The conversation so far, ending with what the visitor asks */
  messages: Turn[]
  locale: string
  seen?: Seen
  signal?: AbortSignal
  /** The first words are here */
  onStart?: (notes: number) => void
  /** Everything answered so far */
  onText?: (text: string) => void
}

/**
 * Asks Angel's notes.
 *
 * @throws {ChatError} always this one, whatever goes wrong
 */
export const askAngel = async ({
  messages,
  locale,
  seen,
  signal,
  onStart,
  onText
}: Question): Promise<string> => {
  try {
    const res = await fetch('/api/terminal/invoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, locale, seen }),
      signal
    })
    if (!res.ok || !res.body) throw await problemOf(res)

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let answer = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!answer) onStart?.(Number(res.headers.get('X-Memory-Notes')))
      answer += decoder.decode(value, { stream: true })
      onText?.(answer)
    }
    answer += decoder.decode()
    // The connection can close before a single word gets here
    if (!answer.trim()) throw new ChatError('connect')
    return answer
  } catch (error) {
    throw error instanceof ChatError ? error : new ChatError('disconnect')
  }
}
