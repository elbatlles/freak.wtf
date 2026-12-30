import { useCallback, useEffect, useRef, useState } from 'react'
import { askAngel, type ChatError, type Turn } from '../../lib/chat-client'
import type { Action } from '../../lib/companion/actions'
import type { Seen } from '../../lib/companion/seen'

// What the model gets to remember of the conversation
const HISTORY_LIMIT = 8

interface Exchange {
  question: string
  answer: string
  isBusy: boolean
  error: ChatError | null
}

/** Questions about what is on the screen. Angel acts out how it goes. */
export const useAskAngel = (locale: string, act: (action: Action) => void) => {
  const [exchange, setExchange] = useState<Exchange | null>(null)
  const historyRef = useRef<Turn[]>([])
  const requestRef = useRef<AbortController | null>(null)

  const reset = useCallback(() => {
    requestRef.current?.abort()
    requestRef.current = null
    historyRef.current = []
    setExchange(null)
  }, [])

  useEffect(() => () => requestRef.current?.abort(), [])

  const ask = async (question: string, seen: Seen) => {
    const request = new AbortController()
    requestRef.current = request
    const update = (patch: Partial<Exchange>) => {
      // They may have left the page in the meantime
      if (request.signal.aborted) return
      setExchange(current => ({ ...current, ...patch }))
    }

    setExchange({ question, answer: '', isBusy: true, error: null })
    // Going through his notes
    act({ type: 'read' })
    const messages: Turn[] = [
      ...historyRef.current,
      { role: 'user', content: question }
    ]
    try {
      const answer = await askAngel({
        messages,
        locale,
        seen,
        signal: request.signal,
        onStart: () => act({ type: 'rest' }),
        onText: text => update({ answer: text })
      })
      if (request.signal.aborted) return
      update({ answer, isBusy: false })
      historyRef.current = [
        ...messages,
        { role: 'assistant' as const, content: answer }
      ].slice(-HISTORY_LIMIT)
    } catch (error) {
      if (request.signal.aborted) return
      update({ answer: '', isBusy: false, error: error as ChatError })
      act({ type: error.problem === 'resting' ? 'sleep' : 'rest' })
    }
  }

  return { exchange, ask, reset }
}
