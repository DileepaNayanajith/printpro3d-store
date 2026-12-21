<script setup lang="ts">
import { computed } from 'vue'
import { EyeIcon, HeartIcon, ShoppingBagIcon } from '@heroicons/vue/24/outline'
import { HeartIcon as HeartSolid } from '@heroicons/vue/24/solid'
import ProductImage from './ProductImage.vue'
import StockStatus from './StockStatus.vue'
import { categoryLabel, formatLKR } from '../lib/store-config'
import { useProductActions } from '../composables/useProductActions'
import { openQuickView } from '../composables/useQuickView'
import type catalog from '../data/live-products'

type Product = typeof catalog[number]
const props = withDefaults(defineProps<{ product: Product; eager?: boolean; headingLevel?: 'h2' | 'h3' }>(), { headingLevel: 'h3' })
const { addToCart, buyNow, toggleWishlist, needsChoice, isSoldOut, wishlist } = useProductActions()
const soldOut = computed(() => isSoldOut(props.product))
const saved = computed(() => wishlist.isInWishlist(props.product.id))
const link = computed(() => `/products/${props.product.id}`)
</script>

<template>
  <article class="product-card card">
    <div class="card-media">
      <router-link :to="link" class="card-photo" tabindex="-1" aria-hidden="true">
        <ProductImage :src="product.thumbnail" :alt="''" :eager="eager" class="card-img" />
      </router-link>
      <span v-if="product.badge && !soldOut" class="card-badge">{{ product.badge }}</span>
      <span v-if="soldOut" class="card-badge is-muted">Sold out</span>
      <button type="button" :class="['card-icon card-save', { 'is-on': saved }]" :aria-pressed="saved" :aria-label="saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`" @click="toggleWishlist(product)">
        <HeartSolid v-if="saved" class="h-[18px] w-[18px]" /><HeartIcon v-else class="h-[18px] w-[18px]" />
      </button>
      <button type="button" class="card-icon card-quick" :aria-label="`Quick view ${product.title}`" @click="openQuickView(product.id)"><EyeIcon class="h-[18px] w-[18px]" /><span class="card-quick-text">Quick view</span></button>
    </div>
    <div class="card-body">
      <p class="card-cat">{{ categoryLabel(product.category) }}</p>
      <component :is="headingLevel" class="card-title"><router-link :to="link">{{ product.title }}</router-link></component>
      <div class="card-meta">
        <p class="card-price tabular">{{ formatLKR(product.price) }}</p>
        <StockStatus :stock="product.stock" />
      </div>
      <p v-if="product.bulkPrice && product.bulkMin" class="card-note">{{ product.bulkMin }}+ for {{ formatLKR(product.bulkPrice) }} each</p>
      <div class="card-actions">
        <button type="button" :class="['btn btn-ink btn-sm card-add', { 'is-icon': !soldOut && !needsChoice(product) }]" :disabled="soldOut" :aria-label="!soldOut && !needsChoice(product) ? `Add to cart: ${product.title}` : undefined" @click="addToCart(product)">
          <template v-if="soldOut">Sold out</template>
          <template v-else-if="needsChoice(product)"><span class="max-sm:hidden">Choose colour</span><span class="sm:hidden">Choose</span></template>
          <template v-else><span class="max-sm:hidden">Add to cart</span><ShoppingBagIcon class="add-icon sm:hidden" aria-hidden="true" /></template>
        </button>
        <button type="button" class="btn btn-line btn-sm" :disabled="soldOut" @click="buyNow(product)">Buy now</button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.card { position: relative; display: flex; flex-direction: column; min-width: 0; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-m); transition: border-color .2s var(--ease), box-shadow .25s var(--ease); }
.card:hover { border-color: var(--line-strong); box-shadow: var(--shadow-2); }
.card-media { position: relative; aspect-ratio: 1; overflow: hidden; border-radius: calc(var(--radius-m) - 1px) calc(var(--radius-m) - 1px) 0 0; background: #fff; }
.card-photo { display: block; height: 100%; }
.card-img { width: 100%; height: 100%; object-fit: contain; padding: 10%; transition: transform .5s var(--ease); }
.card-img[data-photo="scene"] { padding: 0; object-fit: cover; }
.card:hover .card-img { transform: scale(1.035); }
.card-badge { position: absolute; left: 10px; top: 10px; max-width: calc(100% - 64px); padding: 4px 8px; border-radius: 4px; background: #111; color: #f2f2f0; font-size: .72rem; font-weight: 500; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-badge.is-muted { background: #e9e9e6; color: #4a4a4a; }
.card-icon { position: absolute; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; min-width: 36px; border-radius: 8px; background: rgb(255 255 255 / .92); color: #111; border: 1px solid #e7e7e7; transition: opacity .2s var(--ease), transform .2s var(--ease), color .15s; }
.card-save { right: 8px; top: 8px; }
.card-save.is-on { color: var(--accent); }
.card-quick { right: 8px; bottom: 8px; padding: 0 10px; font-size: .8rem; font-weight: 500; }
@media (hover: hover) and (min-width: 768px) {
  .card-quick { opacity: 0; transform: translateY(4px); }
  .card:hover .card-quick, .card-quick:focus-visible { opacity: 1; transform: none; }
}
@media (max-width: 767px) { .card-quick-text { display: none; } .card-quick { padding: 0; width: 36px; } }
.card-body { display: flex; flex: 1; flex-direction: column; padding: 14px 14px 14px; border-top: 1px solid var(--line); }
.card-cat { font-size: .75rem; color: var(--muted); margin: 0; }
.card-title { margin: 4px 0 0; font-size: .95rem; font-weight: 550; line-height: 1.3; letter-spacing: -.01em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.6em; }
.card-title a { color: var(--ink); }
.card-meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 10px; margin-top: 10px; }
.card-price { margin: 0; font-size: 1.05rem; font-weight: 600; letter-spacing: -.01em; }
.card-note { margin: 4px 0 0; font-size: .75rem; color: var(--accent-ink); }
.card-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: auto; padding-top: 14px; }
.card-actions .btn { padding: 0 8px; min-height: 42px; font-size: .84rem; position: relative; z-index: 1; }
.card-icon { z-index: 2; }
@media (max-width: 639px) {
  .card-body { padding: 10px; }
  .card-title { font-size: .875rem; }
  .card-price { font-size: .95rem; }
  .card-actions { gap: 4px; padding-top: 10px; }
  .card-actions .btn { min-height: 44px; font-size: .8rem; padding: 0 4px; }
  .card-img { padding: 8%; }
  /* Phones: an icon-sized Add button leaves room for a full-width Buy now. */
  .card-actions { grid-template-columns: auto 1fr; }
  .card-add.is-icon { width: 44px; padding: 0; }
  .add-icon { width: 20px; height: 20px; }
}
/* Touch screens open the product page on tap, so quick view is desktop only. */
@media (hover: none), (max-width: 767px) { .card-quick { display: none; } }
</style>
