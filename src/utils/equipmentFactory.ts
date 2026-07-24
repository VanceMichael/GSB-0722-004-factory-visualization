import * as THREE from 'three'
import type { Equipment, EquipmentStatus, EquipmentCreator } from '@/types'
import { STATUS_COLORS, ALARM_COLOR } from '@/types'

export interface EquipmentFactoryResult {
  createEquipment: EquipmentCreator
}

function makeStatusMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.3,
    roughness: 0.7,
    emissive: color,
    emissiveIntensity: 0.1,
  })
}

function createLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = 256
  canvas.height = 64
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
  ctx.fillRect(0, 0, 256, 64)
  ctx.font = 'bold 24px sans-serif'
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 32)

  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(4, 1, 1)
  return sprite
}

function setMaterialColor(material: THREE.Material | THREE.Material[], color: number): void {
  const mats = Array.isArray(material) ? material : [material]
  mats.forEach(m => {
    if (m instanceof THREE.MeshStandardMaterial) {
      m.color.setHex(color)
      m.emissive.setHex(color)
      m.emissiveIntensity = 0.1
    }
  })
}

function buildWorkshop(eq: Equipment, statusColor: number): THREE.Group {
  const group = new THREE.Group()
  group.userData.equipmentId = eq.id

  const baseGeom = new THREE.BoxGeometry(6, 3, 6)
  const base = new THREE.Mesh(baseGeom, makeStatusMaterial(statusColor))
  base.position.y = 1.5
  base.castShadow = true
  base.receiveShadow = true
  group.add(base)

  const roofGeom = new THREE.ConeGeometry(5, 2, 4)
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.3, roughness: 0.7 })
  const roof = new THREE.Mesh(roofGeom, roofMat)
  roof.position.y = 4
  roof.rotation.y = Math.PI / 4
  roof.castShadow = true
  group.add(roof)

  const label = createLabelSprite(eq.name)
  label.position.set(0, 5.5, 0)
  group.add(label)

  return group
}

function buildTank(eq: Equipment, statusColor: number): THREE.Group {
  const group = new THREE.Group()
  group.userData.equipmentId = eq.id

  const bodyGeom = new THREE.CylinderGeometry(2, 2, 5, 32)
  const body = new THREE.Mesh(bodyGeom, makeStatusMaterial(statusColor))
  body.position.y = 2.5
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const topGeom = new THREE.SphereGeometry(2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)
  const topMat = new THREE.MeshStandardMaterial({ color: 0x6a7a8a, metalness: 0.3, roughness: 0.7 })
  const top = new THREE.Mesh(topGeom, topMat)
  top.position.y = 5
  top.castShadow = true
  group.add(top)

  const label = createLabelSprite(eq.name)
  label.position.set(0, 7, 0)
  group.add(label)

  return group
}

function buildChimney(eq: Equipment, statusColor: number): THREE.Group {
  const group = new THREE.Group()
  group.userData.equipmentId = eq.id

  const bodyGeom = new THREE.CylinderGeometry(0.6, 0.8, 8, 16)
  const body = new THREE.Mesh(bodyGeom, makeStatusMaterial(statusColor))
  body.position.y = 4
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const capGeom = new THREE.CylinderGeometry(0.5, 0.5, 0.5, 16)
  const capMat = new THREE.MeshStandardMaterial({ color: 0x5a6a7a, metalness: 0.3, roughness: 0.7 })
  const cap = new THREE.Mesh(capGeom, capMat)
  cap.position.y = 8.25
  group.add(cap)

  const label = createLabelSprite(eq.name)
  label.position.set(0, 10, 0)
  group.add(label)

  return group
}

function buildPipe(eq: Equipment, statusColor: number): THREE.Group {
  const group = new THREE.Group()
  group.userData.equipmentId = eq.id

  const pipeGeom = new THREE.CylinderGeometry(0.4, 0.4, 8, 16)
  const pipe = new THREE.Mesh(pipeGeom, makeStatusMaterial(statusColor))
  pipe.rotation.z = Math.PI / 2
  pipe.position.y = 0.5
  pipe.castShadow = true
  pipe.receiveShadow = true
  group.add(pipe)

  for (let i = -3; i <= 3; i += 3) {
    const ringGeom = new THREE.TorusGeometry(0.5, 0.1, 8, 16)
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, metalness: 0.3, roughness: 0.7 })
    const ring = new THREE.Mesh(ringGeom, ringMat)
    ring.rotation.y = Math.PI / 2
    ring.position.set(i, 0.5, 0)
    group.add(ring)
  }

  const label = createLabelSprite(eq.name)
  label.position.set(0, 2, 0)
  group.add(label)

  return group
}

function buildValve(eq: Equipment, statusColor: number): THREE.Group {
  const group = new THREE.Group()
  group.userData.equipmentId = eq.id

  const bodyGeom = new THREE.SphereGeometry(0.8, 16, 16)
  const body = new THREE.Mesh(bodyGeom, makeStatusMaterial(statusColor))
  body.position.y = 0.8
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const handleGeom = new THREE.BoxGeometry(0.2, 1.5, 0.2)
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.3, roughness: 0.7 })
  const handle = new THREE.Mesh(handleGeom, handleMat)
  handle.position.set(0, 1.8, 0)
  group.add(handle)

  const wheelGeom = new THREE.TorusGeometry(0.6, 0.1, 8, 16)
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.3, roughness: 0.7 })
  const wheel = new THREE.Mesh(wheelGeom, wheelMat)
  wheel.position.set(0, 2.5, 0)
  wheel.rotation.x = Math.PI / 2
  group.add(wheel)

  const label = createLabelSprite(eq.name)
  label.position.set(0, 4, 0)
  group.add(label)

  return group
}

function buildPump(eq: Equipment, statusColor: number): THREE.Group {
  const group = new THREE.Group()
  group.userData.equipmentId = eq.id

  const bodyGeom = new THREE.BoxGeometry(2, 1.5, 1.5)
  const body = new THREE.Mesh(bodyGeom, makeStatusMaterial(statusColor))
  body.position.y = 1
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const motorGeom = new THREE.CylinderGeometry(0.6, 0.6, 1.5, 16)
  const motorMat = new THREE.MeshStandardMaterial({ color: 0x5a6a7a, metalness: 0.3, roughness: 0.7 })
  const motor = new THREE.Mesh(motorGeom, motorMat)
  motor.rotation.z = Math.PI / 2
  motor.position.set(1.5, 1, 0)
  motor.castShadow = true
  group.add(motor)

  const inletGeom = new THREE.CylinderGeometry(0.3, 0.3, 1, 16)
  const inletMat = new THREE.MeshStandardMaterial({ color: 0x4a5a6a, metalness: 0.3, roughness: 0.7 })
  const inlet = new THREE.Mesh(inletGeom, inletMat)
  inlet.rotation.z = Math.PI / 2
  inlet.position.set(-1.5, 1, 0)
  group.add(inlet)

  const label = createLabelSprite(eq.name)
  label.position.set(0, 3.5, 0)
  group.add(label)

  return group
}

const BUILDERS: Record<Equipment['type'], (eq: Equipment, color: number) => THREE.Object3D> = {
  workshop: buildWorkshop,
  tank: buildTank,
  chimney: buildChimney,
  pipe: buildPipe,
  valve: buildValve,
  pump: buildPump,
}

export function createEquipmentFactory(): EquipmentFactoryResult {
  const createEquipment: EquipmentCreator = (equipment: Equipment, statusColors: Record<EquipmentStatus, number>) => {
    const color = equipment.isAlarming ? ALARM_COLOR : statusColors[equipment.status]
    const builder = BUILDERS[equipment.type]
    const mesh = builder(equipment, color)

    mesh.position.copy(equipment.position)
    if (equipment.rotation) {
      mesh.rotation.copy(equipment.rotation)
    }
    if (equipment.scale) {
      mesh.scale.copy(equipment.scale)
    }

    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.userData.originalMaterial = child.material.clone()
        child.castShadow = true
        child.receiveShadow = true
      }
    })

    equipment.originalMaterial = extractMaterials(mesh)

    return mesh
  }

  return { createEquipment }
}

function extractMaterials(root: THREE.Object3D): THREE.Material | THREE.Material[] {
  const materials: THREE.Material[] = []
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (Array.isArray(child.material)) {
        materials.push(...child.material)
      } else {
        materials.push(child.material)
      }
    }
  })
  return materials.length === 1 ? materials[0] : materials
}

export function updateEquipmentMeshColor(equipment: Equipment, statusColors: Record<EquipmentStatus, number>): void {
  if (!equipment.mesh) return
  const color = equipment.isAlarming ? ALARM_COLOR : statusColors[equipment.status]
  equipment.mesh.traverse((child) => {
    if (child instanceof THREE.Mesh && child.userData.originalMaterial) {
      setMaterialColor(child.material, color)
    }
  })
}
