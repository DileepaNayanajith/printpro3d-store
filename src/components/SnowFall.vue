<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Seasonal snow: a single canvas that never takes clicks. It shows only between 1 December and 6 January,
// starts after the page has settled, stays off for reduced motion and Save-Data, and pauses in hidden tabs.
const props = defineProps<{ dark?: boolean }>()
const canvas = ref<HTMLCanvasElement | null>(null)
const on = ref(false)
let frame = 0
let stop = () => {}

const inSeason = (d = new Date()) => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6)

onMounted(() => {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!inSeason() || connection?.saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const begin = () => {
    const el = canvas.value
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    on.value = true
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number }
    let w = 0, h = 0, flakes: Flake[] = []
    const make = (top = false): Flake => ({ x: Math.random() * w, y: top ? -10 : Math.random() * h, r: 1.2 + Math.random() * 2.6, vy: 18 + Math.random() * 34, sway: 8 + Math.random() * 18, phase: Math.random() * Math.PI * 2, a: .45 + Math.random() * .45 })
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight
      el.width = w * dpr; el.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(Math.min(90, (w * h) / 14000))
      flakes = Array.from({ length: count }, () => make())
    }
    resize()
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now
      ctx.clearRect(0, 0, w, h)
      // White flakes on the dark theme; soft ice-blue on the light page so they stay visible against #F7F7F5.
      const rgb = props.dark ? '255,255,255' : '176,196,220'
      for (const f of flakes) {
        f.y += f.vy * dt; f.phase += dt * .9
        const x = f.x + Math.sin(f.phase) * f.sway
        if (f.y - f.r > h) Object.assign(f, make(true))
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${rgb},${f.a})`; ctx.fill()
      }
      frame = requestAnimationFrame(draw)
    }
    const onVisibility = () => { cancelAnimationFrame(frame); if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw) } }
    window.addEventListener('resize', resize, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(draw)
    stop = () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVisibility) }
  }
  // Wait until the page is idle so the snow never delays first paint or the first tap.
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  setTimeout(() => (idle ? idle(begin, { timeout: 2000 }) : begin()), 1200)
})
onBeforeUnmount(() => stop())
</script>

<template>
  <canvas ref="canvas" class="snow" :class="{ 'is-on': on }" aria-hidden="true"></canvas>
</template>

<style scoped>
.snow { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 55; pointer-events: none; opacity: 0; transition: opacity 1.2s ease; }
.snow.is-on { opacity: 1; }
</style>
