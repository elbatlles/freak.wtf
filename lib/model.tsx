import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export function loadGLTFModel(
  scene,
  glbPath,
  options = { receiveShadow: true, castShadow: true }
) {
  const { receiveShadow, castShadow } = options
  return new Promise<THREE.Group>((resolve, reject) => {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)

    loader.load(
      glbPath,
      gltf => {
        const obj = gltf.scene
        obj.name = 'angel'
        obj.animations = gltf.animations
        obj.position.y = 0
        obj.position.x = 0
        obj.receiveShadow = receiveShadow
        obj.castShadow = castShadow
        scene.add(obj)

        obj.traverse(child => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = castShadow
            child.receiveShadow = receiveShadow

            // The file asks for no mipmaps, which makes a detailed texture
            // shimmer when it's drawn smaller than its size
            const { map } = (child as THREE.Mesh)
              .material as THREE.MeshBasicMaterial
            if (map) {
              map.minFilter = THREE.LinearMipmapLinearFilter
              map.generateMipmaps = true
              map.anisotropy = 8
              map.needsUpdate = true
            }
          }
        })
        resolve(obj)
      },
      undefined,
      error => {
        reject(error)
      }
    )
  })
}
