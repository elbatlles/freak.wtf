import { useEffect, useRef } from 'react'

const GLYPHS: Record<string, string[]> = {
  '4': ['X..X', 'X..X', 'X..X', 'XXXX', '...X', '...X', '...X'],
  '0': ['.XX.', 'X..X', 'X..X', 'X..X', 'X..X', 'X..X', '.XX.']
}
const ROWS = 7
// Each glyph pixel is split in SPLIT x SPLIT particles
const SPLIT = 3
const PUSH_RADIUS = 90

/** "404" built from pixels that run away from the pointer and come back */
export const PixelScatter = ({ text }: { text: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    const glyphs = [...text].map(char => GLYPHS[char])
    const cols = glyphs.reduce((sum, g) => sum + g[0].length + 1, -1)
    let particles: {
      homeX: number
      homeY: number
      x: number
      y: number
      vx: number
      vy: number
    }[] = []
    let size = 0
    let raf = 0
    const pointer = { x: -1e4, y: -1e4 }

    const paint = () => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
      for (const p of particles) {
        const away = Math.hypot(p.x - p.homeX, p.y - p.homeY)
        ctx.fillStyle = away > 12 ? '#a9f2c0' : '#60e080'
        ctx.fillRect(p.x, p.y, size - 1, size - 1)
      }
    }

    const step = () => {
      let moving = false
      for (const p of particles) {
        const dx = p.x - pointer.x
        const dy = p.y - pointer.y
        const distance = Math.hypot(dx, dy) || 1
        if (distance < PUSH_RADIUS) {
          const force = (1 - distance / PUSH_RADIUS) * 3.2
          p.vx += (dx / distance) * force
          p.vy += (dy / distance) * force
        }
        p.vx = (p.vx + (p.homeX - p.x) * 0.03) * 0.86
        p.vy = (p.vy + (p.homeY - p.y) * 0.03) * 0.86
        p.x += p.vx
        p.y += p.vy
        if (
          Math.abs(p.vx) + Math.abs(p.vy) > 0.05 ||
          Math.abs(p.homeX - p.x) + Math.abs(p.homeY - p.y) > 0.5
        ) {
          moving = true
        }
      }
      paint()
      raf = moving ? requestAnimationFrame(step) : 0
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(step)
    }

    const layout = (scatter: boolean) => {
      const { clientWidth: width, clientHeight: height } = canvas
      const ratio = window.devicePixelRatio || 1
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)

      const margin = 24
      size = Math.min(
        (width - margin) / (cols * SPLIT),
        (height - margin * 2) / (ROWS * SPLIT)
      )
      const top = (height - ROWS * SPLIT * size) / 2
      particles = []
      let col = 0
      for (const glyph of glyphs) {
        glyph.forEach((row, r) => {
          ;[...row].forEach((cell, c) => {
            if (cell !== 'X') return
            for (let i = 0; i < SPLIT * SPLIT; i++) {
              const homeX = ((col + c) * SPLIT + (i % SPLIT)) * size
              const homeY = top + (r * SPLIT + Math.floor(i / SPLIT)) * size
              particles.push({
                homeX,
                homeY,
                x: scatter ? Math.random() * width : homeX,
                y: scatter ? Math.random() * height : homeY,
                vx: 0,
                vy: 0
              })
            }
          })
        })
        col += glyph[0].length + 1
      }
      paint()
    }

    layout(!reduced)
    const observer = new ResizeObserver(() => layout(false))
    observer.observe(canvas)
    if (reduced) return () => observer.disconnect()

    wake()
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      wake()
    }
    const onLeave = () => {
      pointer.x = -1e4
      pointer.y = -1e4
      wake()
    }
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerdown', onMove)
    canvas.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
    }
  }, [text])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
