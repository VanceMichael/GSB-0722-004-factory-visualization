import { ref } from 'vue'
import type { Ref } from 'vue'
import * as THREE from 'three'
import type { Equipment, ResourceDisposable } from '@/types'
import { ALARM_COLOR, STATUS_COLORS } from '@/types'
import { updateEquipmentMeshColor } from '@/utils/equipmentFactory'

export interface AnimationLoopResult extends ResourceDisposable {
  isAnimating: Ref<boolean>
  startAnimation: () => void
  toggleAnimation: () => void
}

const SENSOR_UPDATE_INTERVAL = 2000
const ALARM_BLINK_SPEED = 4
const PIPE_FLOW_SPEED = 2
const PUMP_VIBRATE_SPEED = 8
const PUMP_VIBRATE_AMOUNT = 0.05

export function useAnimationLoop(
  renderCallback: () => void,
  equipmentList: Ref<Equipment[]>,
  updateSensorData: () => void
): AnimationLoopResult {
  const isAnimating = ref(true)
  let animationFrameId: number | null = null
  let lastSensorUpdate = 0
  let clockTime = 0

  const animateEquipmentVisuals = (delta: number): void => {
    clockTime += delta
    for (const equipment of equipmentList.value) {
      if (!equipment.mesh) continue

      if (equipment.type === 'pipe' && equipment.status === 'running') {
        const offset = (clockTime * PIPE_FLOW_SPEED + (equipment.animationOffset ?? 0)) % 1
        equipment.mesh.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material as THREE.MeshStandardMaterial
            if (mat.emissive) {
              const intensity = 0.1 + 0.15 * Math.sin(offset * Math.PI * 2)
              mat.emissiveIntensity = intensity
            }
          }
        })
      }

      if (equipment.type === 'pump' && equipment.status === 'running') {
        const vibrate = Math.sin(clockTime * PUMP_VIBRATE_SPEED) * PUMP_VIBRATE_AMOUNT
        equipment.mesh.position.x = equipment.position.x + vibrate
      } else if (equipment.type === 'pump') {
        equipment.mesh.position.copy(equipment.position)
      }

      if (equipment.status === 'fault') {
        const pulse = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(clockTime * ALARM_BLINK_SPEED))
        equipment.mesh.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material as THREE.MeshStandardMaterial
            if (mat.emissive && mat.emissive.getHex() === ALARM_COLOR) {
              mat.emissiveIntensity = pulse * 0.5
            }
          }
        })
      } else if (equipment.type !== 'pipe') {
        equipment.mesh.traverse((child: THREE.Object3D) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material as THREE.MeshStandardMaterial
            if (mat.emissiveIntensity !== 0.1) {
              mat.emissiveIntensity = 0.1
            }
          }
        })
      }
    }
  }

  const tick = (): void => {
    const now = performance.now()
    const delta = 1 / 60

    if (isAnimating.value) {
      if (now - lastSensorUpdate > SENSOR_UPDATE_INTERVAL) {
        updateSensorData()
        lastSensorUpdate = now

        for (const equipment of equipmentList.value) {
          updateEquipmentMeshColor(equipment, STATUS_COLORS)
        }
      }

      animateEquipmentVisuals(delta)
    }

    renderCallback()
    animationFrameId = requestAnimationFrame(tick)
  }

  const startAnimation = (): void => {
    if (animationFrameId !== null) return
    lastSensorUpdate = performance.now()
    animationFrameId = requestAnimationFrame(tick)
  }

  const toggleAnimation = (): void => {
    isAnimating.value = !isAnimating.value
  }

  const dispose = (): void => {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId)
      animationFrameId = null
    }
  }

  return {
    isAnimating,
    startAnimation,
    toggleAnimation,
    dispose,
  }
}
