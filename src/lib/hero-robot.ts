// Interactive hero scene: an original desk robot printed in PLA, standing on its build plate.
// Loaded on demand after first paint so it never blocks the headline or product content.
import {
  ACESFilmicToneMapping, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, WebGLRenderer, MeshBasicMaterial, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type HeroOptions = { reducedMotion: boolean; onFirstFrame?: () => void }
export type HeroHandle = { setActive: (active: boolean) => void; dispose: () => void }

// FDM layer lines: a tiny height bump driven by object height, faded out where it would alias.
function printed(material: MeshStandardMaterial, layer = 0.03, strength = 0.0009) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLayerY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayerY = (modelMatrix * vec4(transformed, 1.0)).y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLayerY;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float phase = vLayerY / ${layer.toFixed(4)};
        float fade = 1.0 - smoothstep(0.35, 0.7, fwidth(phase));
        float h = (abs(fract(phase) - 0.5) * 2.0) * ${strength.toFixed(5)} * fade;
        vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
        float dhdx = dFdx(h), dhdy = dFdy(h);
        vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
        float det = dot(dpdx, r1);
        if (abs(det) > 1e-12) normal = normalize(abs(det) * normal - sign(det) * (dhdx * r1 + dhdy * r2));
      }`)
  }
  material.customProgramCacheKey = () => `printed-${layer}-${strength}`
  return material
}

const shadowTexture = () => {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(0.55, 'rgba(0,0,0,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128)
  return new CanvasTexture(canvas)
}

const plateTexture = () => {
  // Textured build plate with a fine engraved grid, drawn once.
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#2b2b2a'; ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5) }
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1
  for (let i = 32; i < 512; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke() }
  ctx.strokeStyle = 'rgba(255,87,0,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(20, 20, 472, 472)
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4
  return texture
}

export function mountHeroRobot(container: HTMLElement, options: HeroOptions): HeroHandle {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  const mobile = window.matchMedia('(max-width: 767px)').matches
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.04).texture
  scene.environmentIntensity = 0.55
  room.dispose?.()

  const camera = new PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 2.55, 9)
  camera.lookAt(0, 1.62, 0)

  scene.add(new HemisphereLight(0xffffff, 0xd9d6cf, 0.9))
  const key = new DirectionalLight(0xffffff, 2.3)
  key.position.set(-3.2, 7, 4.5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -2.6; key.shadow.camera.right = 2.6; key.shadow.camera.top = 3.6; key.shadow.camera.bottom = -1
  key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02
  scene.add(key)
  const rim = new DirectionalLight(0xffe2cc, 1.1); rim.position.set(4, 3, -4); scene.add(rim)

  // Materials
  const orange = printed(new MeshStandardMaterial({ color: new Color('#ff5a0a'), roughness: 0.52, metalness: 0 }))
  const shell = printed(new MeshStandardMaterial({ color: new Color('#ecebe6'), roughness: 0.6, metalness: 0 }))
  const graphite = printed(new MeshStandardMaterial({ color: new Color('#2a2a2a'), roughness: 0.55, metalness: 0 }))
  const visor = new MeshPhysicalMaterial({ color: new Color('#0d0d0d'), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 })
  const steel = new MeshStandardMaterial({ color: new Color('#b9b9b6'), roughness: 0.28, metalness: 1 })
  const glow = new MeshBasicMaterial({ color: new Color('#ffc08f') })
  const plateMat = new MeshStandardMaterial({ map: plateTexture(), roughness: 0.85, metalness: 0.1 })
  const frameMat = new MeshStandardMaterial({ color: new Color('#d7d6d1'), roughness: 0.35, metalness: 0.6 })
  const materials: Material[] = [orange, shell, graphite, visor, steel, glow, plateMat, frameMat]

  const mesh = (geometry: ConstructorParameters<typeof Mesh>[0], material: Material, x = 0, y = 0, z = 0) => {
    const m = new Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m
  }

  const turntable = new Group(); scene.add(turntable)
  // Build plate
  const plate = mesh(new RoundedBoxGeometry(3.4, 0.09, 3.4, 2, 0.04), plateMat, 0, 0.045, 0)
  plate.castShadow = false
  const bezel = mesh(new RoundedBoxGeometry(3.56, 0.05, 3.56, 2, 0.02), frameMat, 0, 0.012, 0)
  bezel.castShadow = false
  turntable.add(bezel, plate)

  const robot = new Group(); robot.position.y = 0.09; turntable.add(robot)

  // Legs and feet
  for (const side of [-1, 1]) {
    const leg = new Group(); leg.position.set(side * 0.36, 0, 0)
    leg.add(mesh(new RoundedBoxGeometry(0.5, 0.2, 0.74, 3, 0.07), orange, 0, 0.1, 0.06))
    leg.add(mesh(new CylinderGeometry(0.13, 0.15, 0.52, 24), graphite, 0, 0.44, 0))
    leg.add(mesh(new SphereGeometry(0.15, 24, 16), steel, 0, 0.72, 0))
    robot.add(leg)
  }

  // Torso
  const torso = new Group(); torso.position.y = 0.76; robot.add(torso)
  torso.add(mesh(new RoundedBoxGeometry(1.36, 1.12, 0.92, 4, 0.16), shell, 0, 0.6, 0))
  torso.add(mesh(new RoundedBoxGeometry(0.86, 0.62, 0.08, 3, 0.05), orange, 0, 0.62, 0.46))
  const dial = mesh(new CylinderGeometry(0.14, 0.14, 0.06, 32), graphite, -0.18, 0.66, 0.51); dial.rotation.x = Math.PI / 2; torso.add(dial)
  const ring = mesh(new TorusGeometry(0.14, 0.022, 12, 40), steel, -0.18, 0.66, 0.54); torso.add(ring)
  for (const [x, y] of [[0.14, 0.76], [0.26, 0.76], [0.14, 0.54], [0.26, 0.54]] as const) {
    const led = mesh(new CylinderGeometry(0.035, 0.035, 0.03, 16), x === 0.14 && y === 0.76 ? glow : graphite, x, y, 0.51); led.rotation.x = Math.PI / 2; torso.add(led)
  }
  for (const [x, y] of [[-0.58, 1.06], [0.58, 1.06], [-0.58, 0.14], [0.58, 0.14]] as const) {
    const screw = mesh(new CylinderGeometry(0.035, 0.035, 0.02, 12), steel, x, y, 0.462); screw.rotation.x = Math.PI / 2; torso.add(screw)
  }

  // Arms: shoulder pivots so one arm can wave.
  const arms: Group[] = []
  for (const side of [-1, 1]) {
    const shoulder = new Group(); shoulder.position.set(side * 0.8, 0.98, 0); torso.add(shoulder)
    shoulder.add(mesh(new SphereGeometry(0.15, 24, 16), graphite))
    const upper = mesh(new CapsuleGeometry(0.1, 0.34, 6, 16), orange, side * 0.04, -0.3, 0); shoulder.add(upper)
    shoulder.add(mesh(new SphereGeometry(0.11, 20, 14), steel, side * 0.06, -0.58, 0))
    const fore = mesh(new CapsuleGeometry(0.09, 0.26, 6, 16), shell, side * 0.07, -0.82, 0.02); shoulder.add(fore)
    for (const f of [-1, 1]) shoulder.add(mesh(new RoundedBoxGeometry(0.07, 0.17, 0.1, 2, 0.025), graphite, side * 0.07 + f * 0.06, -1.07, 0.02))
    shoulder.rotation.z = side * 0.08
    arms.push(shoulder)
  }

  // Head with neck pivot so it can follow the pointer.
  const neck = new Group(); neck.position.y = 1.2; torso.add(neck)
  neck.add(mesh(new CylinderGeometry(0.15, 0.19, 0.22, 24), graphite, 0, 0.1, 0))
  const head = new Group(); head.position.y = 0.2; neck.add(head)
  head.add(mesh(new RoundedBoxGeometry(1.26, 0.9, 0.94, 5, 0.2), shell, 0, 0.47, 0))
  head.add(mesh(new RoundedBoxGeometry(1.0, 0.54, 0.1, 4, 0.12), visor, 0, 0.47, 0.45))
  const eyes: Mesh[] = []
  for (const side of [-1, 1]) {
    const eye = mesh(new CapsuleGeometry(0.065, 0.1, 6, 16), glow, side * 0.22, 0.49, 0.51)
    eye.castShadow = false; head.add(eye); eyes.push(eye)
    const ear = mesh(new CylinderGeometry(0.17, 0.17, 0.1, 32), orange, side * 0.66, 0.47, 0); ear.rotation.z = Math.PI / 2; head.add(ear)
  }
  const antenna = new Group(); antenna.position.set(0.3, 0.9, -0.1); head.add(antenna)
  antenna.add(mesh(new CylinderGeometry(0.022, 0.022, 0.38, 10), steel, 0, 0.19, 0))
  const tip = mesh(new SphereGeometry(0.06, 16, 12), orange, 0, 0.4, 0); antenna.add(tip)

  // Soft contact shadow under the plate.
  const blob = new Mesh(new PlaneGeometry(4.6, 4.6), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }))
  blob.rotation.x = -Math.PI / 2; blob.position.y = -0.005; turntable.add(blob)
  materials.push(blob.material as Material)

  // Interaction state
  const pointer = { x: 0, y: 0 }
  let dragging = false, lastX = 0, velocity = 0, userYaw = 0, active = true, frame = 0, firstFrame = true
  const start = performance.now()
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Keep the whole robot in frame on narrow screens.
    camera.position.z = w / h < 0.9 ? 12.6 : w / h < 1.15 ? 11.2 : 10
    camera.lookAt(0, 1.62, 0)
    camera.updateProjectionMatrix()
    if (!active || options.reducedMotion) render(performance.now())
  }
  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    pointer.x = MathUtils.clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1.4, 1.4)
    pointer.y = MathUtils.clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1.4, 1.4)
    if (dragging) { const dx = event.clientX - lastX; lastX = event.clientX; velocity = dx * 0.008; userYaw += velocity }
    if (options.reducedMotion && active) requestRender()
  }
  const onPointerDown = (event: PointerEvent) => { dragging = true; lastX = event.clientX; velocity = 0; container.setPointerCapture?.(event.pointerId) }
  const onPointerUp = () => { dragging = false }
  container.addEventListener('pointerdown', onPointerDown)
  container.addEventListener('pointerup', onPointerUp)
  container.addEventListener('pointercancel', onPointerUp)
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  const observer = new ResizeObserver(resize); observer.observe(container)
  resize()

  const ease = (t: number) => 1 - Math.pow(1 - MathUtils.clamp(t, 0, 1), 3)
  function render(now: number) {
    const t = (now - start) / 1000
    const motion = !options.reducedMotion
    if (!dragging) { userYaw += velocity; velocity *= 0.92 }
    const idleYaw = motion ? Math.sin(t * 0.22) * 0.42 : 0
    turntable.rotation.y = -0.38 + idleYaw + userYaw
    // Head follows the pointer, relative to the turntable so it keeps looking at the visitor.
    const follow = motion ? 0.08 : 1
    neck.rotation.y = MathUtils.lerp(neck.rotation.y, pointer.x * 0.55 - (idleYaw + userYaw) * 0.35, follow)
    head.rotation.x = MathUtils.lerp(head.rotation.x, pointer.y * 0.22, follow)
    if (motion) {
      robot.position.y = 0.09 + Math.sin(t * 1.6) * 0.012
      antenna.rotation.z = Math.sin(t * 2.1) * 0.08
      // One wave as the robot comes to life, then a resting arm swing.
      const wave = t < 3.2 ? ease(t / 0.6) * (1 - ease((t - 2.4) / 0.8)) : 0
      arms[1]!.rotation.z = 0.08 + wave * 2.35
      arms[1]!.rotation.x = Math.sin(t * 9) * 0.22 * wave
      arms[0]!.rotation.x = Math.sin(t * 1.6) * 0.04
      const blink = (t % 4.2) > 4.05 ? 0.15 : 1
      for (const eye of eyes) eye.scale.y = MathUtils.lerp(eye.scale.y, blink, 0.5)
    }
    renderer.render(scene, camera)
    if (!motion && (dragging || Math.abs(velocity) > 0.0005)) requestRender()
    if (firstFrame) { firstFrame = false; options.onFirstFrame?.() }
  }
  const loop = (now: number) => { frame = requestAnimationFrame(loop); render(now) }
  let pending = 0
  function requestRender() { if (!pending) pending = requestAnimationFrame(now => { pending = 0; render(now) }) }
  const play = () => { if (!frame && !options.reducedMotion) frame = requestAnimationFrame(loop); else requestRender() }
  const stop = () => { cancelAnimationFrame(frame); frame = 0 }
  play()

  return {
    setActive(next) { active = next; next ? play() : stop() },
    dispose() {
      stop(); observer.disconnect()
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointerup', onPointerUp)
      container.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('pointermove', onPointerMove)
      scene.traverse(object => { if (object instanceof Mesh) object.geometry.dispose() })
      for (const m of materials) { (m as MeshStandardMaterial).map?.dispose(); m.dispose() }
      scene.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove()
    },
  }
}
