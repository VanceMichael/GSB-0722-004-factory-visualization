import { ref, type Ref, type ShallowRef } from 'vue'
import * as THREE from 'three'
import type { Equipment } from '@/types'

export interface AnimationLoopResult {
  isAnimating: Ref<boolean>
  clock: THREE.Clock
  startAnimation: () => void
  toggleAnimation: () => void
  dispose: () => void
}

type RenderCallback = () => void
type SensorUpdater = (equipment: Equipment) => Equipment

const SENSOR_UPDATE_INTERVAL = 1500

const isMeshStandardMaterial = (
  material: THREE.Material | THREE.Material[]
): material is THREE.MeshStandardMaterial =>
  !Array.isArray(material) && material instanceof THREE.MeshStandardMaterial

const setAlarmPulse = (root: THREE.Object3D, time: number, alarming: boolean): void => {
  const pulse = alarming ? 0.4 + Math.abs(Math.sin(time * 4)) * 0.8 : 0.3
  root.traverse(child => {
    const mesh = child as THREE.Mesh
    if (mesh.isMesh && isMeshStandardMaterial(mesh.material)) {
      if (alarming) {
        mesh.material.emissiveIntensity = pulse
      } else if (mesh.userData?.baseEmissiveIntensity !== undefined) {
        mesh.material.emissiveIntensity = mesh.userData.baseEmissiveIntensity as number
      }
    }
  })
}

const storeBaseEmissive = (root: THREE.Object3D): void => {
  root.traverse(child => {
    const mesh = child as THREE.Mesh
    if (mesh.isMesh && isMeshStandardMaterial(mesh.material)) {
      if (mesh.userData.baseEmissiveIntensity === undefined) {
        mesh.userData.baseEmissiveIntensity = mesh.material.emissiveIntensity
      }
    }
  })
}

const animateMeshes = (equipmentList: readonly Equipment[], elapsed: number): void => {
  for (const equipment of equipmentList) {
    const root = equipment.mesh
    if (!root) continue

    storeBaseEmissive(root)

    root.userData.isAlarming = equipment.isAlarming
    root.userData.status = equipment.status

    const running = equipment.status === 'running'
    const fault = equipment.status === 'fault'
    const alarming = equipment.isAlarming
    const offset = equipment.animationOffset ?? 0

    root.traverse(child => {
      const kind = child.userData?.animatable as string | undefined
      if (!kind) return

      switch (kind) {
        case 'ventFan':
          child.rotation.y = running ? elapsed * 4 + offset : 0
          break
        case 'liquid':
          if (running) {
            child.scale.y = 0.9 + Math.sin(elapsed * 2 + offset) * 0.1
            child.position.y = 1.8
          }
          break
        case 'smoke':
          child.children.forEach(puff => {
            const idx = puff.userData.smokeIndex as number
            const phase = (elapsed * 0.8 + offset + idx * 0.4) % 2
            puff.position.y = phase * 2
            const scale = 0.5 + phase * 1.2
            puff.scale.setScalar(scale)
            const mat = (puff as THREE.Mesh).material as THREE.MeshStandardMaterial
            mat.opacity = Math.max(0, 0.5 - phase * 0.25)
            mat.color.setHex(alarming ? 0x553333 : 0x888888)
            puff.visible = running
          })
          break
        case 'pipeFlow':
          child.children.forEach(ring => {
            const idx = ring.userData.flowIndex as number
            const phase = ((elapsed * 3 + offset + idx * (8 / 6)) % 8) - 4
            ring.position.x = phase
            ring.visible = running
          })
          break
        case 'valveHandle':
          child.rotation.y = running ? elapsed * 1.5 + offset : 0
          break
        case 'piston': {
          const amplitude = fault ? 0.25 : 0.15
          const speed = fault ? 12 : 5
          child.position.z = 0.9 + (running ? Math.sin(elapsed * speed + offset) * amplitude : 0)
          if (fault) {
            child.position.x = Math.sin(elapsed * 20) * 0.05
          } else {
            child.position.x = 0
          }
          break
        }
      }
    })

    setAlarmPulse(root, elapsed + offset, alarming)
  }
}

export function useAnimationLoop(
  renderCallback: RenderCallback,
  equipmentList: ShallowRef<Equipment[]>,
  updateSensorData: SensorUpdater
): AnimationLoopResult {
  const isAnimating = ref(true)
  const clock = new THREE.Clock()

  let rafId: number | null = null
  let lastSensorUpdate = 0

  const tick = (): void => {
    const elapsed = clock.getElapsedTime()

    if (isAnimating.value) {
      if (elapsed - lastSensorUpdate >= SENSOR_UPDATE_INTERVAL / 1000) {
        lastSensorUpdate = elapsed
        for (const equipment of equipmentList.value) {
          updateSensorData(equipment)
        }
      }
      animateMeshes(equipmentList.value, elapsed)
    }

    renderCallback()
    rafId = requestAnimationFrame(tick)
  }

  const startAnimation = (): void => {
    if (rafId !== null) return
    clock.start()
    lastSensorUpdate = clock.getElapsedTime()
    rafId = requestAnimationFrame(tick)
  }

  const toggleAnimation = (): void => {
    isAnimating.value = !isAnimating.value
  }

  const dispose = (): void => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    clock.stop()
  }

  return {
    isAnimating,
    clock,
    startAnimation,
    toggleAnimation,
    dispose
  }
}
