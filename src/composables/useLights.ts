import { shallowRef, type ShallowRef } from 'vue'
import * as THREE from 'three'

export interface LightsCreateOptions {
  ambientLightIntensity: number
  directionalLightIntensity: number
}

export interface LightsResult {
  ambientLight: ShallowRef<THREE.AmbientLight | null>
  directionalLight: ShallowRef<THREE.DirectionalLight | null>
  hemisphereLight: ShallowRef<THREE.HemisphereLight | null>
  createLights: (scene: THREE.Scene, options: LightsCreateOptions) => void
  updateAmbientLight: (intensity: number) => void
  updateDirectionalLight: (intensity: number) => void
  dispose: () => void
}

export function useLights(): LightsResult {
  const ambientLight = shallowRef<THREE.AmbientLight | null>(null)
  const directionalLight = shallowRef<THREE.DirectionalLight | null>(null)
  const hemisphereLight = shallowRef<THREE.HemisphereLight | null>(null)

  const createLights = (scene: THREE.Scene, options: LightsCreateOptions): void => {
    const ambient = new THREE.AmbientLight(0xffffff, options.ambientLightIntensity)
    scene.add(ambient)
    ambientLight.value = ambient

    const directional = new THREE.DirectionalLight(0xffffff, options.directionalLightIntensity)
    directional.position.set(20, 30, 20)
    directional.castShadow = true
    directional.shadow.mapSize.width = 2048
    directional.shadow.mapSize.height = 2048
    directional.shadow.camera.near = 0.5
    directional.shadow.camera.far = 100
    directional.shadow.camera.left = -40
    directional.shadow.camera.right = 40
    directional.shadow.camera.top = 40
    directional.shadow.camera.bottom = -40
    scene.add(directional)
    directionalLight.value = directional

    const hemisphere = new THREE.HemisphereLight(0x88aaff, 0x222244, 0.3)
    scene.add(hemisphere)
    hemisphereLight.value = hemisphere
  }

  const updateAmbientLight = (intensity: number): void => {
    if (ambientLight.value) {
      ambientLight.value.intensity = intensity
    }
  }

  const updateDirectionalLight = (intensity: number): void => {
    if (directionalLight.value) {
      directionalLight.value.intensity = intensity
    }
  }

  const dispose = (): void => {
    ambientLight.value = null
    directionalLight.value = null
    hemisphereLight.value = null
  }

  return {
    ambientLight,
    directionalLight,
    hemisphereLight,
    createLights,
    updateAmbientLight,
    updateDirectionalLight,
    dispose
  }
}
