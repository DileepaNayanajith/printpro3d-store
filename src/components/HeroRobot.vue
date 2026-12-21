<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { HeroHandle } from '../lib/hero-robot'

// Shows a pre-rendered still first; the live WebGL scene fades in only when it is worth it.
const stage = ref<HTMLElement | null>(null)
const live = ref(false)
let handle: HeroHandle | null = null
let observer: IntersectionObserver | null = null
let cancelled = false
let removeIntent = () => {}

const canRender = () => {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return false
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}
const onVisibility = () => handle?.setActive(!document.hidden && visible)
let visible = true

onMounted(() => {
  if (!stage.value) return
  const start = async () => {
    if (cancelled || !stage.value || !canRender()) return
    try {
      const { mountHeroRobot } = await import('../lib/hero-robot')
      if (cancelled || !stage.value) return
      handle = mountHeroRobot(stage.value, {
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onFirstFrame: () => { live.value = true },
      })
      observer = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; handle?.setActive(visible && !document.hidden) }, { threshold: 0.05 })
      observer.observe(stage.value)
      document.addEventListener('visibilitychange', onVisibility)
    } catch { live.value = false }
  }
  // The poster already shows the same robot, so the 3D scene (Three.js is ~140 kB gzipped) loads only once
  // the visitor shows intent: moving the pointer, touching, scrolling or using the keyboard. First paint and
  // interaction stay fast on low-end phones, and the scene is live long before anyone tries to drag it.
  const events = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const
  const go = () => { removeIntent(); void start() }
  removeIntent = () => events.forEach(e => window.removeEventListener(e, go))
  events.forEach(e => window.addEventListener(e, go, { passive: true, once: true }))
})
onBeforeUnmount(() => { cancelled = true; removeIntent(); observer?.disconnect(); document.removeEventListener('visibilitychange', onVisibility); handle?.dispose() })
</script>

<template>
  <div class="hero-stage" :class="{ 'is-live': live }">
    <picture class="hero-poster" aria-hidden="true">
      <source srcset="/hero/robot.avif" type="image/avif" />
      <img src="/hero/robot.webp" alt="" width="1000" height="1056" fetchpriority="high" decoding="async" />
    </picture>
    <div ref="stage" class="hero-canvas" role="img" aria-label="An orange 3D printed desk robot on a printer build plate. Drag to turn it."></div>
    <p class="hero-hint" aria-hidden="true">Drag to turn</p>
  </div>
</template>

<style scoped>
.hero-stage { position: relative; width: 100%; height: 100%; min-height: 340px; }
.hero-poster img, .hero-canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.hero-poster img { object-fit: contain; transition: opacity .6s var(--ease); }
.hero-canvas { opacity: 0; transition: opacity .6s var(--ease); touch-action: pan-y; cursor: grab; }
.hero-canvas:active { cursor: grabbing; }
.hero-canvas :deep(canvas) { display: block; width: 100% !important; height: 100% !important; }
.is-live .hero-canvas { opacity: 1; }
.is-live .hero-poster img { opacity: 0; }
.hero-hint { position: absolute; left: 50%; transform: translateX(-50%); bottom: 2%; margin: 0; font-size: .75rem; color: var(--muted); opacity: 0; transition: opacity .6s .8s; pointer-events: none; }
.is-live .hero-hint { opacity: 1; }
.dark-theme .hero-poster img { filter: brightness(.92); }
</style>
