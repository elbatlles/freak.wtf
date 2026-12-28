import * as THREE from 'three'

// Beyond this the neck of the scanned mesh starts to stretch
const MAX_YAW = THREE.MathUtils.degToRad(28)
const MAX_PITCH = THREE.MathUtils.degToRad(12)
// The scan was taken looking up and to one side; these face it to the viewer
const LEVEL_YAW = THREE.MathUtils.degToRad(12)
const LEVEL_PITCH = THREE.MathUtils.degToRad(8)
// Share of the head's turn that the torso follows
const CHEST_FOLLOW = 0.35
// The whole body turns too, or the movement is too small to notice
const BODY_YAW = THREE.MathUtils.degToRad(25)
const SWAY = THREE.MathUtils.degToRad(2.5)
const LOOK_SPEED = 5
const BODY_SPEED = 2.5
// With no input for this long, it looks around and nods by itself
const IDLE_SECONDS = 3
const IDLE_NOD_SECONDS = 9

/**
 * Drives the skeleton of angel-animated.glb: a looping idle, a nod on demand
 * and a head that turns towards a target.
 */
export function createAngelRig(model: THREE.Group) {
  const head = model.getObjectByName('head')
  const chest = model.getObjectByName('chest')
  const idleClip = THREE.AnimationClip.findByName(model.animations, 'idle')
  const nodClip = THREE.AnimationClip.findByName(model.animations, 'nod')
  if (!head || !chest || !idleClip || !nodClip) {
    throw new Error('The model is missing its rig or animations')
  }

  const mixer = new THREE.AnimationMixer(model)
  mixer.clipAction(idleClip).play()

  // Additive, so the nod plays on top of the idle and the head turn
  const nodAction = mixer.clipAction(
    THREE.AnimationUtils.makeClipAdditive(nodClip.clone())
  )
  nodAction.setLoop(THREE.LoopOnce, 1)

  const target = { x: 0, y: 0 }
  let yaw = LEVEL_YAW
  let pitch = LEVEL_PITCH
  let time = 0
  let sinceInput = IDLE_SECONDS
  let nextNod = IDLE_NOD_SECONDS

  const headBase = head.quaternion.clone()
  const chestBase = chest.quaternion.clone()
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const turn = new THREE.Quaternion()

  const nod = () => {
    if (!nodAction.isRunning()) nodAction.reset().play()
  }

  return {
    nod,
    /** Both axes go from -1 to 1: right and down are positive */
    lookAt(x: number, y: number) {
      sinceInput = 0
      target.x = THREE.MathUtils.clamp(x, -1, 1)
      target.y = THREE.MathUtils.clamp(y, -1, 1)
    },
    /** `azimuth` is the camera's angle around the model, in radians */
    update(delta: number, azimuth = 0) {
      time += delta
      sinceInput += delta
      if (sinceInput > IDLE_SECONDS) {
        target.x = Math.sin(time * 0.8) * 0.8
        target.y = Math.sin(time * 0.5) * 0.3
        if (time > nextNod) {
          nextNod = time + IDLE_NOD_SECONDS
          nod()
        }
      }

      // The mixer skips bones whose value didn't change, so drop last frame's
      // turn first or it would pile up
      head.quaternion.copy(headBase)
      chest.quaternion.copy(chestBase)
      mixer.update(delta)
      headBase.copy(head.quaternion)
      chestBase.copy(chest.quaternion)

      const targetYaw = THREE.MathUtils.clamp(
        LEVEL_YAW + target.x * MAX_YAW + azimuth,
        -MAX_YAW,
        MAX_YAW
      )
      const targetPitch = LEVEL_PITCH + target.y * MAX_PITCH
      yaw = THREE.MathUtils.damp(yaw, targetYaw, LOOK_SPEED, delta)
      pitch = THREE.MathUtils.damp(pitch, targetPitch, LOOK_SPEED, delta)

      model.rotation.y = THREE.MathUtils.damp(
        model.rotation.y,
        target.x * BODY_YAW,
        BODY_SPEED,
        delta
      )

      chest.quaternion.multiply(
        turn.setFromEuler(
          euler.set(0, yaw * CHEST_FOLLOW, Math.sin(time * 1.3) * SWAY)
        )
      )
      head.quaternion.multiply(
        turn.setFromEuler(euler.set(pitch, yaw * (1 - CHEST_FOLLOW), 0))
      )
    },
    dispose() {
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
    }
  }
}
