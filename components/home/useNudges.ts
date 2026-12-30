import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import type { Nudge } from '../../lib/pixel-avatar/scene'

// Seconds in front of the home page without touching the chat. Moving the
// mouse or scrolling does not count as doing something.
const SCHEDULE: readonly { at: number; nudge: Nudge }[] = [
  { at: 12, nudge: 'call' },
  { at: 26, nudge: 'insist' },
  { at: 42, nudge: 'fetch' },
  { at: 60, nudge: 'sleep' }
]
const SPEECH_S = 5

/**
 * Finds the moments to invite the visitor to use the chat. Time only runs
 * while the section can be seen, and it stops for good with `stop`.
 *
 * @returns the invitation being said right now, if any
 */
export const useNudges = (
  sectionRef: RefObject<HTMLElement | null>,
  onNudge: (nudge: Nudge) => void
) => {
  const [saying, setSaying] = useState<Nudge | null>(null)
  const stoppedRef = useRef(false)

  const stop = useCallback(() => {
    stoppedRef.current = true
    setSaying(null)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    let isInView = false
    let seconds = 0

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting
      },
      { threshold: 0.5 }
    )
    observer.observe(section)

    const timer = setInterval(() => {
      if (stoppedRef.current) {
        clearInterval(timer)
        return
      }
      if (!isInView || document.hidden) return
      seconds += 1
      const due = SCHEDULE.find(({ at }) => at === seconds)
      if (due) {
        setSaying(due.nudge)
        onNudge(due.nudge)
      } else if (SCHEDULE.some(({ at }) => at + SPEECH_S === seconds)) {
        setSaying(null)
      }
    }, 1000)

    return () => {
      clearInterval(timer)
      observer.disconnect()
    }
  }, [sectionRef, onNudge])

  return { saying, stop }
}
