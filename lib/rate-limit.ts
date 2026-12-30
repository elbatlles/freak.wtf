import type { NextApiRequest, NextApiResponse } from 'next'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** Messages one visitor can send to the paid model */
const LIMITS = [
  { windowMs: MINUTE, max: 10 },
  { windowMs: DAY, max: 30 }
]
const MAX_VISITORS = 5_000

// Lives in the memory of each server instance: it stops someone hammering the
// chat, but it is not a spending cap. That one belongs in the provider's panel.
const visits = new Map<string, number[]>()

/** Seconds to wait before the next message, or 0 when it can go through */
export const takeTurn = (visitor: string, now = Date.now()): number => {
  const recent = (visits.get(visitor) ?? []).filter(at => now - at < DAY)

  const waits = LIMITS.map(({ windowMs, max }) => {
    const inWindow = recent.filter(at => now - at < windowMs)
    if (inWindow.length < max) return 0
    const freesUpAt = inWindow[inWindow.length - max] + windowMs
    return Math.max(1, Math.ceil((freesUpAt - now) / 1000))
  })
  const wait = Math.max(...waits)
  if (wait > 0) return wait

  // Back to the end of the map, so the first ones are the longest unseen
  visits.delete(visitor)
  visits.set(visitor, [...recent, now])
  if (visits.size > MAX_VISITORS) {
    const oldest = visits.keys().next().value
    if (oldest !== undefined) visits.delete(oldest)
  }
  return 0
}

const visitorOf = (req: NextApiRequest) => {
  // Vercel sets this header itself, so visitors cannot make one up
  const forwarded = req.headers['x-forwarded-for']
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)
    ?.split(',')[0]
    .trim()
  return first || req.socket.remoteAddress || 'unknown'
}

/** Answers with a 429 and returns true when this visitor has to slow down */
export const rejectIfTooMany = (req: NextApiRequest, res: NextApiResponse) => {
  const wait = takeTurn(visitorOf(req))
  if (wait === 0) return false
  res.setHeader('Retry-After', String(wait))
  res.status(429).json({
    message:
      req.body?.locale === 'es' ? 'Demasiados mensajes.' : 'Too many messages.'
  })
  return true
}
