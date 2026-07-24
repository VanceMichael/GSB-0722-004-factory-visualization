import { ref, onUnmounted, type Ref } from 'vue'
import * as THREE from 'three'
import type { Equipment } from '@/types'

/**
 * 动画循环副作用：每帧渲染 + 设备网格动画 + 定时刷新传感器数据。
 * 与展示状态解耦，只通过回调把「该重绘」「该刷新数据」通知出去。
 */
export interface AnimationLoopResult {
  isAnimating: Ref<boolean>
  startAnimation: () => void
  stopAnimation: () => void
  toggleAnimation: () => void
  dispose: () => void
}

/** 传感器数据刷新间隔（秒）。 */
const SENSOR_REFRESH_INTERVAL = 2

export function useAnimationLoop(
  renderCallback: () => void,
  equipmentList: Ref<Equipment[]>,
  refreshSensorData: (equipment: Equipment) => void
): AnimationLoopResult {
  const isAnimating = ref<boolean>(true)
  const clock = new THREE.Clock()
  let animationId: number | null = null
  let sensorTimer = 0

  /** 设备网格动画：管道流动感 + 报警脉冲，仅在播放时生效。 */
  const animateEquipment = (elapsed: number): void => {
    equipmentList.value.forEach(equipment => {
      const mesh = equipment.mesh
      if (!mesh) return

      if (equipment.type === 'pipe') {
        const offset = equipment.animationOffset ?? 0
        const material = mesh instanceof THREE.Mesh ? mesh.material : null
        if (material && !Array.isArray(material) && 'emissiveIntensity' in material) {
          ;(material as THREE.MeshStandardMaterial).emissiveIntensity =
            0.1 + 0.1 * (0.5 + 0.5 * Math.sin(elapsed * 3 + offset * Math.PI * 2))
        }
      }

      if (equipment.isAlarming) {
        const material = mesh instanceof THREE.Mesh ? mesh.material : null
        if (material && !Array.isArray(material) && 'emissiveIntensity' in material) {
          ;(material as THREE.MeshStandardMaterial).emissiveIntensity =
            0.3 + 0.4 * (0.5 + 0.5 * Math.sin(elapsed * 6))
        }
      }
    })
  }

  const tick = (): void => {
    animationId = requestAnimationFrame(tick)
    const delta = clock.getDelta()
    const elapsed = clock.getElapsedTime()

    if (isAnimating.value) {
      animateEquipment(elapsed)

      sensorTimer += delta
      if (sensorTimer >= SENSOR_REFRESH_INTERVAL) {
        sensorTimer = 0
        equipmentList.value.forEach(equipment => refreshSensorData(equipment))
      }
    }

    renderCallback()
  }

  const startAnimation = (): void => {
    if (animationId !== null) return
    clock.start()
    tick()
  }

  const stopAnimation = (): void => {
    if (animationId !== null) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
  }

  const toggleAnimation = (): void => {
    isAnimating.value = !isAnimating.value
  }

  const dispose = (): void => {
    stopAnimation()
  }

  onUnmounted(dispose)

  return {
    isAnimating,
    startAnimation,
    stopAnimation,
    toggleAnimation,
    dispose
  }
}
