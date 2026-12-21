<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'
import { productSku, isSoldOut } from '../data/catalog'
import { useCompareStore } from '../stores/compareStore'
import { useProductActions } from '../composables/useProductActions'
import catalog from '../data/live-products'
import { categoryLabel, formatLKR } from '../lib/store-config'
import ProductImage from '../components/ProductImage.vue'
import StockStatus from '../components/StockStatus.vue'

const compare = useCompareStore()
const { addToCart, buyNow } = useProductActions()
onMounted(() => compare.load())
const items = computed(() => compare.items.map(saved => catalog.find(p => p.id === saved.id) || saved))
</script>

<template>
  <div class="cmp wrap">
    <header class="cmp-head">
      <div><h1 class="t-h1">Compare</h1><p class="t-muted mt-2">Up to three products side by side.</p></div>
      <button v-if="items.length" class="btn btn-ghost btn-sm" @click="compare.clear">Clear all</button>
    </header>
    <div v-if="!items.length" class="empty">
      <h2 class="t-h3">Nothing to compare yet</h2>
      <p class="t-muted mt-2 max-w-sm">Use “Add to compare” in a product’s quick view or on its page.</p>
      <router-link to="/products" class="btn btn-ink mt-6">Shop products</router-link>
    </div>
    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr><th scope="col"><span class="sr-only">Detail</span></th>
            <th v-for="product in items" :key="product.id" scope="col">
              <div class="head-cell">
                <button class="rm" :aria-label="`Remove ${product.title} from compare`" @click="compare.toggle(product)"><XMarkIcon class="h-5 w-5" /></button>
                <router-link :to="`/products/${product.id}`" class="pic"><ProductImage :src="product.thumbnail" alt="" sizes="200px" /></router-link>
                <router-link :to="`/products/${product.id}`" class="name">{{ product.title }}</router-link>
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row">Price</th><td v-for="p in items" :key="p.id" class="tabular font-semibold">{{ formatLKR(p.price) }}</td></tr>
          <tr><th scope="row">Availability</th><td v-for="p in items" :key="p.id"><StockStatus :stock="isSoldOut(p) ? 0 : p.stock" /></td></tr>
          <tr><th scope="row">Category</th><td v-for="p in items" :key="p.id">{{ categoryLabel(p.category) }}</td></tr>
          <tr><th scope="row">SKU</th><td v-for="p in items" :key="p.id" class="break-all">{{ productSku(p) }}</td></tr>
          <tr><th scope="row">Highlight</th><td v-for="p in items" :key="p.id">{{ p.badge || '—' }}</td></tr>
          <tr><th scope="row"><span class="sr-only">Actions</span></th><td v-for="p in items" :key="p.id"><div class="grid gap-2"><button class="btn btn-ink btn-sm" :disabled="isSoldOut(p)" @click="addToCart(p)">Add to cart</button><button class="btn btn-line btn-sm" :disabled="isSoldOut(p)" @click="buyNow(p)">Buy now</button></div></td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.cmp { padding-block: 32px 96px; }
.cmp-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding-bottom: 24px; border-bottom: 1px solid var(--line); }
.empty { padding: 56px 0; }
.table-wrap { overflow-x: auto; margin-top: 24px; }
table { width: 100%; min-width: 640px; border-collapse: collapse; }
th, td { padding: 14px 16px 14px 0; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; font-size: .925rem; }
tbody th { width: 140px; font-weight: 500; color: var(--muted); }
thead th { border-bottom: 0; }
.head-cell { position: relative; display: grid; gap: 10px; }
.rm { position: absolute; right: 4px; top: 4px; z-index: 1; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 8px; background: rgb(255 255 255 / .9); border: 1px solid #e7e7e7; color: #111; }
.pic { display: block; aspect-ratio: 1; background: #fff; border: 1px solid var(--line); border-radius: var(--radius-m); overflow: hidden; }
.pic :deep(img) { width: 100%; height: 100%; object-fit: contain; padding: 8%; }
.name { font-weight: 550; color: var(--ink); line-height: 1.3; }
</style>
