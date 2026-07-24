import * as THREE from 'three'
import type { Equipment, EquipmentStatus, EquipmentType } from '@/types'
import { STATUS_COLORS, ALARM_COLOR } from '@/types'

export interface EquipmentFactoryResult {
  createEquipment: (equipment: Equipment) => THREE.Object3D
}

interface MaterialSet {
  body: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
  indicator: THREE.MeshStandardMaterial
}

const STATUS_EMISSIVE: Record<EquipmentStatus, number> = {
  running: 0x003311,
  stopped: 0x000000,
  fault: 0x331111
}

const buildMaterials = (equipment: Equipment): MaterialSet => {
  const alarming = equipment.isAlarming
  const bodyColor = alarming ? ALARM_COLOR : STATUS_COLORS[equipment.status]
  const emissive = alarming ? ALARM_COLOR : STATUS_EMISSIVE[equipment.status]
  const emissiveIntensity = alarming ? 0.6 : equipment.status === 'running' ? 0.3 : 0.1

  return {
    body: new THREE.MeshStandardMaterial({
      color: bodyColor,
      emissive,
      emissiveIntensity,
      roughness: 0.5,
      metalness: 0.4
    }),
    accent: new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      roughness: 0.7,
      metalness: 0.6
    }),
    indicator: new THREE.MeshStandardMaterial({
      color: bodyColor,
      emissive,
      emissiveIntensity: alarming ? 0.8 : 0.5
    })
  }
}

const tagRecursive = (object: THREE.Object3D, id: string): void => {
  object.userData.equipmentId = id
  object.children.forEach(child => tagRecursive(child, id))
}

const enableShadows = (mesh: THREE.Mesh): void => {
  mesh.castShadow = true
  mesh.receiveShadow = true
}

const buildWorkshop = (materials: MaterialSet): THREE.Group => {
  const group = new THREE.Group()

  const bodyGeo = new THREE.BoxGeometry(6, 3, 6)
  const body = new THREE.Mesh(bodyGeo, materials.body)
  body.position.y = 1.5
  enableShadows(body)
  group.add(body)

  const roofGeo = new THREE.ConeGeometry(5, 1.5, 4)
  const roof = new THREE.Mesh(roofGeo, materials.accent)
  roof.position.y = 3.75
  roof.rotation.y = Math.PI / 4
  enableShadows(roof)
  group.add(roof)

  const ventGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.3, 16)
  const vent = new THREE.Mesh(ventGeo, materials.accent)
  vent.position.y = 4.8
  group.add(vent)

  const fanGeo = new THREE.BoxGeometry(1.2, 0.1, 0.1)
  const fan = new THREE.Mesh(fanGeo, materials.indicator)
  fan.position.y = 4.6
  fan.userData.animatable = 'ventFan'
  group.add(fan)

  return group
}

const buildTank = (materials: MaterialSet): THREE.Group => {
  const group = new THREE.Group()

  const bodyGeo = new THREE.CylinderGeometry(2, 2, 4, 24)
  const body = new THREE.Mesh(bodyGeo, materials.body)
  body.position.y = 2
  enableShadows(body)
  group.add(body)

  const topGeo = new THREE.SphereGeometry(2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  const top = new THREE.Mesh(topGeo, materials.accent)
  top.position.y = 4
  enableShadows(top)
  group.add(top)

  const liquidGeo = new THREE.CylinderGeometry(1.85, 1.85, 2.5, 24)
  const liquid = new THREE.Mesh(
    liquidGeo,
    new THREE.MeshStandardMaterial({
      color: 0x4fc3f7,
      transparent: true,
      opacity: 0.7,
      emissive: 0x113355,
      emissiveIntensity: 0.3
    })
  )
  liquid.position.y = 1.8
  liquid.userData.animatable = 'liquid'
  group.add(liquid)

  return group
}

const buildChimney = (materials: MaterialSet): THREE.Group => {
  const group = new THREE.Group()

  const bodyGeo = new THREE.CylinderGeometry(0.6, 0.9, 8, 16)
  const body = new THREE.Mesh(bodyGeo, materials.body)
  body.position.y = 4
  enableShadows(body)
  group.add(body)

  const capGeo = new THREE.CylinderGeometry(1.1, 0.7, 0.5, 16)
  const cap = new THREE.Mesh(capGeo, materials.accent)
  cap.position.y = 8.2
  group.add(cap)

  const smokeHolder = new THREE.Group()
  smokeHolder.position.y = 8.6
  smokeHolder.userData.animatable = 'smoke'
  group.add(smokeHolder)

  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0x888888,
        transparent: true,
        opacity: 0.5
      })
    )
    puff.userData.smokeIndex = i
    smokeHolder.add(puff)
  }

  return group
}

const buildPipe = (materials: MaterialSet): THREE.Group => {
  const group = new THREE.Group()

  const bodyGeo = new THREE.CylinderGeometry(0.3, 0.3, 8, 12)
  const body = new THREE.Mesh(bodyGeo, materials.body)
  body.rotation.z = Math.PI / 2
  enableShadows(body)
  group.add(body)

  const flowHolder = new THREE.Group()
  flowHolder.userData.animatable = 'pipeFlow'
  group.add(flowHolder)

  for (let i = 0; i < 6; i++) {
    const ringGeo = new THREE.TorusGeometry(0.35, 0.05, 8, 16)
    const ring = new THREE.Mesh(ringGeo, materials.indicator)
    ring.userData.flowIndex = i
    flowHolder.add(ring)
  }

  return group
}

const buildValve = (materials: MaterialSet): THREE.Group => {
  const group = new THREE.Group()

  const bodyGeo = new THREE.SphereGeometry(0.6, 16, 16)
  const body = new THREE.Mesh(bodyGeo, materials.body)
  body.position.y = 0.8
  enableShadows(body)
  group.add(body)

  const stemGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8)
  const stem = new THREE.Mesh(stemGeo, materials.accent)
  stem.position.y = 1.6
  group.add(stem)

  const handleGeo = new THREE.TorusGeometry(0.4, 0.08, 8, 16)
  const handle = new THREE.Mesh(handleGeo, materials.accent)
  handle.position.y = 2.1
  handle.userData.animatable = 'valveHandle'
  group.add(handle)

  const handleBar = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.1, 0.1),
    materials.accent
  )
  handleBar.position.y = 2.1
  handleBar.userData.animatable = 'valveHandle'
  group.add(handleBar)

  return group
}

const buildPump = (materials: MaterialSet): THREE.Group => {
  const group = new THREE.Group()

  const baseGeo = new THREE.BoxGeometry(2, 1, 2)
  const base = new THREE.Mesh(baseGeo, materials.accent)
  base.position.y = 0.5
  enableShadows(base)
  group.add(base)

  const motorGeo = new THREE.CylinderGeometry(0.7, 0.7, 1.4, 16)
  const motor = new THREE.Mesh(motorGeo, materials.body)
  motor.position.y = 1.7
  motor.rotation.z = Math.PI / 2
  enableShadows(motor)
  group.add(motor)

  const pistonGeo = new THREE.BoxGeometry(0.3, 0.6, 0.3)
  const piston = new THREE.Mesh(pistonGeo, materials.indicator)
  piston.position.set(0, 1.2, 0.9)
  piston.userData.animatable = 'piston'
  group.add(piston)

  return group
}

const BUILDERS: Record<EquipmentType, (materials: MaterialSet) => THREE.Group> = {
  workshop: buildWorkshop,
  tank: buildTank,
  chimney: buildChimney,
  pipe: buildPipe,
  valve: buildValve,
  pump: buildPump
}

export const createEquipmentFactory = (): EquipmentFactoryResult => {
  const createEquipment = (equipment: Equipment): THREE.Object3D => {
    const materials = buildMaterials(equipment)
    const builder = BUILDERS[equipment.type]
    const group = builder(materials)

    group.position.copy(equipment.position)
    if (equipment.rotation) {
      group.rotation.copy(equipment.rotation)
    }
    if (equipment.scale) {
      group.scale.copy(equipment.scale)
    }

    tagRecursive(group, equipment.id)
    group.userData.equipmentId = equipment.id
    group.userData.isAlarming = equipment.isAlarming
    group.userData.status = equipment.status
    group.userData.animationOffset = equipment.animationOffset ?? 0

    return group
  }

  return { createEquipment }
}
