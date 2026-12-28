import { Box, type BoxProps } from '@chakra-ui/react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { pageState } from '../../lib/page-state'

const CELL_PX = 22
const DURATION_MS = 750
const ARM_DISTANCE_PX = 300
// How long a cell stays lit in phosphor before it disappears
const FLASH = 0.12

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Content that appears from under a pixel grid, dissolving from top to bottom,
 * the first time it scrolls into view. Without JS it is simply there.
 */
export const PixelReveal = ({ children, ...props }: BoxProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useIsomorphicLayoutEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const { width, height, top } = canvas.getBoundingClientRect()
    if (!pageState.hydrated && top < window.innerHeight) return

    canvas.width = width
    canvas.height = height
    const cols = Math.ceil(width / CELL_PX)
    const rows = Math.ceil(height / CELL_PX)
    const cells = Array.from({ length: cols * rows }, (_, i) => ({
      x: (i % cols) * CELL_PX,
      y: Math.floor(i / cols) * CELL_PX,
      at: (Math.floor(i / cols) / rows) * 0.5 + Math.random() * (0.5 - FLASH)
    }))

    const draw = (progress: number) => {
      ctx.clearRect(0, 0, width, height)
      for (const { x, y, at } of cells) {
        if (progress >= at + FLASH) continue
        ctx.fillStyle = progress >= at ? '#46c866' : '#101612'
        ctx.fillRect(x, y, CELL_PX, CELL_PX)
      }
    }

    let raf = 0
    let armed = false
    const arm = () => {
      armed = true
      draw(0)
    }

    // Cover it only when it's about to scroll in, so that anything that
    // captures the page without scrolling still gets the image
    const armObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        armObserver.disconnect()
        if (entry.boundingClientRect.top >= window.innerHeight) arm()
      },
      { rootMargin: `0px 0px ${ARM_DISTANCE_PX}px` }
    )
    if (top < window.innerHeight) arm()
    else armObserver.observe(canvas)

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        if (!armed) return
        let start: number | null = null
        const tick = (now: number) => {
          start ??= now
          const progress = (now - start) / DURATION_MS
          draw(progress)
          if (progress < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.2 }
    )
    observer.observe(canvas)

    return () => {
      armObserver.disconnect()
      observer.disconnect()
      cancelAnimationFrame(raf)
      ctx.clearRect(0, 0, width, height)
    }
  }, [])

  return (
    <Box position="relative" overflow="hidden" {...props}>
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none'
        }}
      />
    </Box>
  )
}
