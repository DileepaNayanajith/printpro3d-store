<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import catalog from '../data/live-products'
import { publicProducts } from '../lib/seo'
import { categoryLabel, formatLKR } from '../lib/store-config'
import { trackSearch } from '../lib/ga4'

const props = withDefaults(defineProps<{ autofocus?: boolean; id?: string }>(), { id: 'store-search' })
const emit = defineEmits<{ done: [] }>()
const router = useRouter()
const route = useRoute()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const open = ref(false)
const activeIndex = ref(-1)
const input = ref<HTMLInputElement | null>(null)
watch(() => route.query.q, q => { query.value = typeof q === 'string' ? q : '' })

const products = publicProducts(catalog)
const suggestions = computed(() => {
  const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  return products
    .map(product => {
      const haystack = `${product.title} ${product.sku} ${categoryLabel(product.category)}`.toLowerCase()
      if (!terms.every(term => haystack.includes(term))) return null
      const score = product.title.toLowerCase().startsWith(terms[0]!) ? 0 : 1
      return { product, score }
    })
    .filter((match): match is { product: typeof products[number]; score: number } => !!match)
    .sort((a, b) => a.score - b.score)
    .slice(0, 6)
    .map(match => match.product)
})
watch(suggestions, () => { activeIndex.value = -1 })

const submit = () => {
  const q = query.value.trim()
  trackSearch(q)
  open.value = false
  emit('done')
  return router.push({ path: '/products', query: q ? { q } : {} })
}
const go = (id: number) => { open.value = false; emit('done'); return router.push(`/products/${id}`) }
const onKey = (event: KeyboardEvent) => {
  if (!suggestions.value.length) return
  if (event.key === 'ArrowDown') { event.preventDefault(); open.value = true; activeIndex.value = (activeIndex.value + 1) % suggestions.value.length }
  else if (event.key === 'ArrowUp') { event.preventDefault(); activeIndex.value = (activeIndex.value - 1 + suggestions.value.length) % suggestions.value.length }
  else if (event.key === 'Enter' && activeIndex.value >= 0) { event.preventDefault(); go(suggestions.value[activeIndex.value]!.id) }
  else if (event.key === 'Escape') { open.value = false }
}
const clear = () => { query.value = ''; input.value?.focus() }
defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <form class="search" role="search" @submit.prevent="submit" @focusout="event => { if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) open = false }">
    <MagnifyingGlassIcon class="search-icon" aria-hidden="true" />
    <input
      :id="props.id" ref="input" v-model="query" type="search" :autofocus="autofocus" autocomplete="off" enterkeyhint="search"
      placeholder="Search boards, sensors, drones…" aria-label="Search products" role="combobox"
      :aria-expanded="open && suggestions.length > 0" :aria-controls="`${props.id}-list`" aria-autocomplete="list"
      :aria-activedescendant="activeIndex >= 0 ? `${props.id}-opt-${activeIndex}` : undefined"
      @focus="open = true" @input="open = true" @keydown="onKey"
    />
    <button v-if="query" type="button" class="search-clear" aria-label="Clear search" @click="clear"><XMarkIcon class="h-4 w-4" /></button>
    <ul v-if="open && suggestions.length" :id="`${props.id}-list`" role="listbox" class="search-list" aria-label="Suggested products">
      <li v-for="(product, index) in suggestions" :id="`${props.id}-opt-${index}`" :key="product.id" role="option" :aria-selected="index === activeIndex">
        <button type="button" :class="['search-option', { 'is-active': index === activeIndex }]" tabindex="-1" @mousedown.prevent @click="go(product.id)">
          <img :src="product.thumbnail" alt="" width="40" height="40" loading="lazy" />
          <span class="min-w-0 flex-1"><span class="block truncate">{{ product.title }}</span><span class="t-label">{{ categoryLabel(product.category) }}</span></span>
          <span class="tabular text-sm font-medium">{{ formatLKR(product.price) }}</span>
        </button>
      </li>
      <li role="presentation"><button type="submit" class="search-all" tabindex="-1" @mousedown.prevent>See all results for “{{ query.trim() }}”</button></li>
    </ul>
  </form>
</template>

<style scoped>
.search { position: relative; display: flex; align-items: center; width: 100%; }
.search-icon { position: absolute; left: 12px; width: 18px; height: 18px; color: var(--muted); pointer-events: none; }
input { width: 100%; height: 44px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-2); padding: 0 40px 0 38px; color: var(--ink); font: inherit; font-size: 16px; outline: none; transition: border-color .15s, background-color .15s; }
@media (min-width: 1024px) { input { font-size: .9rem; } }
input::placeholder { color: #8a8a87; }
input:focus { border-color: var(--ink); background: var(--surface); }
input::-webkit-search-cancel-button { display: none; }
.search-clear { position: absolute; right: 6px; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 6px; color: var(--muted); }
.search-clear:hover { color: var(--ink); }
.search-list { position: absolute; z-index: 70; top: calc(100% + 6px); left: 0; right: 0; margin: 0; padding: 6px; list-style: none; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; box-shadow: var(--shadow-2); }
.search-option { display: flex; width: 100%; align-items: center; gap: 12px; padding: 8px; border-radius: 6px; text-align: left; font-size: .9rem; color: var(--ink); }
.search-option img { width: 40px; height: 40px; object-fit: contain; background: #fff; border-radius: 6px; flex-shrink: 0; }
.search-option:hover, .search-option.is-active { background: var(--surface-2); }
.search-all { width: 100%; margin-top: 4px; padding: 10px 8px; border-top: 1px solid var(--line); text-align: left; font-size: .85rem; font-weight: 500; color: var(--accent-ink); }
</style>
