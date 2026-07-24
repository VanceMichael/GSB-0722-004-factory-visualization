import { shallowRef, reactive, type ShallowRef } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CameraView, SceneConfig } from '@/types'
import { DEFAULT_SCENE_CONFIG } from '@/types'

export interface ThreeCoreResult {
  scene: ShallowRef<THREE.Scene | null>
  camera: ShallowRef<THREE.PerspectiveCamera | null>
  renderer: ShallowRef<THREE.WebGLRenderer | null>
  controls: ShallowRef<OrbitControls | null>
  sceneConfig: SceneConfig
  initScene: (container: HTMLElement) => void
  handleResize: () => void
  switchCameraView: (view: CameraView) => void
  createGround: () => THREE.Mesh
  createGrid: () => THREE.GridHelper
  createAxes: () => THREE.AxesHelper
  updateSceneConfig: (config: Partial<SceneConfig>) => void
  dispose: () => void
}

export function useThreeCore(
  initialConfig: SceneConfig = DEFAULT_SCENE_CONFIG
): ThreeCoreResult {
  const scene = shallowRef<THREE.Scene | null>(null)
  const camera = shallowRef<THREE.PerspectiveCamera | null>(null)
  const renderer = shallowRef<THREE.WebGLRenderer | null>(null)
  const controls = shallowRef<OrbitControls | null>(null)
  const container = shallowRef<HTMLElement | null>(null)

  const sceneConfig: SceneConfig = reactive({ ...initialConfig })

  let cameraTweenId: number | null = null

  const initScene = (containerEl: HTMLElement): void => {
    container.value = containerEl
    const width = containerEl.clientWidth
    const height = containerEl.clientHeight

    const sceneInstance = new THREE.Scene()
    sceneInstance.background = new THREE.Color(sceneConfig.backgroundColor)
    scene.value = sceneInstance

    const cameraInstance = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000)
    cameraInstance.position.set(30, 30, 30)
    cameraInstance.lookAt(0, 0, 0)
    camera.value = cameraInstance

    const rendererInstance = new THREE.WebGLRenderer({ antialias: true })
    rendererInstance.setSize(width, height)
    rendererInstance.setPixelRatio(window.devicePixelRatio)
    rendererInstance.shadowMap.enabled = true
    rendererInstance.shadowMap.type = THREE.PCFSoftShadowMap
    containerEl.appendChild(rendererInstance.domElement)
    renderer.value = rendererInstance

    const controlsInstance = new OrbitControls(cameraInstance, rendererInstance.domElement)
    controlsInstance.enableDamping = true
    controlsInstance.dampingFactor = 0.05
    controlsInstance.target.set(0, 0, 0)
    controlsInstance.update()
    controls.value = controlsInstance
  }

  const handleResize = (): void => {
    if (!container.value || !camera.value || !renderer.value) return
    const width = container.value.clientWidth
    const height = container.value.clientHeight
    camera.value.aspect = width / height
    camera.value.updateProjectionMatrix()
    renderer.value.setSize(width, height)
  }

  const switchCameraView = (view: CameraView): void => {
    if (!camera.value || !controls.value) return

    if (cameraTweenId !== null) {
      cancelAnimationFrame(cameraTweenId)
      cameraTweenId = null
    }

    const startPos = camera.value.position.clone()
    const startTarget = controls.value.target.clone()
    const endPos = view.position.clone()
    const endTarget = view.target.clone()
    const duration = 600
    const startTime = performance.now()

    const easeInOutCubic = (t: number): number =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

    const animateCamera = (now: number): void => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / duration)
      const k = easeInOutCubic(t)

      if (camera.value && controls.value) {
        camera.value.position.lerpVectors(startPos, endPos, k)
        controls.value.target.lerpVectors(startTarget, endTarget, k)
        controls.value.update()
      }

      if (t < 1) {
        cameraTweenId = requestAnimationFrame(animateCamera)
      } else {
        cameraTweenId = null
      }
    }

    cameraTweenId = requestAnimationFrame(animateCamera)
  }

  const createGround = (): THREE.Mesh => {
    const geometry = new THREE.PlaneGeometry(80, 80)
    const material = new THREE.MeshStandardMaterial({
      color: 0x2a2a3e,
      roughness: 0.9,
      metalness: 0.1
    })
    const ground = new THREE.Mesh(geometry, material)
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    return ground
  }

  const createGrid = (): THREE.GridHelper =>
    new THREE.GridHelper(80, 40, 0x444466, 0x2a2a44)

  const createAxes = (): THREE.AxesHelper => new THREE.AxesHelper(10)

  const updateSceneConfig = (config: Partial<SceneConfig>): void => {
    Object.assign(sceneConfig, config)
    if (config.backgroundColor !== undefined && scene.value) {
      ;(scene.value.background as THREE.Color).setHex(config.backgroundColor)
    }
  }

  const dispose = (): void => {
    if (cameraTweenId !== null) {
      cancelAnimationFrame(cameraTweenId)
      cameraTweenId = null
    }
    controls.value?.dispose()
    renderer.value?.dispose()
    if (renderer.value?.domElement && container.value?.contains(renderer.value.domElement)) {
      container.value.removeChild(renderer.value.domElement)
    }
    controls.value = null
    renderer.value = null
    camera.value = null
    scene.value = null
    container.value = null
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    sceneConfig,
    initScene,
    handleResize,
    switchCameraView,
    createGround,
    createGrid,
    createAxes,
    updateSceneConfig,
    dispose
  }
}
