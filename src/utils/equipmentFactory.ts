import * as THREE from 'three'
import type { Equipment, EquipmentStatus } from '@/types'
import { STATUS_COLORS, ALARM_COLOR } from '@/types'

/**
 * 设备网格工厂：把 Equipment 数据转成 Three.js 对象。
 *
 * 设备颜色的唯一来源是 types 里的 STATUS_COLORS / ALARM_COLOR，
 * 报警设备统一用报警色，其余按运行状态取色 —— 与页面既有视觉一致。
 */
export interface EquipmentFactoryResult {
  createEquipment: (equipment: Equipment) => THREE.Object3D
}

/** 依据状态/报警取设备主体颜色。 */
function resolveColor(equipment: Equipment, statusColors: Record<EquipmentStatus, number>): number {
  return equipment.isAlarming ? ALARM_COLOR : statusColors[equipment.status]
}

/** 根据设备类型构建几何体（相对本地原点）。 */
function createGeometryByType(type: Equipment['type']): THREE.BufferGeometry {
  switch (type) {
    case 'workshop':
      return new THREE.BoxGeometry(6, 5, 6)
    case 'tank':
      return new THREE.CylinderGeometry(2.5, 2.5, 6, 32)
    case 'chimney':
      return new THREE.CylinderGeometry(1, 1.4, 12, 24)
    case 'pipe':
      return new THREE.CylinderGeometry(0.4, 0.4, 8, 16)
    case 'valve':
      return new THREE.SphereGeometry(1, 24, 24)
    case 'pump':
      return new THREE.BoxGeometry(2.5, 2, 2.5)
    default:
      return new THREE.BoxGeometry(2, 2, 2)
  }
}

/** 管道默认横放，其余竖直摆放。 */
function applyTypeTransform(mesh: THREE.Mesh, type: Equipment['type']): void {
  if (type === 'pipe') {
    mesh.rotation.z = Math.PI / 2
  }
}

export function createEquipmentFactory(): EquipmentFactoryResult {
  const createEquipment = (equipment: Equipment): THREE.Object3D => {
    const geometry = createGeometryByType(equipment.type)
    const color = resolveColor(equipment, STATUS_COLORS)
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.6,
      metalness: 0.4,
      emissive: new THREE.Color(color),
      emissiveIntensity: equipment.isAlarming ? 0.4 : 0.1
    })

    const mesh = new THREE.Mesh(geometry, material)
    applyTypeTransform(mesh, equipment.type)

    // 几何体本地原点在中心，抬高半个高度让底部贴合地面。
    geometry.computeBoundingBox()
    const box = geometry.boundingBox
    const halfHeight = box ? (box.max.y - box.min.y) / 2 : 0

    mesh.position.copy(equipment.position)
    mesh.position.y += equipment.type === 'pipe' ? 1 : halfHeight

    if (equipment.rotation) {
      mesh.rotation.copy(equipment.rotation)
      applyTypeTransform(mesh, equipment.type)
    }
    if (equipment.scale) {
      mesh.scale.copy(equipment.scale)
    }

    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.name = equipment.id
    // 反查用：把设备 id 挂到网格，供点击拾取时定位。
    mesh.userData.equipmentId = equipment.id

    equipment.originalMaterial = material
    return mesh
  }

  return { createEquipment }
}
