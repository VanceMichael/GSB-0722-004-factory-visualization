import { ref, shallowRef, type Ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CameraView, SceneConfig } from '@/types'

/**
 * Three 场景核心：渲染器、相机、控制器与场景装饰物。
 * 只负责 Three.js 副作用，不持有任何展示状态（选中、报警等）。
 */
export interface ThreeCoreResult {
  scene: Ref<THREE.Scene | null>
  camera: Ref<THREE.PerspectiveCamera | null>
  renderer: Ref<THREE.WebGLRenderer | null>
  controls: Ref<OrbitControls | null>
  sceneConfig: SceneConfig
  initScene: (container: HTMLElement) => void
  createGround: () => THREE.Object3D
  createGrid: () => THREE.Object3D
  createAxes: () => THREE.Object3D
  handleResize: () => void
  switchCameraView: (view: CameraView) => void
  updateSceneConfig: (config: Partial<SceneConfig>) => void
  dispose: () => void
}

export function useThreeCore(initialConfig: SceneConfig): ThreeCoreResult {
  const scene = shallowRef<THREE.Scene | null>(null)
  const camera = shallowRef<THREE.PerspectiveCamera | null>(null)
  const renderer = shallowRef<THREE.WebGLRenderer | null>(null)
  const controls = shallowRef<OrbitControls | null>(null)
  const container = ref<HTMLElement | null>(null)

  // sceneConfig 是普通对象，供 dat.gui 直接读写；副作用由下面的方法统一施加。
  const sceneConfig: SceneConfig = { ...initialConfig }

  const createGround = (): THREE.Object3D => {
    const geometry = new THREE.PlaneGeometry(60, 60)
    const material = new THREE.MeshStandardMaterial({
      color: 0x16213e,
      roughness: 0.9,
      metalness: 0.1
    })
    const ground = new THREE.Mesh(geometry, material)
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    ground.name = 'ground'
    return ground
  }

  const createGrid = (): THREE.Object3D => {
    const grid = new THREE.GridHelper(60, 60, 0x00ff88, 0x2a2a4a)
    grid.name = 'grid'
    grid.visible = sceneConfig.showGrid
    return grid
  }

  const createAxes = (): THREE.Object3D => {
    const axes = new THREE.AxesHelper(10)
    axes.name = 'axes'
    axes.visible = sceneConfig.showAxes
    return axes
  }

  const initScene = (target: HTMLElement): void => {
    container.value = target

    const width = target.clientWidth
    const height = target.clientHeight

    const nextScene = new THREE.Scene()
    nextScene.background = new THREE.Color(sceneConfig.backgroundColor)

    const nextCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
    nextCamera.position.set(30, 30, 30)
    nextCamera.lookAt(0, 0, 0)

    const nextRenderer = new THREE.WebGLRenderer({ antialias: true })
    nextRenderer.setSize(width, height)
    nextRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    nextRenderer.shadowMap.enabled = true
    target.appendChild(nextRenderer.domElement)

    const nextControls = new OrbitControls(nextCamera, nextRenderer.domElement)
    nextControls.enableDamping = true
    nextControls.dampingFactor = 0.05

    scene.value = nextScene
    camera.value = nextCamera
    renderer.value = nextRenderer
    controls.value = nextControls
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
    if (!camera.value) return
    camera.value.position.copy(view.position)
    camera.value.lookAt(view.target)
    if (controls.value) {
      controls.value.target.copy(view.target)
      controls.value.update()
    }
  }

  const updateSceneConfig = (config: Partial<SceneConfig>): void => {
    Object.assign(sceneConfig, config)
    if (config.backgroundColor !== undefined && scene.value) {
      scene.value.background = new THREE.Color(config.backgroundColor)
    }
  }

  const dispose = (): void => {
    if (controls.value) {
      controls.value.dispose()
      controls.value = null
    }
    if (renderer.value) {
      renderer.value.dispose()
      const canvas = renderer.value.domElement
      canvas.parentElement?.removeChild(canvas)
      renderer.value = null
    }
    if (scene.value) {
      scene.value.clear()
      scene.value = null
    }
    camera.value = null
    container.value = null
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
    dispose
  }
}
