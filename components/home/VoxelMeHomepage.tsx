import { useCallback, useEffect, useRef, useState } from 'react'
import type { WebGLRenderer } from 'three'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createAngelRig } from '../../lib/angel-rig'
import { loadGLTFModel } from '../../lib/model'
import {
  MeContainerHomepage,
  MeSpinnerHomepage
} from './voxel-me-loader-homepage'

// Where the head sits inside the canvas, as a fraction of its height
const HEAD_HEIGHT = 0.18
// Cursor distance from the head that turns it all the way
const LOOK_RANGE_PX = 450

const VoxelMeHomepage = () => {
  const refContainer = useRef<HTMLDivElement | null>(null)
  const [loading, setLoading] = useState(true)
  const refRenderer = useRef<WebGLRenderer | null>(null)

  const handleWindowResize = useCallback(() => {
    const { current: renderer } = refRenderer
    const { current: container } = refContainer
    if (container && renderer) {
      const scW = container.clientWidth
      const scH = container.clientHeight

      renderer.setSize(scW, scH)
    }
  }, [])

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
        setLoading(false)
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
        setLoading(false)
        return
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.setSize(scW, scH)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      container.appendChild(renderer.domElement)
      refRenderer.current = renderer
      const scene = new THREE.Scene()

      const target = new THREE.Vector3(0, -0.2, 0)
      const initialCameraPosition = new THREE.Vector3(0, -0.2, 3.0)

      const aspect = scW / scH
      const scaleH = scH * 0.001 + 0.9
      const scaleW = scaleH * aspect

      const camera = new THREE.OrthographicCamera(
        -scaleW,
        scaleW,
        scaleH,
        -scaleH,
        0.01,
        50000
      )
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

      loadGLTFModel(scene, '/angel-animated.glb', {
        receiveShadow: false,
        castShadow: false
      })
        .then(model => {
          if (disposed) return
          if (!reducedMotion) {
            rig = createAngelRig(model, { autoplay: isTouchDevice })
          }
          req = requestAnimationFrame(animate)
          setLoading(false)
        })
        .catch(() => {
          setLoading(false)
        })

      let req: number | null = null
      let last = 0
      let visible = true

      const animate = (now: number) => {
        req = requestAnimationFrame(animate)

        if (!visible || document.hidden) return

        // Clamp so the pose doesn't jump after the tab was hidden
        const delta = Math.min((now - last) / 1000, 0.1)
        last = now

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
      const onPointerLeave = () => rig?.lookAt(0, 0)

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
        document.documentElement.addEventListener('mouseleave', onPointerLeave)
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

      return () => {
        disposed = true
        if (req !== null) cancelAnimationFrame(req)
        observer.disconnect()
        window.removeEventListener('pointermove', onPointerMove)
        document.documentElement.removeEventListener(
          'mouseleave',
          onPointerLeave
        )
        renderer.domElement.removeEventListener('pointerdown', onPointerDown)
        renderer.domElement.removeEventListener('click', onClick)
        rig?.dispose()
        controls.dispose()
        renderer.domElement.remove()
        renderer.dispose()
      }
    }
  }, [])

  useEffect(() => {
    window.addEventListener('resize', handleWindowResize, false)
    return () => {
      window.removeEventListener('resize', handleWindowResize, false)
    }
  }, [handleWindowResize])

  return (
    <MeContainerHomepage ref={refContainer}>
      {loading && <MeSpinnerHomepage />}
    </MeContainerHomepage>
  )
}

export default VoxelMeHomepage
