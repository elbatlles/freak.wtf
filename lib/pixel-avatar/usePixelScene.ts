import {
  type PointerEvent,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react'
import { lightAt } from './office-scene'
import type { AvatarEvent, PixelScene } from './scene'

export interface PixelSceneHandle {
  react: (event: AvatarEvent) => void
}

type SceneFactory = (
  sheet: HTMLCanvasElement,
  pixels: ImageData,
  still: boolean
) => PixelScene

const FRAME_MS = 1000 / 24
const MAX_STEP_S = 0.25

const loadSheet = async (src: string) => {
  const image = new window.Image()
  image.src = src
  await image.decode()
  const sheet = document.createElement('canvas')
  sheet.width = image.naturalWidth
  sheet.height = image.naturalHeight
  const ctx = sheet.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  return { sheet, pixels: ctx.getImageData(0, 0, sheet.width, sheet.height) }
}

/**
 * Loads the drawings and keeps the scene moving on a canvas.
 *
 * @param create has to be stable: a new one starts the scene again
 */
export const usePixelScene = (
  src: string,
  create: SceneFactory,
  ref?: Ref<PixelSceneHandle>
) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<PixelScene | null>(null)
  const [ready, setReady] = useState(false)

  useImperativeHandle(
    ref,
    () => ({ react: event => sceneRef.current?.react(event) }),
    []
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let last = 0
    let clock = 0
    let cancelled = false
    let onScreen = true

    const tick = (time: number) => {
      raf = requestAnimationFrame(tick)
      if (time - last < FRAME_MS - 2) return
      // Stands still while nothing is drawn, so whatever happens off screen is
      // acted out in full once it can be seen
      clock += Math.min((time - last) / 1000, MAX_STEP_S)
      last = time
      const light = lightAt(new Date().getHours())
      sceneRef.current?.draw(ctx, clock, light)
    }
    const resume = () => {
      cancelAnimationFrame(raf)
      if (sceneRef.current && onScreen) raf = requestAnimationFrame(tick)
    }

    // Nothing is drawn while nobody can see it; browsers already pause
    // requestAnimationFrame in background tabs
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      resume()
    })
    observer.observe(canvas)

    const look = (event: globalThis.PointerEvent) => {
      const { left, width } = canvas.getBoundingClientRect()
      sceneRef.current?.lookAt?.((event.clientX - left) / width)
    }
    window.addEventListener('pointermove', look, { passive: true })

    loadSheet(src)
      .then(loaded => {
        if (cancelled || !loaded) return
        sceneRef.current = create(loaded.sheet, loaded.pixels, still)
        setReady(true)
        resume()
      })
      .catch(() => {
        // The page works the same without the drawing
      })

    return () => {
      cancelled = true
      sceneRef.current = null
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove', look)
    }
  }, [src, create])

  const onPointerDown = useCallback((event: PointerEvent) => {
    const canvas = canvasRef.current
    if (!event.isPrimary || !canvas) return
    const { left, top, width, height } = canvas.getBoundingClientRect()
    sceneRef.current?.poke(
      ((event.clientX - left) / width) * canvas.width,
      ((event.clientY - top) / height) * canvas.height
    )
  }, [])

  return { canvasRef, ready, onPointerDown }
}
