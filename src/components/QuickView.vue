<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { MinusIcon, PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import catalog from '../data/live-products'
import { productDescription } from '../lib/seo'
import { unitPrice } from '../lib/pricing'
import { categoryLabel, formatLKR } from '../lib/store-config'
import { closeQuickView, quickViewId } from '../composables/useQuickView'
import { useProductActions } from '../composables/useProductActions'
import ProductImage from './ProductImage.vue'
import StockStatus from './StockStatus.vue'

const dialog = ref<HTMLDialogElement | null>(null)
const router = useRouter()
const { cart, compare, isSoldOut, toggleCompare } = useProductActions()
const product = computed(() => catalog.find(p => p.id === quickViewId.value))
const image = ref(''), color = ref(''), quantity = ref(1), error = ref('')
const maxQty = computed(() => Math.min(product.value?.stock ?? 99, 99))
const soldOut = computed(() => !!product.value && isSoldOut(product.value))
const price = computed(() => product.value ? unitPrice(product.value, quantity.value) : 0)

watch(quickViewId, id => {
  if (id == null) { dialog.value?.open && dialog.value.close(); return }
  image.value = product.value?.thumbnail || ''; color.value = ''; quantity.value = 1; error.value = ''
  if (!dialog.value?.open) dialog.value?.showModal()
})
const chooseColor = (value: string) => { color.value = value; error.value = ''; image.value = product.value?.colorImages?.[value as 'White' | 'Black' | 'Gray'] || image.value }
const validate = () => {
  if (!product.value || soldOut.value) return false
  if (product.value.colors?.length && !color.value) { error.value = 'Choose a colour first.'; return false }
  if (!cart.addToCart({ id: product.value.id, color: color.value }, quantity.value)) { error.value = 'That quantity is more than we have available.'; return false }
  return true
}
const add = () => { if (validate()) closeQuickView() }
const buy = () => { if (validate()) { closeQuickView(); router.push('/checkout') } }
const details = () => { const id = product.value?.id; closeQuickView(); router.push(`/products/${id}`) }
</script>

<template>
  <dialog ref="dialog" class="qv" aria-labelledby="qv-title" @close="closeQuickView" @click="event => { if (event.target === event.currentTarget) closeQuickView() }">
    <div v-if="product" class="qv-grid">
      <div class="qv-media">
        <ProductImage :src="image" :alt="product.title" eager class="qv-img" />
        <div v-if="product.images?.length" class="qv-thumbs rail">
          <button v-for="(src, index) in product.images.slice(0, 6)" :key="src" type="button" :aria-label="`Show photo ${index + 1}`" :aria-pressed="image === src" :class="{ 'is-on': image === src }" @click="image = src"><img :src="src" alt="" loading="lazy" /></button>
        </div>
      </div>
      <div class="qv-info">
        <button class="icon-button qv-close" aria-label="Close quick view" @click="closeQuickView"><XMarkIcon class="h-5 w-5" /></button>
        <p class="t-label">{{ categoryLabel(product.category) }}</p>
        <h2 id="qv-title" class="t-h3 mt-1 pr-10">{{ product.title }}</h2>
        <div class="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1"><p class="tabular text-xl font-semibold">{{ formatLKR(price) }}</p><StockStatus :stock="product.stock" /></div>
        <p v-if="product.bulkMin && product.bulkPrice" class="mt-1 text-sm text-[var(--accent-ink)]">{{ product.bulkMin }} or more: {{ formatLKR(product.bulkPrice) }} each</p>
        <p class="qv-desc">{{ productDescription(product) }}</p>
        <fieldset v-if="product.colors?.length" class="mt-4">
          <legend class="t-label mb-2">Colour</legend>
          <div class="flex flex-wrap gap-2"><button v-for="c in product.colors" :key="c" type="button" :aria-pressed="color === c" :class="['chip', { 'is-on': color === c }]" @click="chooseColor(c)">{{ c }}</button></div>
        </fieldset>
        <div v-if="!soldOut" class="mt-4 flex items-center gap-3">
          <span class="t-label">Quantity</span>
          <div class="stepper">
            <button type="button" aria-label="Decrease quantity" :disabled="quantity <= 1" @click="quantity--"><MinusIcon class="h-4 w-4" /></button>
            <span class="tabular" aria-live="polite">{{ quantity }}</span>
            <button type="button" aria-label="Increase quantity" :disabled="quantity >= maxQty" @click="quantity++"><PlusIcon class="h-4 w-4" /></button>
          </div>
        </div>
        <p v-if="error" role="alert" class="mt-3 text-sm text-[var(--danger)]">{{ error }}</p>
        <div class="mt-5 grid grid-cols-2 gap-2">
          <button class="btn btn-ink" :disabled="soldOut" @click="add">{{ soldOut ? 'Sold out' : 'Add to cart' }}</button>
          <button class="btn btn-accent" :disabled="soldOut" @click="buy">Buy now</button>
        </div>
        <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <button class="link" @click="details">View full details</button>
          <button class="link" :aria-pressed="compare.has(product.id)" @click="toggleCompare(product)">{{ compare.has(product.id) ? 'Remove from compare' : 'Add to compare' }}</button>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.qv { margin: auto; width: min(920px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); padding: 0; border: 0; border-radius: var(--radius-l); background: var(--surface); box-shadow: 0 30px 80px -20px rgb(0 0 0 / .45); overflow: auto; }
.qv[open] { animation: qv-in .22s var(--ease); }
@keyframes qv-in { from { opacity: 0; transform: translateY(8px) scale(.99); } }
.qv-grid { display: grid; grid-template-columns: 1fr; }
@media (min-width: 768px) { .qv-grid { grid-template-columns: 1.05fr 1fr; } }
.qv-media { background: #fff; padding: 20px; border-right: 1px solid var(--line); }
.qv-img { width: 100%; aspect-ratio: 1; object-fit: contain; max-height: 52vh; }
.qv-thumbs { margin-top: 12px; gap: 8px; }
.qv-thumbs button { flex: 0 0 56px; height: 56px; border: 1px solid #e7e7e7; border-radius: 6px; padding: 3px; background: #fff; }
.qv-thumbs button.is-on { border-color: #111; }
.qv-thumbs img { width: 100%; height: 100%; object-fit: contain; }
.qv-info { position: relative; padding: 28px 24px 24px; }
.qv-close { position: absolute; right: 12px; top: 12px; }
.qv-desc { margin-top: 14px; font-size: .925rem; line-height: 1.6; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
.chip { min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 8px; font-size: .9rem; font-weight: 500; color: var(--ink); }
.chip.is-on { border-color: var(--ink); background: var(--ink); color: var(--bg); }
.stepper { display: inline-flex; align-items: center; border: 1px solid var(--line-strong); border-radius: 8px; }
.stepper button { display: grid; place-items: center; width: 44px; height: 44px; color: var(--ink); }
.stepper button:disabled { opacity: .35; }
.stepper span { min-width: 32px; text-align: center; font-weight: 550; }
.link { color: var(--ink); text-decoration: underline; text-decoration-color: var(--line-strong); text-underline-offset: 3px; min-height: 32px; }
.link:hover { text-decoration-color: var(--accent); }
@media (max-width: 767px) { .qv { margin: auto auto 0; width: 100vw; max-width: 100vw; border-radius: 14px 14px 0 0; max-height: 92dvh; } .qv-media { border-right: 0; border-bottom: 1px solid var(--line); padding: 12px; } .qv-img { max-height: 34vh; } .qv-info { padding: 20px 16px 24px; } }
</style>
