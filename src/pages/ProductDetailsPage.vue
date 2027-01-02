<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CheckIcon, HeartIcon, MinusIcon, PlusIcon, ScaleIcon } from '@heroicons/vue/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/vue/24/solid'
import { useToast } from 'vue-toastification'
import { useCartStore } from '../stores/cartStore'
import { useRecentStore } from '../stores/recentStore'
import catalog from '../data/live-products'
import { publicProducts, productDescription } from '../lib/seo'
import { unitPrice } from '../lib/pricing'
import { COD_DELIVERY_FEE, categoryLabel, formatLKR, whatsappLink } from '../lib/store-config'
import { trackWhatsapp } from '../lib/ga4'
import { useProductActions } from '../composables/useProductActions'
import ProductImage from '../components/ProductImage.vue'
import ProductCard from '../components/ProductCard.vue'
import StockStatus from '../components/StockStatus.vue'

const productsData = computed(() => publicProducts(catalog))
const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const toast = useToast()
const recent = useRecentStore()
const { toggleWishlist, toggleCompare, wishlist, compare } = useProductActions()

const selectedColor = ref('')
const selectedImage = ref('')
const viewer = ref<HTMLDialogElement | null>(null)
const viewing = ref(false)
function openPhoto() {
  viewing.value = true
  viewer.value?.showModal()
}
const quantity = ref(1)
const colorError = ref(false)
const product = computed(() => productsData.value.find(item => item.id === Number(route.params.id)))
const gallery = computed(() => product.value ? [...new Set([product.value.thumbnail, ...(product.value.images || [])])] : [])
const maxQty = computed(() => Math.min(product.value?.stock ?? 99, 99))
const soldOut = computed(() => product.value?.stock === 0)
const validQuantity = computed(() => Number.isInteger(quantity.value) && quantity.value >= 1 && quantity.value <= maxQty.value)
const selectedUnitPrice = computed(() => product.value ? unitPrice(product.value, quantity.value) : 0)
const relatedProducts = computed(() => productsData.value.filter(item => item.category === product.value?.category && item.id !== product.value?.id).slice(0, 4))
// Browser-only history: shown after mount so prerendered markup hydrates cleanly.
const mounted = ref(false)
onMounted(() => {
  recent.load()
  if (product.value) recent.add(product.value)
  mounted.value = true
})
const recentlyViewed = computed(() => mounted.value ? recent.items.filter(item => item.id !== product.value?.id).slice(0, 4) : [])
const saved = computed(() => !!product.value && wishlist.isInWishlist(product.value.id))
// A kit and its soldered-headers version are separate products, linked by SKU.
const versions = computed(() => {
  const base = product.value?.sku.replace(/-SOLDERED$/, '')
  const pair = productsData.value.filter(item => item.sku === base || item.sku === `${base}-SOLDERED`)
  return pair.length > 1 ? pair.sort((a, b) => a.price - b.price) : []
})
const ask = computed(() => product.value ? whatsappLink(`Hello PRINTPRO3D, I have a question about ${product.value.title} (SKU ${product.value.sku}).`) : '')

watch(product, value => {
  viewer.value?.close()
  if (mounted.value && value) recent.add(value)
  selectedColor.value = ''
  selectedImage.value = value?.thumbnail || ''
  quantity.value = 1
  colorError.value = false
}, { immediate: true })

const chooseColor = (color: string) => { selectedColor.value = color; colorError.value = false; selectedImage.value = product.value?.colorImages?.[color as 'White' | 'Black' | 'Gray'] || product.value?.thumbnail || '' }
const setQty = (value: number) => { quantity.value = Math.min(Math.max(1, Math.round(value) || 1), maxQty.value) }
const updateQty = (event: Event) => {
  const input = event.target as HTMLInputElement
  setQty(input.valueAsNumber)
  input.value = String(quantity.value)
}
const ready = () => {
  if (!product.value || soldOut.value) return false
  if (!validQuantity.value) { toast.warning('Please enter a valid whole-number quantity.'); return false }
  if (product.value.colors && !selectedColor.value) { colorError.value = true; document.getElementById('purchase')?.scrollIntoView({ block: 'center' }); toast.warning('Please choose your colour.'); return false }
  if (!cart.addToCart({ id: product.value.id, color: selectedColor.value }, quantity.value)) { toast.warning('Please check the available quantity.'); return false }
  return true
}
const addToCart = () => { if (ready()) toast.success(`${product.value!.title} added to cart`) }
const buyNow = () => { if (ready()) router.push('/checkout') }

// Mobile: keep price and actions reachable once the main buttons scroll away.
const actions = ref<HTMLElement | null>(null)
const showDock = ref(false)
let observer: IntersectionObserver | null = null
onMounted(() => {
  observer = new IntersectionObserver(([entry]) => { showDock.value = !!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0 })
  if (actions.value) observer.observe(actions.value)
})
watch(actions, (next, previous) => {
  if (previous) observer?.unobserve(previous)
  showDock.value = false
  if (next) observer?.observe(next)
})
watch(showDock, value => document.documentElement.style.setProperty('--dock', value ? '76px' : '0px'))
onBeforeUnmount(() => { observer?.disconnect(); document.documentElement.style.removeProperty('--dock') })
</script>

<template>
  <div class="pdp">
    <div v-if="product" class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb">
        <router-link to="/">Home</router-link><span aria-hidden="true">/</span>
        <router-link :to="{ path: '/products', query: { category: product.category } }">{{ categoryLabel(product.category) }}</router-link><span aria-hidden="true">/</span>
        <span aria-current="page" class="truncate">{{ product.title }}</span>
      </nav>

      <section class="pdp-grid">
        <div class="gallery">
          <button class="gallery-main" type="button" aria-haspopup="dialog" :aria-label="'Enlarge photo of ' + product.title" @click="openPhoto">
            <ProductImage eager :src="selectedImage" :alt="product.title" sizes="(max-width: 1024px) 100vw, 55vw" class="gallery-img" />
            <span class="photo-label t-small">Enlarge ↗</span>
          </button>
          <dialog ref="viewer" class="photo-viewer" :aria-label="product.title" @close="viewing = false">
            <div class="photo-tools">
              <button type="button" class="btn btn-line" autofocus @click="viewer?.close()">Close</button>
            </div>
            <div v-if="viewing" class="photo-scroll" tabindex="0" role="region" aria-label="Enlarged photo, scroll to explore">
              <ProductImage eager :src="selectedImage" :alt="product.title" sizes="(max-width: 720px) 720px, 96vw" />
            </div>
          </dialog>
          <div v-if="gallery.length > 1" class="gallery-thumbs rail" role="group" aria-label="Product photos">
            <button v-for="(image, index) in gallery" :key="image" type="button" :aria-label="`Show photo ${index + 1} of ${gallery.length}`" :aria-pressed="selectedImage === image" :class="{ 'is-on': selectedImage === image }" @click="selectedImage = image">
              <ProductImage :src="image" alt="" sizes="80px" />
            </button>
          </div>
          <section v-if="product.video" class="mt-8">
            <h2 class="t-h3">Watch it working</h2>
            <video :key="product.video" controls playsinline preload="none" :poster="product.thumbnail" :aria-label="`${product.title} working demo`" class="mt-4 max-h-[32rem] w-full rounded-[var(--radius-l)] bg-black">
              <source :src="product.video" type="video/mp4" />
              <a :href="product.video">Watch the demo video</a>
            </video>
          </section>
        </div>

        <div class="buy">
          <p class="t-label">{{ categoryLabel(product.category) }}<template v-if="product.badge"> <span class="badge">{{ product.badge }}</span></template></p>
          <h1 class="buy-title">{{ product.title }}</h1>
          <p class="t-small t-muted mt-2">SKU {{ product.sku }}</p>
          <div class="buy-price">
            <p class="tabular">{{ formatLKR(selectedUnitPrice) }}<span v-if="quantity > 1" class="each"> each</span></p>
            <StockStatus :stock="product.stock" />
          </div>
          <div v-if="product.bulkMin && product.bulkPrice != null" class="bulk">
            <p class="font-medium">{{ product.bulkMin }} or more: {{ formatLKR(product.bulkPrice) }} each</p>
            <p class="t-small t-muted mt-1">Below {{ product.bulkMin }}: {{ formatLKR(product.price) }} each. Mix colours — the discount applies automatically in your cart.</p>
          </div>
          <p class="buy-desc">{{ productDescription(product) }}</p>
          <ul v-if="product.features?.length" class="features"><li v-for="feature in product.features" :key="feature"><CheckIcon class="h-4 w-4 shrink-0" />{{ feature }}</li></ul>
          <p v-if="product.photoNote" class="t-small t-muted mt-4">{{ product.photoNote }}</p>

          <div id="purchase" class="purchase">
            <nav v-if="versions.length" aria-label="Kit version">
              <p class="t-label mb-2">Version</p>
              <div class="flex flex-wrap gap-2"><router-link v-for="item in versions" :key="item.id" :to="`/products/${item.id}`" :aria-current="item.id === product.id ? 'page' : undefined" :class="['chip', 'version', { 'is-on': item.id === product.id }]">{{ item.sku.endsWith('-SOLDERED') ? 'Soldered headers + breadboard' : 'Standard kit' }} · {{ formatLKR(item.price) }}</router-link></div>
            </nav>
            <fieldset v-if="product.colors?.length" :class="{ 'has-error': colorError }">
              <legend class="t-label mb-2">Colour<span v-if="selectedColor" class="text-[var(--ink)]">: {{ selectedColor }}</span></legend>
              <div class="flex flex-wrap gap-2"><button v-for="color in product.colors" :key="color" type="button" :aria-pressed="selectedColor === color" :class="['chip', { 'is-on': selectedColor === color }]" @click="chooseColor(color)">{{ color }}</button></div>
              <p v-if="colorError" class="mt-2 text-sm text-[var(--danger)]" role="alert">Choose a colour to continue.</p>
            </fieldset>
            <div class="qty-row">
              <span id="qty-label" class="t-label">Quantity</span>
              <div class="stepper" role="group" aria-labelledby="qty-label">
                <button type="button" aria-label="Decrease quantity" :disabled="soldOut || quantity <= 1" @click="setQty(quantity - 1)"><MinusIcon class="h-4 w-4" /></button>
                <input :value="quantity" type="number" min="1" :max="maxQty" step="1" inputmode="numeric" aria-label="Quantity" :disabled="soldOut" class="tabular" @change="updateQty" />
                <button type="button" aria-label="Increase quantity" :disabled="soldOut || quantity >= maxQty" @click="setQty(quantity + 1)"><PlusIcon class="h-4 w-4" /></button>
              </div>
            </div>
            <p v-if="quantity > 1 && validQuantity && !soldOut" class="t-small tabular" role="status">
              Item subtotal · {{ quantity }} × {{ formatLKR(selectedUnitPrice) }} = <strong>{{ formatLKR(quantity * selectedUnitPrice) }}</strong>
            </p>
            <p v-if="product.id === 8" class="t-small t-muted">10 slots per rack · Fits 1:64 cars · Combine more racks as your collection grows. Rack only: cars shown in the photos are not included.</p>
          </div>

          <div ref="actions" class="actions">
            <button :disabled="soldOut || !validQuantity" class="btn btn-ink btn-lg" @click="addToCart">{{ soldOut ? 'Sold out' : 'Add to cart' }}</button>
            <button :disabled="soldOut || !validQuantity" class="btn btn-accent btn-lg" @click="buyNow">Buy now</button>
          </div>
          <div class="secondary">
            <button type="button" :aria-pressed="saved" @click="toggleWishlist(product)"><HeartSolid v-if="saved" class="h-5 w-5 text-[var(--accent)]" /><HeartIcon v-else class="h-5 w-5" />{{ saved ? 'Saved' : 'Save' }}</button>
            <button type="button" :aria-pressed="compare.has(product.id)" @click="toggleCompare(product)"><ScaleIcon class="h-5 w-5" />{{ compare.has(product.id) ? 'In compare' : 'Compare' }}</button>
            <a :href="ask" target="_blank" rel="noopener noreferrer" @click="trackWhatsapp('product_inquiry', String(product.id))">Ask on WhatsApp</a>
          </div>

          <dl class="facts">
            <div><dt>Delivery</dt><dd>Islandwide</dd></div>
            <div><dt>Cash on delivery</dt><dd>{{ formatLKR(COD_DELIVERY_FEE) }} delivery</dd></div>
            <div><dt>Bank deposit</dt><dd>Free delivery</dd></div>
            <div><dt>Warranty</dt><dd><router-link to="/warranty">See warranty policy</router-link></dd></div>
          </dl>
        </div>
      </section>

      <section v-if="relatedProducts.length" class="more" aria-labelledby="related-title">
        <h2 id="related-title" class="t-h2">More in {{ categoryLabel(product.category) }}</h2>
        <div class="more-grid"><ProductCard v-for="item in relatedProducts" :key="item.id" :product="item" /></div>
      </section>

      <section v-if="recentlyViewed.length" class="recent" aria-labelledby="recent-title">
        <h2 id="recent-title" class="t-h3">Recently viewed</h2>
        <div class="rail mt-4">
          <router-link v-for="item in recentlyViewed" :key="`recent-${item.id}`" :to="`/products/${item.id}`" class="recent-item">
            <ProductImage :src="item.thumbnail" :alt="item.title" sizes="72px" class="recent-img" />
            <span class="min-w-0"><span class="block truncate text-sm font-medium">{{ item.title }}</span><span class="tabular t-small t-muted">{{ formatLKR(item.price) }}</span></span>
          </router-link>
        </div>
      </section>

      <transition name="dock">
        <div v-if="showDock" class="dock" role="region" aria-label="Quick purchase">
          <div class="min-w-0"><p class="truncate text-sm font-medium">{{ product.title }}</p><p class="tabular font-semibold">{{ formatLKR(selectedUnitPrice) }}<span v-if="quantity > 1"> each</span></p></div>
          <button :disabled="soldOut || !validQuantity" class="btn btn-ink" @click="addToCart">{{ soldOut ? 'Sold out' : 'Add' }}</button>
          <button :disabled="soldOut || !validQuantity" class="btn btn-accent" @click="buyNow">Buy now</button>
        </div>
      </transition>
    </div>

    <div v-else class="wrap py-24 text-center">
      <h1 class="t-h1">Product not found</h1>
      <p class="t-lead mx-auto mt-4 max-w-md">This product may have been removed or the link is incorrect.</p>
      <router-link to="/products" class="btn btn-ink mt-8">Browse products</router-link>
    </div>
  </div>
</template>

<style scoped>
.pdp { padding-block: 20px 96px; }
.crumbs { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: .8125rem; color: var(--muted); }
.crumbs a { color: var(--muted); white-space: nowrap; min-height: 32px; display: inline-flex; align-items: center; }
.crumbs a:hover { color: var(--ink); }
.crumbs [aria-current] { color: var(--ink); min-width: 0; }
.pdp-grid { display: grid; gap: 28px; margin-top: 12px; }
.pdp-grid > * { min-width: 0; }
@media (min-width: 1024px) { .pdp-grid { grid-template-columns: minmax(0, 1.25fr) minmax(360px, 1fr); gap: 56px; align-items: start; } }
.photo-label { position: absolute; bottom: 10px; right: 10px; padding: 5px 10px; border-radius: var(--radius-m); color: var(--ink); background: var(--surface); border: 1px solid var(--line); }
.photo-viewer { width: min(96vw, 1100px); margin: auto; border-radius: var(--radius-l); background: var(--surface); }
.photo-tools { display: flex; justify-content: flex-end; padding: 8px; }
.photo-scroll { overflow: auto; max-height: 76dvh; overscroll-behavior: contain; background: white; }
.photo-scroll :deep(img) { width: 100%; min-width: 720px; max-width: none; }
.gallery-main { position: relative; display: block; width: 100%; cursor: zoom-in; background: #fff; border: 1px solid var(--line); border-radius: var(--radius-l); overflow: hidden; aspect-ratio: 1; }
.gallery-img { width: 100%; height: 100%; object-fit: contain; padding: 6%; }
.gallery-img[data-photo="scene"] { padding: 0; }
.gallery-thumbs { margin-top: 10px; gap: 8px; }
.gallery-thumbs button { flex: 0 0 72px; height: 72px; padding: 4px; border-radius: 8px; border: 1px solid var(--line); background: #fff; }
.gallery-thumbs button.is-on { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
.gallery-thumbs :deep(img) { width: 100%; height: 100%; object-fit: contain; }
@media (min-width: 1024px) { .buy { position: sticky; top: 96px; } }
.badge { display: inline-block; margin-left: 6px; padding: 2px 7px; border-radius: 4px; background: var(--ink); color: var(--bg); font-size: .72rem; font-weight: 500; vertical-align: 1px; }
.buy-title { margin: 8px 0 0; font-size: clamp(1.6rem, 2.8vw, 2.4rem); line-height: 1.08; letter-spacing: -.03em; font-weight: 600; }
.buy-price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; margin-top: 20px; }
.buy-price p { margin: 0; font-size: 1.75rem; font-weight: 600; letter-spacing: -.02em; }
.each { font-size: 1rem; font-weight: 400; color: var(--muted); }
.bulk { margin-top: 14px; padding: 12px 14px; border-left: 2px solid var(--accent); background: var(--surface); font-size: .925rem; }
.buy-desc { margin-top: 20px; max-width: 60ch; font-size: 1rem; line-height: 1.65; color: var(--muted); }
.features { margin: 18px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.features li { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: .925rem; }
.features svg { color: var(--accent); }
.purchase { display: grid; gap: 18px; margin-top: 24px; scroll-margin-top: 120px; }
.purchase fieldset { border: 0; padding: 0; margin: 0; }
.has-error .chip { border-color: var(--danger); }
.chip { min-height: 44px; padding: 0 16px; border: 1px solid var(--line-strong); border-radius: 8px; font-weight: 500; color: var(--ink); background: var(--surface); }
.version { display: inline-flex; align-items: center; }
.chip.is-on { border-color: var(--ink); background: var(--ink); color: var(--bg); }
.qty-row { display: flex; align-items: center; gap: 14px; }
.stepper { display: inline-flex; align-items: center; height: 48px; border: 1px solid var(--line-strong); border-radius: 8px; background: var(--surface); }
.stepper button { display: grid; place-items: center; width: 46px; height: 100%; color: var(--ink); }
.stepper button:disabled { opacity: .3; }
.stepper input { width: 48px; height: 100%; border: 0; background: transparent; text-align: center; font: inherit; font-weight: 550; color: var(--ink); -moz-appearance: textfield; }
.stepper input::-webkit-inner-spin-button { appearance: none; }
.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 24px; }
.secondary { display: flex; flex-wrap: wrap; gap: 4px 20px; margin-top: 14px; }
.secondary :is(button, a) { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; font-size: .9rem; font-weight: 500; color: var(--ink); }
.secondary a { text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); }
.facts { display: grid; grid-template-columns: 1fr 1fr; margin: 28px 0 0; border-top: 1px solid var(--line); }
.facts div { padding: 14px 0; border-bottom: 1px solid var(--line); }
.facts div:nth-child(odd) { padding-right: 12px; }
.facts dt { font-size: .78rem; color: var(--muted); }
.facts dd { margin: 2px 0 0; font-size: .925rem; font-weight: 500; }
.facts a { text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); }
.more { margin-top: 96px; padding-top: 48px; border-top: 1px solid var(--line); }
.more-grid { display: grid; gap: 12px; margin-top: 24px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 1024px) { .more-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; } }
.recent { margin-top: 56px; }
.recent-item { display: flex; flex: 0 0 min(280px, 78vw); align-items: center; gap: 12px; padding: 10px; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface); color: var(--ink); }
.recent-item:hover { border-color: var(--line-strong); }
.recent-img { width: 56px; height: 56px; flex-shrink: 0; object-fit: contain; background: #fff; border-radius: 6px; }
.dock { position: fixed; left: 0; right: 0; bottom: 0; z-index: 65; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 8px; padding: 10px 12px max(10px, env(safe-area-inset-bottom)); background: var(--surface); border-top: 1px solid var(--line); box-shadow: 0 -10px 30px -18px rgb(0 0 0 / .35); }
.dock p { margin: 0; }
.dock .btn { min-height: 48px; padding: 0 16px; }
@media (min-width: 1024px) { .dock { display: none; } }
.dock-enter-active, .dock-leave-active { transition: transform .22s var(--ease); }
.dock-enter-from, .dock-leave-to { transform: translateY(100%); }
</style>
