<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ArrowPathIcon, MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from '@heroicons/vue/24/outline'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'

const props = withDefaults(defineProps<{ file: File | null; color: string; tone?: 'dark' | 'light' }>(), { tone: 'dark' })
const emit = defineEmits<{
  dimensions: [value: { x: number; y: number; z: number } | null]
  metrics: [value: { volume: number; surfaceArea: number; triangles: number } | null]
  error: [message: string]
}>()
const container = ref<HTMLElement | null>(null)
const error = ref('')
const loading = ref(false)
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let controls: OrbitControls | null = null
let mesh: THREE.Mesh | null = null
let grid: THREE.GridHelper | null = null
let resizeObserver: ResizeObserver | null = null
let visibility: IntersectionObserver | null = null
let viewportSize = ''
let frame = 0
let visible = true

// Render on demand: one frame per change, plus damping frames while the model settles.
const render = () => { if (renderer && scene && camera) renderer.render(scene, camera) }
const requestRender = () => {
  if (frame || !visible) return
  frame = requestAnimationFrame(() => { frame = 0; const moving = controls?.update(); render(); if (moving) requestRender() })
}

const fit = () => {
  if (!camera || !controls || !mesh || !renderer || !container.value) return
  const { clientWidth: width, clientHeight: height } = container.value
  renderer.setSize(width, height, false)
  camera.aspect = width / Math.max(height, 1)
  const box = new THREE.Box3().setFromObject(mesh)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const sphere = box.getBoundingSphere(new THREE.Sphere())
  const maxDimension = Math.max(size.x, size.y, size.z) || 100
  const verticalFov = THREE.MathUtils.degToRad(camera.fov)
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect)
  const distance = (sphere.radius / Math.sin(Math.min(verticalFov, horizontalFov) / 2)) * 1.2
  camera.near = Math.max(distance / 1000, .01)
  camera.far = distance * 100
  camera.updateProjectionMatrix()
  camera.position.copy(center).addScaledVector(new THREE.Vector3(1, .72, 1.15).normalize(), distance)
  camera.lookAt(center)
  controls.target.copy(center)
  controls.minDistance = Math.max(maxDimension * .2, .1)
  controls.maxDistance = distance * 8
  controls.update()
  controls.saveState()
  if (grid) { const s = Math.max(maxDimension * 2.2, 60); grid.scale.setScalar(s / 400) }
  requestRender()
}
const resetView = () => { controls?.reset(); fit() }
const zoom = (factor: number) => {
  if (!camera || !controls) return
  const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor)
  const length = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance)
  camera.position.copy(controls.target).add(offset.setLength(length))
  requestRender()
}

const palette = () => props.tone === 'dark'
  ? { background: null, grid: [0x3a3a3a, 0x262626] as const, ground: 0x141414 }
  : { background: null, grid: [0xd4d4d0, 0xe7e7e7] as const, ground: 0xffffff }

const initViewer = async () => {
  await nextTick()
  if (!container.value || renderer) return
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(40, 1, .1, 100000)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  container.value.appendChild(renderer.domElement)
  renderer.domElement.setAttribute('aria-hidden', 'true')
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = .12
  controls.addEventListener('change', requestRender)
  scene.add(new THREE.HemisphereLight(0xffffff, props.tone === 'dark' ? 0x222222 : 0xdedcd6, 2.1))
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 7, 5); scene.add(key)
  const fill = new THREE.DirectionalLight(0xfff1e6, .9); fill.position.set(-5, 2, -3); scene.add(fill)
  const colors = palette().grid
  grid = new THREE.GridHelper(400, 20, colors[0], colors[1]); scene.add(grid)
  resizeObserver = new ResizeObserver(() => {
    if (!container.value || !renderer || !camera) return
    const { clientWidth: width, clientHeight: height } = container.value
    renderer.setSize(width, height, false); camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix()
    const nextSize = `${width}x${height}`
    if (mesh && nextSize !== viewportSize) fit()
    viewportSize = nextSize
    requestRender()
  })
  resizeObserver.observe(container.value)
  visibility = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; if (visible) requestRender() })
  visibility.observe(container.value)
}

const loadFile = async (file: File | null) => {
  error.value = ''
  emit('dimensions', null)
  emit('metrics', null)
  if (!file) { if (mesh && scene) { scene.remove(mesh); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh = null; requestRender() } return }
  loading.value = true
  await initViewer()
  try {
    const buffer = await file.arrayBuffer()
    const geometry = new STLLoader().parse(buffer)
    const positions = geometry.getAttribute('position')
    if (!positions || positions.count < 3) throw new Error('empty')
    geometry.computeVertexNormals(); geometry.center(); geometry.computeBoundingBox()
    let signedVolume = 0, surfaceArea = 0
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), edge1 = new THREE.Vector3(), edge2 = new THREE.Vector3(), cross = new THREE.Vector3()
    for (let index = 0; index < positions.count; index += 3) {
      a.fromBufferAttribute(positions, index); b.fromBufferAttribute(positions, index + 1); c.fromBufferAttribute(positions, index + 2)
      signedVolume += a.dot(cross.copy(b).cross(c)) / 6
      edge1.subVectors(b, a); edge2.subVectors(c, a)
      surfaceArea += edge1.cross(edge2).length() / 2
    }
    emit('metrics', { volume: Math.abs(signedVolume), surfaceArea, triangles: Math.floor(positions.count / 3) })
    if (mesh && scene) { scene.remove(mesh); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose() }
    mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: props.color, roughness: .5, metalness: .02 }))
    mesh.rotation.x = -Math.PI / 2
    mesh.updateMatrixWorld(true)
    const rotatedBox = new THREE.Box3().setFromObject(mesh)
    const rotatedCenter = rotatedBox.getCenter(new THREE.Vector3())
    mesh.position.set(-rotatedCenter.x, -rotatedBox.min.y + .01, -rotatedCenter.z)
    mesh.updateMatrixWorld(true)
    scene?.add(mesh)
    const originalBox = geometry.boundingBox
    if (originalBox) { const size = originalBox.getSize(new THREE.Vector3()); emit('dimensions', { x: size.x, y: size.y, z: size.z }) }
    fit()
  } catch {
    error.value = 'This STL file could not be read. Check that it is a valid STL export and try again.'
    emit('error', error.value)
  } finally { loading.value = false }
}

watch(() => props.file, loadFile, { immediate: true })
watch(() => props.color, value => { if (mesh) { (mesh.material as THREE.MeshStandardMaterial).color.set(value); requestRender() } })
onBeforeUnmount(() => { cancelAnimationFrame(frame); resizeObserver?.disconnect(); visibility?.disconnect(); controls?.dispose(); mesh?.geometry.dispose(); (mesh?.material as THREE.Material | undefined)?.dispose(); renderer?.dispose(); renderer?.domElement.remove() })
defineExpose({ resetView })
</script>

<template>
  <div :class="['viewer', `tone-${tone}`]">
    <div ref="container" class="viewer-canvas"></div>
    <slot v-if="!file" name="empty" />
    <div v-if="loading" class="viewer-status" role="status">Reading model…</div>
    <div v-if="file && !error" class="viewer-tools" role="group" aria-label="3D view controls">
      <button type="button" aria-label="Zoom in" @click="zoom(.8)"><MagnifyingGlassPlusIcon class="h-5 w-5" /></button>
      <button type="button" aria-label="Zoom out" @click="zoom(1.25)"><MagnifyingGlassMinusIcon class="h-5 w-5" /></button>
      <button type="button" aria-label="Reset view" @click="resetView"><ArrowPathIcon class="h-5 w-5" /></button>
    </div>
    <p v-if="file && !error" class="viewer-hint">Drag to rotate. Pinch or scroll to zoom.</p>
    <div v-if="error" class="viewer-error" role="alert">{{ error }}</div>
  </div>
</template>

<style scoped>
.viewer { position: relative; height: 100%; min-height: 320px; overflow: hidden; border-radius: var(--radius-l); }
.tone-dark { background: radial-gradient(120% 90% at 50% 100%, #1d1d1d 0%, #121212 60%); border: 1px solid #262626; color: var(--dark-ink); }
.tone-light { background: radial-gradient(120% 90% at 50% 100%, #ffffff 0%, #f1f1ee 70%); border: 1px solid var(--line); color: var(--ink); }
.viewer-canvas { position: absolute; inset: 0; touch-action: none; }
.viewer-canvas :deep(canvas) { display: block; width: 100% !important; height: 100% !important; }
.viewer-status { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: .875rem; opacity: .8; }
.viewer-tools { position: absolute; right: 12px; top: 12px; display: flex; flex-direction: column; gap: 4px; }
.viewer-tools button { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 8px; background: rgb(255 255 255 / .08); border: 1px solid rgb(255 255 255 / .12); color: inherit; backdrop-filter: blur(8px); }
.tone-light .viewer-tools button { background: rgb(255 255 255 / .85); border-color: var(--line); }
.viewer-tools button:hover { border-color: var(--accent); }
.viewer-hint { position: absolute; left: 14px; bottom: 10px; margin: 0; font-size: .75rem; opacity: .6; pointer-events: none; }
.viewer-error { position: absolute; inset: auto 12px 12px 12px; padding: 12px 14px; border-radius: 8px; background: var(--danger); color: #fff; font-size: .875rem; font-weight: 500; }
</style>
