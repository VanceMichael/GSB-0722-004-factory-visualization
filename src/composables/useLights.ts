import * as THREE from 'three'
import type { ResourceDisposable } from '@/types'

export interface LightsConfig {
  ambientLightIntensity: number
  directionalLightIntensity: number
}

export interface LightsResult extends ResourceDisposable {
  ambientLight: THREE.AmbientLight | null
  directionalLight: THREE.DirectionalLight | null
  hemisphereLight: THREE.HemisphereLight | null
  createLights: (scene: THREE.Scene, config: LightsConfig) => void
  updateAmbientLight: (intensity: number) => void
  updateDirectionalLight: (intensity: number) => void
}

export function useLights(): LightsResult {
  let ambientLight: THREE.AmbientLight | null = null
  let directionalLight: THREE.DirectionalLight | null = null
  let hemisphereLight: THREE.HemisphereLight | null = null

  const createLights = (scene: THREE.Scene, config: LightsConfig): void => {
    ambientLight = new THREE.AmbientLight(0xffffff, config.ambientLightIntensity)
    scene.add(ambientLight)

    directionalLight = new THREE.DirectionalLight(0xffffff, config.directionalLightIntensity)
    directionalLight.position.set(20, 30, 20)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048
    directionalLight.shadow.mapSize.height = 2048
    directionalLight.shadow.camera.near = 0.5
    directionalLight.shadow.camera.far = 100
    directionalLight.shadow.camera.left = -30
    directionalLight.shadow.camera.right = 30
    directionalLight.shadow.camera.top = 30
    directionalLight.shadow.camera.bottom = -30
    scene.add(directionalLight)

    hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x444444, 0.3)
    scene.add(hemisphereLight)
  }

  const updateAmbientLight = (intensity: number): void => {
    if (ambientLight) {
      ambientLight.intensity = intensity
    }
  }

  const updateDirectionalLight = (intensity: number): void => {
    if (directionalLight) {
      directionalLight.intensity = intensity
    }
  }

  const dispose = (): void => {
    ambientLight?.dispose()
    directionalLight?.dispose()
    hemisphereLight?.dispose()
    ambientLight = null
    directionalLight = null
    hemisphereLight = null
  }

  return {
    ambientLight,
    directionalLight,
    hemisphereLight,
    createLights,
    updateAmbientLight,
    updateDirectionalLight,
    dispose,
  }
}
