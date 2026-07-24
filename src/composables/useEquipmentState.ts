import { ref, computed } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import * as THREE from 'three'
import type { Equipment, ResourceDisposable } from '@/types'
import { factoryEquipment, updateEquipmentSensorData } from '@/data/mockData'
import { evaluateEquipmentAlarm } from './useAlarmRules'

export interface EquipmentStateResult extends ResourceDisposable {
  equipmentList: Ref<Equipment[]>
  selectedEquipment: Ref<Equipment | null>
  alarmEquipment: ComputedRef<Equipment[]>
  selectEquipment: (equipment: Equipment | null) => void
  getEquipmentByMesh: (mesh: THREE.Object3D) => Equipment | null
  updateAllSensorData: () => void
}

export function useEquipmentState(): EquipmentStateResult {
  const equipmentList = ref<Equipment[]>(
    factoryEquipment.map(eq => ({
      ...eq,
      position: eq.position.clone(),
      rotation: eq.rotation?.clone(),
      scale: eq.scale?.clone(),
      sensorData: { ...eq.sensorData },
    }))
  )

  const selectedEquipment = ref<Equipment | null>(null)

  const alarmEquipment = computed<Equipment[]>(() =>
    equipmentList.value.filter(eq => eq.isAlarming)
  )

  const selectEquipment = (equipment: Equipment | null): void => {
    selectedEquipment.value = equipment
  }

  const getEquipmentByMesh = (mesh: THREE.Object3D): Equipment | null => {
    let current: THREE.Object3D | null = mesh
    while (current) {
      const found = equipmentList.value.find(eq => eq.mesh === current)
      if (found) return found
      current = current.parent
    }
    return null
  }

  const updateAllSensorData = (): void => {
    equipmentList.value = equipmentList.value.map(eq => {
      if (eq.status === 'stopped') return eq
      const updated = updateEquipmentSensorData(eq)
      updated.isAlarming = evaluateEquipmentAlarm(updated)
      return updated
    })
  }

  const dispose = (): void => {
    equipmentList.value.forEach(eq => {
      eq.mesh = undefined
      eq.originalMaterial = undefined
    })
    selectedEquipment.value = null
  }

  return {
    equipmentList,
    selectedEquipment,
    alarmEquipment,
    selectEquipment,
    getEquipmentByMesh,
    updateAllSensorData,
    dispose,
  }
}
