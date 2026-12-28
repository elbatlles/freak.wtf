import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createAngelRig } from '../../lib/angel-rig'
import { loadGLTFModel } from '../../lib/model'

// Where the head sits inside the canvas, as a fraction of its height
const HEAD_HEIGHT = 0.31
// Cursor distance from the head that turns it all the way
const LOOK_RANGE_PX = 450
// After a drag, wait this long and turn back to face the visitor
const RETURN_DELAY_SECONDS = 1.5
const RETURN_SPEED = 3

// Air above the head, as a fraction of the model's height. The feet touch the
// bottom edge of the canvas, like they do in the poster image.
const HEADROOM = 0.35

interface VoxelMeHomepageProps {
  /** Called once the model is on screen, to take the poster away */
  onReady: () => void
}

const VoxelMeHomepage = ({ onReady }: VoxelMeHomepageProps) => {
  const refContainer = useRef<HTMLDivElement | null>(null)
  const refOnReady = useRef(onReady)
  refOnReady.current = onReady

  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    const { current: container } = refContainer
    if (container) {
      const scW = container.clientWidth
      const scH = container.clientHeight

      const testCanvas = document.createElement('canvas')
      const testCtx =
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl')
      if (!testCtx) {
        return
      }

      let renderer: THREE.WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'low-power'
        })
      } catch {
        return
      }
      // At least 2x, or the silhouette looks jagged on standard screens
      renderer.setPixelRatio(2)
      renderer.setSize(scW, scH)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      container.appendChild(renderer.domElement)
      const scene = new THREE.Scene()

      const target = new THREE.Vector3(0, -0.2, 0)
      const initialCameraPosition = new THREE.Vector3(0, -0.2, 3.0)

      const camera = new THREE.OrthographicCamera()
      camera.near = 0.01
      camera.far = 50000
      let halfHeight = 1

      const fit = () => {
        const { clientWidth, clientHeight } = container
        if (!clientWidth || !clientHeight) return
        renderer.setSize(clientWidth, clientHeight)
        const halfWidth = (halfHeight * clientWidth) / clientHeight
        camera.left = -halfWidth
        camera.right = halfWidth
        camera.top = halfHeight
        camera.bottom = -halfHeight
        camera.updateProjectionMatrix()
      }
      camera.position.copy(initialCameraPosition)
      camera.lookAt(target)

      const ambientLight = new THREE.AmbientLight(0xcccccc, Math.PI)
      scene.add(ambientLight)

      const isTouchDevice =
        'ontouchstart' in window || navigator.maxTouchPoints > 0

      const controls = new OrbitControls(camera, renderer.domElement)
      controls.target = target
      controls.enableZoom = false
      controls.minPolarAngle = Math.PI / 2.5
      controls.maxPolarAngle = Math.PI / 1.5

      if (isTouchDevice) {
        controls.enabled = false
        renderer.domElement.style.pointerEvents = 'none'
      }

      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches

      let rig: ReturnType<typeof createAngelRig> | null = null
      let disposed = false

      loadGLTFModel(scene, '/angel-rigged.glb', {
        receiveShadow: false,
        castShadow: false
      })
        .then(model => {
          if (disposed) return
          if (!reducedMotion) {
            rig = createAngelRig(model)
          }

          const box = new THREE.Box3().setFromObject(model)
          const height = box.max.y - box.min.y
          halfHeight = (height * (1 + HEADROOM)) / 2
          target.y = box.min.y + halfHeight
          camera.position.set(0, target.y, 3)
          camera.lookAt(target)
          fit()

          req = requestAnimationFrame(now => {
            animate(now)
            refOnReady.current()
          })
        })
        // The poster stays in place if the model can't load
        .catch(() => {})

      let req: number | null = null
      let last = 0
      let visible = true

      // Left turned away, the head can't reach the cursor and looks frozen
      let dragging = false
      let sinceDrag = 0
      const orbit = new THREE.Spherical()
      const offset = new THREE.Vector3()
      controls.addEventListener('start', () => {
        dragging = true
      })
      controls.addEventListener('end', () => {
        dragging = false
        sinceDrag = 0
      })

      const animate = (now: number) => {
        req = requestAnimationFrame(animate)

        if (!visible || document.hidden) return

        // Clamp so the pose doesn't jump after the tab was hidden
        const delta = Math.min((now - last) / 1000, 0.1)
        last = now

        sinceDrag += delta
        if (!dragging && sinceDrag > RETURN_DELAY_SECONDS) {
          orbit.setFromVector3(offset.subVectors(camera.position, target))
          orbit.theta = THREE.MathUtils.damp(
            orbit.theta,
            0,
            RETURN_SPEED,
            delta
          )
          orbit.phi = THREE.MathUtils.damp(
            orbit.phi,
            Math.PI / 2,
            RETURN_SPEED,
            delta
          )
          camera.position.setFromSpherical(orbit).add(target)
        }
        controls.update()
        rig?.update(delta, controls.getAzimuthalAngle())
        renderer.render(scene, camera)
      }

      // The head follows the cursor anywhere on the page, not just over the canvas
      const onPointerMove = (event: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect()
        const headY = rect.top + rect.height * HEAD_HEIGHT
        rig?.lookAt(
          (event.clientX - (rect.left + rect.width / 2)) / LOOK_RANGE_PX,
          (event.clientY - headY) / LOOK_RANGE_PX
        )
      }

      // Nod on click, but not at the end of a drag
      let downX = 0
      let downY = 0
      const onPointerDown = (event: PointerEvent) => {
        downX = event.clientX
        downY = event.clientY
      }
      const onClick = (event: MouseEvent) => {
        if (Math.hypot(event.clientX - downX, event.clientY - downY) < 5) {
          rig?.nod()
        }
      }

      if (!isTouchDevice) {
        window.addEventListener('pointermove', onPointerMove, { passive: true })
        renderer.domElement.addEventListener('pointerdown', onPointerDown)
        renderer.domElement.addEventListener('click', onClick)
      }

      const observer = new IntersectionObserver(
        entries => {
          visible = entries[0]?.isIntersecting ?? true
        },
        { threshold: 0 }
      )
      observer.observe(container)

      const resizeObserver = new ResizeObserver(fit)
      resizeObserver.observe(container)

      return () => {
        disposed = true
        if (req !== null) cancelAnimationFrame(req)
        observer.disconnect()
        resizeObserver.disconnect()
        window.removeEventListener('pointermove', onPointerMove)
        renderer.domElement.removeEventListener('pointerdown', onPointerDown)
        renderer.domElement.removeEventListener('click', onClick)
        rig?.dispose()
        controls.dispose()
        renderer.domElement.remove()
        renderer.dispose()
      }
    }
  }, [])

  return <div ref={refContainer} style={{ width: '100%', height: '100%' }} />
}

export default VoxelMeHomepage
