import { ref, computed, type Ref, type ComputedRef } from 'vue'
import * as THREE from 'three'
import type { Equipment } from '@/types'
import { factoryEquipment, updateEquipmentSensorData } from '@/data/mockData'
import { isEquipmentAlarming } from '@/domain/alarmRules'

/**
 * 设备展示状态：设备列表、当前选中、报警列表。
 *
 * 纯展示状态层，不含 Three.js 副作用。
 * 「哪些设备算报警」交给 alarmRules 领域模块判定，这里不自己算阈值。
 */
export interface EquipmentStateResult {
  equipmentList: Ref<Equipment[]>
  selectedEquipment: Ref<Equipment | null>
  alarmEquipment: ComputedRef<Equipment[]>
  selectEquipment: (equipment: Equipment | null) => void
  getEquipmentByMesh: (object: THREE.Object3D) => Equipment | undefined
  updateEquipmentSensorData: (equipment: Equipment) => void
  dispose: () => void
}

export function useEquipmentState(): EquipmentStateResult {
  const equipmentList = ref<Equipment[]>(factoryEquipment)
  const selectedEquipment = ref<Equipment | null>(null)

  const alarmEquipment = computed<Equipment[]>(() =>
    equipmentList.value.filter(isEquipmentAlarming)
  )

  const selectEquipment = (equipment: Equipment | null): void => {
    selectedEquipment.value = equipment
  }

  /**
   * 从被射线击中的对象反查设备：
   * 优先用挂在 userData 上的 equipmentId，找不到再沿父链按 mesh 引用匹配。
   */
  const getEquipmentByMesh = (object: THREE.Object3D): Equipment | undefined => {
    let current: THREE.Object3D | null = object
    while (current) {
      const id = current.userData?.equipmentId
      if (typeof id === 'string') {
        const matched = equipmentList.value.find(eq => eq.id === id)
        if (matched) return matched
      }
      const byMesh = equipmentList.value.find(eq => eq.mesh === current)
      if (byMesh) return byMesh
      current = current.parent
    }
    return undefined
  }

  /**
   * 刷新单个设备的传感器数据（原地更新，保持数组引用/网格绑定不变）。
   * 若正被选中，同步刷新选中引用，让详情面板拿到最新读数。
   */
  const refreshEquipmentSensorData = (equipment: Equipment): void => {
    const next = updateEquipmentSensorData(equipment)
    equipment.sensorData = next.sensorData
    if (selectedEquipment.value?.id === equipment.id) {
      selectedEquipment.value = { ...selectedEquipment.value, sensorData: next.sensorData }
    }
  }

  const dispose = (): void => {
    selectedEquipment.value = null
  }

  return {
    equipmentList,
    selectedEquipment,
    alarmEquipment,
    selectEquipment,
    getEquipmentByMesh,
    updateEquipmentSensorData: refreshEquipmentSensorData,
    dispose
  }
}
