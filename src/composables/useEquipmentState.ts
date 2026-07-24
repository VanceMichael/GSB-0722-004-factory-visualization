import { ref, shallowRef, computed, type ComputedRef, type Ref, type ShallowRef } from 'vue'
import * as THREE from 'three'
import type { Equipment } from '@/types'
import { factoryEquipment, generateSensorData } from '@/data/mockData'
import { evaluateAlarm } from '@/utils/alarmRules'

export interface EquipmentStateResult {
  equipmentList: ShallowRef<Equipment[]>
  selectedEquipment: Ref<Equipment | null>
  alarmEquipment: ComputedRef<Equipment[]>
  selectEquipment: (equipment: Equipment | null) => void
  getEquipmentByMesh: (object: THREE.Object3D) => Equipment | null
  updateEquipmentSensorData: (equipment: Equipment) => Equipment
  dispose: () => void
}

const applyAlarmState = (equipment: Equipment): Equipment => {
  const evaluation = evaluateAlarm(equipment)
  if (evaluation.isAlarming === equipment.isAlarming) {
    return equipment
  }
  return { ...equipment, isAlarming: evaluation.isAlarming }
}

const buildInitialList = (): Equipment[] =>
  factoryEquipment.map(eq => applyAlarmState({ ...eq }))

export function useEquipmentState(): EquipmentStateResult {
  const equipmentList = shallowRef<Equipment[]>(buildInitialList())
  const selectedEquipment = ref<Equipment | null>(null)

  const alarmEquipment = computed<Equipment[]>(() =>
    equipmentList.value.filter(eq => eq.isAlarming)
  )

  const selectEquipment = (equipment: Equipment | null): void => {
    if (equipment === null) {
      selectedEquipment.value = null
      return
    }
    const live = equipmentList.value.find(eq => eq.id === equipment.id)
    selectedEquipment.value = live ?? equipment
  }

  const getEquipmentByMesh = (object: THREE.Object3D): Equipment | null => {
    let current: THREE.Object3D | null = object
    while (current) {
      const id = current.userData?.equipmentId
      if (typeof id === 'string') {
        return equipmentList.value.find(eq => eq.id === id) ?? null
      }
      current = current.parent
    }
    return null
  }

  const updateEquipmentSensorData = (equipment: Equipment): Equipment => {
    const updated: Equipment = {
      ...equipment,
      sensorData: generateSensorData(equipment.status)
    }
    const withAlarm = applyAlarmState(updated)
    const index = equipmentList.value.findIndex(eq => eq.id === equipment.id)
    if (index !== -1) {
      const nextList = equipmentList.value.slice()
      nextList[index] = withAlarm
      equipmentList.value = nextList
    }
    return withAlarm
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
    updateEquipmentSensorData,
    dispose
  }
}
