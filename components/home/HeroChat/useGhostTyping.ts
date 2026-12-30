import { useEffect, useState } from 'react'

const LETTER_MS = 55
const PAUSE_MS = 1800

/** Types the texts one after the other, letter by letter, while active. */
export const useGhostTyping = (isActive: boolean, texts: string[]) => {
  const [typed, setTyped] = useState('')
  const all = texts.join('\n')

  useEffect(() => {
    if (!isActive) return
    const lines = all.split('\n')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped(lines[0])
      return () => setTyped('')
    }
    let line = 0
    let length = 0
    let timer: ReturnType<typeof setTimeout>
    const step = () => {
      const text = lines[line]
      length += 1
      setTyped(text.slice(0, length))
      const isDone = length >= text.length
      if (isDone) {
        line = (line + 1) % lines.length
        length = 0
      }
      timer = setTimeout(step, isDone ? PAUSE_MS : LETTER_MS)
    }
    step()
    return () => {
      clearTimeout(timer)
      setTyped('')
    }
  }, [isActive, all])

  return typed
}
