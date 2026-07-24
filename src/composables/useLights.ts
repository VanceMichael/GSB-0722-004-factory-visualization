import { shallowRef, type Ref } from 'vue'
import * as THREE from 'three'

/**
 * 场景灯光副作用：环境光、主平行光、半球光的创建与强度调节。
 */
export interface LightsResult {
  ambientLight: Ref<THREE.AmbientLight | null>
  directionalLight: Ref<THREE.DirectionalLight | null>
  hemisphereLight: Ref<THREE.HemisphereLight | null>
  createLights: (
    scene: THREE.Scene,
    intensities: { ambientLightIntensity: number; directionalLightIntensity: number }
  ) => void
  updateAmbientLight: (intensity: number) => void
  updateDirectionalLight: (intensity: number) => void
  dispose: () => void
}

export function useLights(): LightsResult {
  const ambientLight = shallowRef<THREE.AmbientLight | null>(null)
  const directionalLight = shallowRef<THREE.DirectionalLight | null>(null)
  const hemisphereLight = shallowRef<THREE.HemisphereLight | null>(null)

  const createLights = (
    scene: THREE.Scene,
    intensities: { ambientLightIntensity: number; directionalLightIntensity: number }
  ): void => {
    const ambient = new THREE.AmbientLight(0xffffff, intensities.ambientLightIntensity)
    ambient.name = 'ambientLight'
    scene.add(ambient)
    ambientLight.value = ambient

    const directional = new THREE.DirectionalLight(0xffffff, intensities.directionalLightIntensity)
    directional.position.set(20, 30, 20)
    directional.castShadow = true
    directional.name = 'directionalLight'
    scene.add(directional)
    directionalLight.value = directional

    const hemisphere = new THREE.HemisphereLight(0xffffff, 0x16213e, 0.3)
    hemisphere.name = 'hemisphereLight'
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
    ambientLight.value?.dispose()
    directionalLight.value?.dispose()
    hemisphereLight.value?.dispose()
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
