import { createOpenAI } from '@ai-sdk/openai'
import { streamText } from 'ai'
import type { NextApiRequest, NextApiResponse } from 'next'
import { getChatModel, MAX_ANSWER_TOKENS } from '../../../lib/chat-model'
import {
  BUBBLE_DIRECTIONS,
  readSeen,
  searchFor,
  withSeen
} from '../../../lib/companion/seen'
import { getLangfuse } from '../../../lib/langfuse'
import { loadSystemPrompt, selectMemoryContext } from '../../../lib/memory'
import {
  isModelResting,
  letModelRest,
  needsOwner
} from '../../../lib/model-rest'
import { rejectIfTooMany } from '../../../lib/rate-limit'

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY })

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

/** The chat does not work, and trying again will not help */
const sayResting = (res: NextApiResponse, locale: 'en' | 'es') =>
  res.status(503).json({
    code: 'resting',
    message:
      locale === 'es' ? 'Servicio no disponible.' : 'Service unavailable.'
  })

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ message: 'Method not allowed' })
  }

  const locale = req.body?.locale === 'es' ? 'es' : 'en'

  // Before counting the message: it would be unfair to charge the visitor
  if (!process.env.OPENAI_API_KEY || isModelResting()) {
    return sayResting(res, locale)
  }
  if (rejectIfTooMany(req, res)) return

  const rawMessages: unknown[] = Array.isArray(req.body?.messages)
    ? req.body.messages
    : []

  // Sanitize: only user/assistant roles, string content, max 2000 chars, max 30 messages
  const messages: ChatMessage[] = rawMessages
    .filter(
      (m): m is Record<string, unknown> =>
        m !== null &&
        typeof m === 'object' &&
        typeof (m as Record<string, unknown>).role === 'string' &&
        typeof (m as Record<string, unknown>).content === 'string'
    )
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({
      role: m.role as 'user' | 'assistant',
      content: String(m.content).slice(0, 2000)
    }))
    .slice(-30)

  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({
      message:
        locale === 'es'
          ? 'Falta el mensaje del usuario.'
          : 'Missing user message.'
    })
  }

  const question = messages[messages.length - 1].content
  const seen = readSeen(req.body?.seen)
  if (seen) {
    messages[messages.length - 1].content = withSeen(question, seen)
  }

  const lf = getLangfuse()
  const lfTrace = lf?.trace({
    name: 'terminal-invoke',
    input: {
      query: question,
      locale,
      turns: messages.length,
      seen: seen && (seen.subject || seen.page)
    }
  })

  try {
    // Without credit this is the first thing to fail
    const docs = await selectMemoryContext(
      seen ? searchFor(question, seen) : question,
      4
    )
    lfTrace?.update({ metadata: { docs: docs.map(d => d.id) } })
    const memoryContext = docs
      .map(doc => `${doc.id} | ${doc.title} | ${doc.period}\n${doc.body}`)
      .join('\n\n')
    const system = [
      loadSystemPrompt(locale),
      seen && BUBBLE_DIRECTIONS,
      memoryContext && `Memory context:\n${memoryContext}`
    ]
      .filter(Boolean)
      .join('\n\n')

    const { id, providerOptions } = getChatModel()
    const result = streamText({
      model: openai(id),
      providerOptions,
      system,
      messages,
      maxOutputTokens: MAX_ANSWER_TOKENS,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(30000),
      // They get to the loop below, which is the one that reports them
      onError: () => {}
    })

    let answer = ''
    // `textStream` ends quietly when something fails: only this one tells
    for await (const part of result.fullStream) {
      if (part.type === 'error') throw part.error
      if (part.type === 'abort') throw new Error('The model took too long')
      if (part.type !== 'text-delta' || !part.text) continue
      if (!answer) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache, no-transform')
        // How many memory notes back the answer: the avatar's dog brings them
        res.setHeader('X-Memory-Notes', String(docs.length))
      }
      answer += part.text
      res.write(part.text)
    }
    if (!answer.trim()) throw new Error('The model answered nothing')

    lfTrace?.update({ output: { answer } })
    if (lf) await lf.flushAsync()

    res.end()
  } catch (error) {
    const isForOwner = needsOwner(error)
    if (isForOwner) letModelRest()
    console.error(
      isForOwner
        ? '[chat] OpenAI turned us down: check the credit, the spending limits and the key.'
        : '[chat] No answer from the model.',
      error instanceof Error ? error.message : error
    )
    lfTrace?.update({ output: { error: true } })
    if (lf) await lf.flushAsync().catch(() => {})

    // Half an answer must not look like a whole one: cut the connection
    if (res.headersSent) {
      res.destroy()
      return
    }
    if (isForOwner) return sayResting(res, locale)
    return res.status(500).json({
      code: 'failed',
      message:
        locale === 'es'
          ? 'Error al conectar. Inténtalo de nuevo.'
          : 'Connection error. Please try again.'
    })
  }
}
