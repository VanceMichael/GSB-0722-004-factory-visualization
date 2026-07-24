import { shallowRef, reactive } from 'vue'
import type { Ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { SceneConfig, CameraView, ResourceDisposable } from '@/types'
import { DEFAULT_SCENE_CONFIG } from '@/types'

export interface ThreeCoreResult extends ResourceDisposable {
  scene: Ref<THREE.Scene | null>
  camera: Ref<THREE.PerspectiveCamera | null>
  renderer: Ref<THREE.WebGLRenderer | null>
  controls: Ref<OrbitControls | null>
  sceneConfig: SceneConfig
  initScene: (container: HTMLElement) => void
  createGround: () => THREE.Mesh
  createGrid: () => THREE.GridHelper
  createAxes: () => THREE.AxesHelper
  handleResize: () => void
  switchCameraView: (view: CameraView) => void
  updateSceneConfig: (config: Partial<SceneConfig>) => void
}

export function useThreeCore(initialConfig: SceneConfig = DEFAULT_SCENE_CONFIG): ThreeCoreResult {
  const scene = shallowRef<THREE.Scene | null>(null) as Ref<THREE.Scene | null>
  const camera = shallowRef<THREE.PerspectiveCamera | null>(null) as Ref<THREE.PerspectiveCamera | null>
  const renderer = shallowRef<THREE.WebGLRenderer | null>(null) as Ref<THREE.WebGLRenderer | null>
  const controls = shallowRef<OrbitControls | null>(null) as Ref<OrbitControls | null>
  const sceneConfig = reactive<SceneConfig>({ ...initialConfig })

  let containerEl: HTMLElement | null = null
  let cameraTweenId: number | null = null

  const initScene = (container: HTMLElement): void => {
    containerEl = container
    const width = container.clientWidth
    const height = container.clientHeight

    const newScene = new THREE.Scene()
    newScene.background = new THREE.Color(sceneConfig.backgroundColor)
    scene.value = newScene

    const newCamera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000)
    newCamera.position.set(30, 30, 30)
    newCamera.lookAt(0, 0, 0)
    camera.value = newCamera

    const newRenderer = new THREE.WebGLRenderer({ antialias: true })
    newRenderer.setSize(width, height)
    newRenderer.setPixelRatio(window.devicePixelRatio)
    newRenderer.shadowMap.enabled = true
    container.appendChild(newRenderer.domElement)
    renderer.value = newRenderer

    const newControls = new OrbitControls(newCamera, newRenderer.domElement)
    newControls.enableDamping = true
    newControls.dampingFactor = 0.05
    newControls.target.set(0, 0, 0)
    controls.value = newControls
  }

  const createGround = (): THREE.Mesh => {
    const groundGeometry = new THREE.PlaneGeometry(100, 100)
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d3748,
      roughness: 0.9,
      metalness: 0.1,
    })
    const ground = new THREE.Mesh(groundGeometry, groundMaterial)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.01
    ground.receiveShadow = true
    return ground
  }

  const createGrid = (): THREE.GridHelper => {
    const grid = new THREE.GridHelper(100, 50, 0x444444, 0x333333)
    grid.position.y = 0
    return grid
  }

  const createAxes = (): THREE.AxesHelper => {
    return new THREE.AxesHelper(10)
  }

  const handleResize = (): void => {
    if (!containerEl || !camera.value || !renderer.value) return
    const width = containerEl.clientWidth
    const height = containerEl.clientHeight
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

    const startPosition = camera.value.position.clone()
    const startTarget = controls.value.target.clone()
    const endPosition = view.position.clone()
    const endTarget = view.target.clone()
    const duration = 800
    const startTime = performance.now()

    const animateCamera = (currentTime: number): void => {
      const elapsed = currentTime - startTime
      const t = Math.min(elapsed / duration, 1)
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2

      if (camera.value && controls.value) {
        camera.value.position.lerpVectors(startPosition, endPosition, eased)
        controls.value.target.lerpVectors(startTarget, endTarget, eased)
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

  const updateSceneConfig = (config: Partial<SceneConfig>): void => {
    Object.assign(sceneConfig, config)
    if (config.backgroundColor !== undefined && scene.value) {
      (scene.value.background as THREE.Color).setHex(config.backgroundColor)
    }
  }

  const dispose = (): void => {
    if (cameraTweenId !== null) {
      cancelAnimationFrame(cameraTweenId)
      cameraTweenId = null
    }
    controls.value?.dispose()
    renderer.value?.dispose()
    if (renderer.value && containerEl) {
      containerEl.removeChild(renderer.value.domElement)
    }
    scene.value = null
    camera.value = null
    renderer.value = null
    controls.value = null
    containerEl = null
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    sceneConfig,
    initScene,
    createGround,
    createGrid,
    createAxes,
    handleResize,
    switchCameraView,
    updateSceneConfig,
    dispose,
  }
}
