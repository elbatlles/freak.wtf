import { Box, chakra } from '@chakra-ui/react'
import { useRouter } from 'next/router'
import { useTranslations } from 'next-intl'
import {
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react'
import type { Action } from '../../lib/companion/actions'
import { Body, type Who, type World } from '../../lib/companion/body'
import { answerCall } from '../../lib/companion/call'
import type { Ledge } from '../../lib/companion/feet'
import {
  decide,
  type Lines,
  type Page,
  SLEEP_AFTER_S
} from '../../lib/companion/instincts'
import { lookAround } from '../../lib/companion/look'
import { recallPlaces, rememberPlaces } from '../../lib/companion/places'
import {
  ANGEL_CELL,
  ANGEL_POSES,
  frameAt,
  PAM_CELL,
  PAM_POSES
} from '../../lib/companion/poses'
import { useIsCompanionOut } from '../../lib/companion/preference'
import type { Seen } from '../../lib/companion/seen'
import { COMPANION_SRC } from '../../lib/pixel-avatar/companion-atlas'
import { AskBubble } from './AskBubble'
import { Bubble } from './Bubble'
import { useAskAngel } from './useAskAngel'

const FRAME_MS = 1000 / 30
const NAVBAR_PX = 64
/** Pause between two actions, in seconds */
const BREATHER_S = 1.5
const SPEECH_S = 4.5
/** Moving less than this is a press, not a drag */
const DRAG_FROM_PX = 6

const USABLE = 'a, button, input, textarea, select, label, [role="button"]'

const FIELD = 'input, textarea, select'

const PAGES: Record<string, Page> = {
  '/': 'home',
  '/experience': 'experience',
  '/lab': 'lab',
  '/blog': 'blog',
  '/blog/[slug]': 'blog',
  '/timeline': 'timeline',
  '/projects/[id]': 'project'
}

const findSpotElement = (id: string) =>
  document.querySelector(`[data-spot="${CSS.escape(id)}"]`)

/** Where Pam would sniff it: `data-perch` when it is not at its very top */
const measureSpot = (id: string) => {
  const spot = findSpotElement(id)
  const perch = spot?.querySelector('[data-perch]') ?? spot
  return perch?.getBoundingClientRect() ?? null
}

/** The horizontal lines of the page, always in the same order */
const findLines = () => [
  ...document.querySelectorAll<HTMLElement>('main [data-ledge], main hr')
]

const measureLedges = () => {
  const ledges: Ledge[] = []
  for (const [i, line] of findLines().entries()) {
    const { left, right, top, bottom } = line.getBoundingClientRect()
    if (left === right) continue
    const isBottom = line.dataset.ledge === 'bottom'
    ledges.push({ id: String(i), left, right, top: isBottom ? bottom : top })
  }
  return ledges
}

const readWorld = (footer: Element | null): World => {
  const width = document.documentElement.clientWidth
  const bottom = footer?.getBoundingClientRect().top ?? window.innerHeight
  // The keyboard of a phone covers the page without making it any smaller
  const view = window.visualViewport
  const visible =
    view && view.scale === 1 ? view.offsetTop + view.height : window.innerHeight
  // Smaller on phones, but always whole pixels of the screen
  const dpr = window.devicePixelRatio || 1
  const scale = Math.max(1, Math.round((width < 768 ? 1.4 : 2) * dpr)) / dpr
  let ledges: Ledge[] | null = null
  return {
    width,
    ground: Math.min(visible, bottom),
    ceiling: NAVBAR_PX,
    scale,
    findSpot: measureSpot,
    // Measured once in each frame, and only if somebody asks
    ledges: () => {
      ledges ??= measureLedges()
      return ledges
    }
  }
}

const loadSheet = async () => {
  const image = new window.Image()
  image.src = COMPANION_SRC
  await image.decode()
  return image
}

interface Cell {
  w: number
  h: number
  top: number
}

/** Puts a drawing on the page: only repaints it when it changes */
const createPainter = (
  canvas: HTMLCanvasElement,
  sheet: HTMLImageElement,
  { w, h, top }: Cell
) => {
  const ctx = canvas.getContext('2d')
  const box = canvas.parentElement
  let painted = ''
  return (
    column: number,
    x: number,
    y: number,
    isFacingLeft: boolean,
    scale: number,
    sunk: number
  ) => {
    const left = Math.round(x - (w / 2) * scale)
    box.style.transform = `translate(${left}px, ${Math.round(y - h * scale)}px)`
    // They come and go from behind the line they stand on
    canvas.style.clipPath = sunk ? `inset(0 0 ${Math.ceil(sunk)}px)` : ''
    const wanted = `${column} ${isFacingLeft} ${scale}`
    if (wanted === painted || !ctx) return
    painted = wanted
    box.style.width = `${w * scale}px`
    box.style.height = `${h * scale}px`
    ctx.setTransform(isFacingLeft ? -1 : 1, 0, 0, 1, isFacingLeft ? w : 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(sheet, column * w, top, w, h, 0, 0, w, h)
  }
}

/**
 * Angel and Pam walking around the whole site. They stay out of the way while
 * the page already shows them somewhere else (`data-angel`), and they go to
 * whatever is marked with `data-spot`. The visitor can leave them on any line
 * marked with `data-ledge`, where they stay until they are moved again.
 */
export const Companion = () => {
  const isOut = useIsCompanionOut()
  return isOut ? <Walkers /> : null
}

interface DrawingProps {
  canvasRef: Ref<HTMLCanvasElement>
  cell: Cell
  children?: ReactNode
}

const Drawing = ({ canvasRef, cell: { w, h }, children }: DrawingProps) => (
  <Box position="absolute" top={0} left={0} w={0} h={0}>
    <canvas
      aria-hidden
      ref={canvasRef}
      width={w}
      height={h}
      style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
    />
    {children}
  </Box>
)

/** Whether a point is on the body of a drawing, not on the space around it */
const isOver = (canvas: HTMLCanvasElement, x: number, y: number) => {
  const { left, right, top, bottom, width } = canvas.getBoundingClientRect()
  const side = width / 3
  return x > left + side && x < right - side && y > top && y < bottom
}

const Walkers = () => {
  const { pathname, asPath, locale } = useRouter()
  const t = useTranslations('companion')
  const [speech, setSpeech] = useState<string | null>(null)
  // What the question is about, while there is somebody asking
  const [seen, setSeen] = useState<Seen | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const angelRef = useRef<HTMLCanvasElement>(null)
  const pamRef = useRef<HTMLCanvasElement>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)
  const landingRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<Body>(null)
  bodyRef.current ??= new Body()

  // What the loop needs to know about the page, without starting it again
  const pageRef = useRef({
    page: 'other' as Page,
    path: '',
    lines: {} as Lines,
    drop: {} as Record<Who, string[]>
  })
  pageRef.current = {
    page: PAGES[pathname] ?? 'other',
    path: asPath.split(/[?#]/)[0],
    lines: {
      arrive: t.raw('arrive'),
      point: t.raw('point'),
      sniff: t.raw('sniff')
    },
    drop: t.raw('drop')
  }
  const isAskingRef = useRef(false)
  isAskingRef.current = seen !== null

  // The loop below fills these in once it is running
  const controlsRef = useRef({ act: (_: Action) => {}, greet: () => {} })
  const act = useCallback(
    (action: Action) => controlsRef.current.act(action),
    []
  )
  const { exchange, ask, reset } = useAskAngel(locale, act)
  const lastSeenRef = useRef<Seen | null>(null)

  useEffect(() => {
    const body = bodyRef.current
    let isCancelled = false
    let stop = () => {}

    const start = (sheet: HTMLImageElement) => {
      const paintAngel = createPainter(angelRef.current, sheet, ANGEL_CELL)
      const paintPam = createPainter(pamRef.current, sheet, PAM_CELL)
      const greeted = new Set<Page>()
      let visited = new Set<string>()
      let path: string | null = null
      let raf = 0
      let last = 0
      let clock = 0
      let lastInputAt = 0
      let nextAt = 1
      let pointed: string | null = null
      let action = decide(
        {
          page: 'other',
          hasJustArrived: false,
          spots: [],
          lookingAt: null,
          idleS: 0,
          last: 'wave',
          visited
        },
        pageRef.current.lines,
        () => 0.99
      )
      let saying: { text: string; until: number } | null = null
      let feet: Record<Who, { x: number; y: number }> | null = null
      let scale = 1
      /** The one under the pointer while it is down, and where they are held */
      let grip: {
        who: Who
        id: number
        from: { x: number; y: number }
        to: { x: number; y: number }
        isDragging: boolean
      } | null = null
      /** The click that comes next was for them, not for what is behind */
      let isTheirClick = false

      const perform = (next: Action) => {
        action = next
        body.perform(next)
        nextAt = Number.POSITIVE_INFINITY
      }

      const say = (text: string | null) => {
        saying = text ? { text, until: clock + SPEECH_S } : null
        setSpeech(text)
      }

      const leave = () => {
        const { places } = body
        if (path !== null && places) rememberPlaces(path, places)
      }
      /** They go back to where they were on this page */
      const settle = (world: World) => {
        const known = recallPlaces(path)
        if (known) {
          body.place(known, world)
          return
        }
        // Some pages have a place made for them
        const start = findLines().findIndex(
          ({ dataset }) => dataset.ledge === 'start'
        )
        const ledge = start < 0 ? null : String(start)
        const { angel, pam } = body.places ?? {
          angel: { across: 0.75 },
          pam: { across: 0.8 }
        }
        body.place(
          { angel: { ...angel, ledge }, pam: { ...pam, ledge } },
          world
        )
      }

      const look = (world: World) => {
        const spots: string[] = []
        let central: string | null = null
        for (const element of document.querySelectorAll('[data-spot]')) {
          const id = element.getAttribute('data-spot')
          const box = element.getBoundingClientRect()
          if (!body.canReach(measureSpot(id), world)) continue
          spots.push(id)
          const middle = window.innerHeight / 2
          if (box.top < middle && box.bottom > middle) central ??= id
        }
        const lookingAt = pointed && spots.includes(pointed) ? pointed : central
        return { spots, lookingAt }
      }

      const think = (world: World) => {
        const { page, lines } = pageRef.current
        const next = decide(
          {
            page,
            hasJustArrived: !greeted.has(page),
            ...look(world),
            idleS: clock - lastInputAt,
            last: action.type,
            visited
          },
          lines
        )
        greeted.add(page)
        if ('spot' in next) visited.add(next.spot)
        perform(next)
        say(null)
      }

      const tick = (time: number) => {
        raf = requestAnimationFrame(tick)
        if (time - last < FRAME_MS - 2) return
        clock += Math.min((time - last) / 1000, 0.25)
        last = time

        const world = readWorld(document.getElementById('footer'))
        if (path !== pageRef.current.path) {
          if (grip) release()
          leave()
          path = pageRef.current.path
          settle(world)
          visited = new Set()
          pointed = null
          body.perform({ type: 'rest' })
          say(null)
          nextAt = clock + 0.8
        }
        const isElsewhere = [...document.querySelectorAll('[data-angel]')].some(
          element => {
            const { top, bottom, height } = element.getBoundingClientRect()
            const seen =
              Math.min(bottom, window.innerHeight) - Math.max(top, NAVBAR_PX)
            return height > 0 && seen > 24
          }
        )
        body.show(!isElsewhere)
        // Their other selves are here: these ones slip through the fingers
        if (isElsewhere && grip) release()
        const { angel, pam, isAway } = body.update(clock, world)
        feet = { angel, pam }
        scale = world.scale

        if (isAway) {
          // Whatever they were up to starts again when they are back
          nextAt = clock + 0.6
          if (saying) say(null)
          if (isAskingRef.current) setSeen(null)
        } else if (answerCall()) {
          // Already listening: the call is answered, no need to greet again
          if (!isAskingRef.current) greet()
        } else if (!isAskingRef.current) {
          if (action.say && body.isInPlace) {
            say(action.say)
            action = { ...action, say: undefined }
          }
          if (action.type === 'sleep' && !saying) say('Zzz…')
          else if (saying && clock > saying.until && action.type !== 'sleep') {
            say(null)
          }
          const isTimeToSleep =
            action.type !== 'sleep' && clock - lastInputAt >= SLEEP_AFTER_S
          if (body.isDone && nextAt === Number.POSITIVE_INFINITY) {
            nextAt = clock + (isTimeToSleep ? 0 : BREATHER_S)
          }
          if (clock >= nextAt) think(world)
        }

        paintAngel(
          frameAt(ANGEL_POSES[angel.pose], clock),
          angel.x,
          angel.y,
          angel.isFacingLeft &&
            angel.pose !== 'front' &&
            angel.pose !== 'blink',
          world.scale,
          angel.sunk
        )
        paintPam(
          frameAt(PAM_POSES[pam.pose], clock),
          pam.x,
          pam.y,
          pam.isFacingLeft,
          world.scale,
          pam.sunk
        )
        const landing = landingRef.current
        if (landing) {
          const line = body.landing
          landing.style.opacity = line ? '1' : '0'
          if (line) {
            landing.style.width = `${line.right - line.left}px`
            landing.style.transform = `translate(${line.left}px, ${Math.round(line.top) - 1}px)`
          }
        }
        if (buttonRef.current) buttonRef.current.disabled = isAway
        const bubble = bubbleRef.current
        if (bubble) {
          const half = bubble.offsetWidth / 2
          const x = Math.min(
            Math.max(angel.x, half + 8),
            world.width - half - 8
          )
          const isSitting = angel.pose === 'work' || angel.pose === 'sleep'
          const head = angel.y - (isSitting ? 46 : 58) * world.scale
          const top = Math.max(head - bubble.offsetHeight - 14, NAVBAR_PX + 8)
          bubble.style.transform = `translate(${Math.round(x - half)}px, ${Math.round(top)}px)`
          bubble.style.setProperty(
            '--tail',
            `${Math.round(angel.x - x + half)}px`
          )
        }
      }

      const notice = () => {
        lastInputAt = clock
        if (action.type !== 'sleep' || isAskingRef.current) return
        // Caught napping
        perform({ type: 'jump' })
        say(null)
      }
      const follow = (event: PointerEvent) => {
        // On his way to Angel, it is still about the last thing he pointed at
        pointed =
          (event.target as Element)
            .closest?.('[data-spot]')
            ?.getAttribute('data-spot') ?? pointed
      }
      /** Somebody calls him: he stops to listen, or goes back to his things */
      const greet = () => {
        if (isAskingRef.current) {
          setSeen(null)
          return
        }
        const world = readWorld(document.getElementById('footer'))
        const { lookingAt } = look(world)
        // What he stands on, what he is showing or what they are looking at
        const line = body.standingOn('angel')
        const under = line && findLines()[Number(line)]?.closest('[data-spot]')
        const spot = 'spot' in action ? action.spot : lookingAt
        setSeen(lookAround(under || (spot ? findSpotElement(spot) : null)))
        say(null)
        perform({ type: 'wave' })
      }
      controlsRef.current = { act: perform, greet }

      const whoIsAt = ({ clientX, clientY }: PointerEvent): Who | null => {
        if (isOver(angelRef.current, clientX, clientY)) return 'angel'
        return isOver(pamRef.current, clientX, clientY) ? 'pam' : null
      }
      const isIn = ({ target }: Event, selector: string) =>
        Boolean((target as Element).closest?.(selector))
      /**
       * They never get in the way: whatever can be used behind them goes first,
       * unless they are on a line because the visitor wanted them there
       */
      const whoAnswers = (event: PointerEvent) => {
        if (isIn(event, FIELD)) return null
        const who = whoIsAt(event)
        const isFree = !isIn(event, USABLE) || (who && body.standingOn(who))
        return isFree ? who : null
      }

      const hold = (event: PointerEvent) => {
        isTheirClick = false
        const { button, pointerId, clientX: x, clientY: y } = event
        if (grip || button !== 0 || !feet || isIn(event, FIELD)) return
        if (bubbleRef.current?.contains(event.target as Node)) return
        const who = whoIsAt(event)
        if (!who) return
        const to = { x: feet[who].x - x, y: feet[who].y - y }
        grip = { who, id: pointerId, from: { x, y }, to, isDragging: false }
      }
      const drag = (event: PointerEvent) => {
        const { style } = document.documentElement
        if (!grip) {
          style.cursor = whoAnswers(event) ? 'grab' : ''
          return
        }
        if (event.pointerId !== grip.id) return
        const { clientX: x, clientY: y } = event
        const { who, from, to } = grip
        if (!grip.isDragging) {
          if (Math.hypot(x - from.x, y - from.y) < DRAG_FROM_PX) return
          grip.isDragging = true
          style.cursor = 'grabbing'
          say(null)
          perform({ type: 'rest' })
        }
        // Never over the navigation
        const { h } = who === 'angel' ? ANGEL_CELL : PAM_CELL
        body.carry(who, x + to.x, Math.max(y + to.y, NAVBAR_PX + h * scale))
      }
      /** Lets them fall, and he has something to say about it */
      const release = () => {
        const { who, isDragging } = grip
        grip = null
        if (!isDragging) return false
        body.letGo()
        document.documentElement.style.cursor = ''
        const lines = pageRef.current.drop[who]
        perform({
          type: 'rest',
          say: lines[Math.floor(Math.random() * lines.length)]
        })
        return true
      }
      const cancel = () => {
        if (grip) release()
      }
      // Dragging them is not selecting text, scrolling or moving a link
      const onlyDrag = (event: Event) => {
        if (grip && event.cancelable) event.preventDefault()
      }
      const swallow = (event: MouseEvent) => {
        if (!isTheirClick) return
        isTheirClick = false
        event.preventDefault()
        event.stopPropagation()
      }
      const press = (event: PointerEvent) => {
        if (grip && event.pointerId === grip.id && release()) {
          isTheirClick = true
          return
        }
        if (bubbleRef.current?.contains(event.target as Node)) return
        const who = whoAnswers(event)
        isTheirClick = who !== null
        if (who === 'pam') body.petPam()
        if (who !== 'angel') {
          // Pressing anywhere else is the end of the conversation
          setSeen(null)
          return
        }
        greet()
      }
      const inputs = [
        'pointermove',
        'pointerdown',
        'scroll',
        'keydown'
      ] as const
      for (const type of inputs) {
        window.addEventListener(type, notice, { passive: true })
      }
      window.addEventListener('pointerover', follow, { passive: true })
      window.addEventListener('pointerdown', hold)
      window.addEventListener('pointermove', drag)
      window.addEventListener('pointerup', press)
      window.addEventListener('pointercancel', cancel)
      window.addEventListener('blur', cancel)
      window.addEventListener('pagehide', leave)
      window.addEventListener('click', swallow, true)
      window.addEventListener('touchmove', onlyDrag, { passive: false })
      window.addEventListener('selectstart', onlyDrag)
      window.addEventListener('dragstart', onlyDrag)
      raf = requestAnimationFrame(tick)

      stop = () => {
        cancelAnimationFrame(raf)
        leave()
        for (const type of inputs) window.removeEventListener(type, notice)
        window.removeEventListener('pointerover', follow)
        window.removeEventListener('pointerdown', hold)
        window.removeEventListener('pointermove', drag)
        window.removeEventListener('pointerup', press)
        window.removeEventListener('pointercancel', cancel)
        window.removeEventListener('blur', cancel)
        window.removeEventListener('pagehide', leave)
        window.removeEventListener('click', swallow, true)
        window.removeEventListener('touchmove', onlyDrag)
        window.removeEventListener('selectstart', onlyDrag)
        window.removeEventListener('dragstart', onlyDrag)
        document.documentElement.style.cursor = ''
      }
    }

    loadSheet()
      .then(sheet => {
        if (!isCancelled) start(sheet)
      })
      .catch(() => {
        // The site works the same without them
      })
    return () => {
      isCancelled = true
      stop()
    }
  }, [])

  // The conversation belongs to the page where it started
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on navigation
  useEffect(() => {
    setSeen(null)
    reset()
  }, [asPath, locale])

  // It goes on if they come back to the same thing
  useEffect(() => {
    if (!seen) return
    const { current: before } = lastSeenRef
    if (before && before.subject !== seen.subject) reset()
    lastSeenRef.current = seen
  }, [seen, reset])

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      w={0}
      h={0}
      zIndex={10}
      pointerEvents="none"
    >
      {/* Where the one being dragged will land */}
      <Box
        ref={landingRef}
        position="absolute"
        top={0}
        left={0}
        h="3px"
        bg="phosphor.400"
        boxShadow="0 0 12px rgba(96, 224, 128, 0.6)"
        opacity={0}
      />
      <Drawing canvasRef={pamRef} cell={PAM_CELL} />
      <Drawing canvasRef={angelRef} cell={ANGEL_CELL}>
        {/* For the keyboard: the pointer goes through, so he never covers a link */}
        <chakra.button
          ref={buttonRef}
          type="button"
          aria-label={t('ask.open')}
          aria-expanded={seen !== null}
          position="absolute"
          insetY={0}
          insetX="15%"
          _focusVisible={{ outline: '2px solid', outlineColor: 'phosphor.300' }}
          onClick={() => controlsRef.current.greet()}
        />
      </Drawing>
      {seen ? (
        <AskBubble
          ref={bubbleRef}
          page={pageRef.current.page}
          seen={seen}
          exchange={exchange}
          ask={ask}
          onClose={() => {
            setSeen(null)
            buttonRef.current?.focus({ preventScroll: true })
          }}
        />
      ) : (
        speech && (
          // Small talk: it only repeats what the page shows
          <Bubble ref={bubbleRef} aria-hidden textAlign="center">
            {speech}
          </Bubble>
        )
      )}
    </Box>
  )
}
