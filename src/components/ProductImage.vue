<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import variants from '../data/image-variants.json'

// Serves resized WebP copies (see scripts/optimize-images.mjs) and keeps the original path as fallback.
const props = withDefaults(defineProps<{ src: string; alt: string; eager?: boolean; sizes?: string }>(), { sizes: '(max-width: 640px) 50vw, (max-width: 1200px) 33vw, 360px' })
const failed = ref(false)
const image = ref<HTMLImageElement>()
// An eager image can fail before Vue attaches the error handler.
onMounted(() => {
  if (image.value?.complete && !image.value.naturalWidth) failed.value = true
})
watch(() => props.src, () => { failed.value = false })
type Variant = { name: string; widths: number[]; ratio: number; white: boolean }
const variant = computed(() => failed.value ? undefined : (variants as Record<string, Variant>)[props.src])
const srcset = computed(() => variant.value?.widths.map(w => `/img/${variant.value!.name}-${w}.webp ${w}w`).join(', '))
// Photos on white get breathing room; full scenes fill their frame. Styles read data-photo.
const photo = computed(() => variant.value && !variant.value.white ? 'scene' : 'inset')
</script>

<template>
  <img ref="image"
    :src="failed ? '/brand/photo-unavailable.svg' : src" :srcset="srcset" :sizes="srcset ? sizes : undefined"
    :alt="failed && alt ? `${alt} — photo unavailable` : alt" :data-photo="photo"
    :loading="eager ? 'eager' : 'lazy'" :fetchpriority="eager ? 'high' : 'auto'" decoding="async" @error="failed = true"
  />
</template>
