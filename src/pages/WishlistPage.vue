<script setup lang="ts">
import { computed } from 'vue'
import { useWishlistStore } from '../stores/wishlistStore'
import catalog from '../data/live-products'
import ProductCard from '../components/ProductCard.vue'

const wishlist = useWishlistStore()
// Saved items show current catalogue data (price, stock) when the product still exists.
const items = computed(() => wishlist.items.map(saved => catalog.find(p => p.id === saved.id)).filter((p): p is typeof catalog[number] => !!p))
</script>

<template>
  <div class="wl wrap">
    <header class="wl-head"><h1 class="t-h1">Wishlist</h1><p v-if="items.length" class="t-muted tabular">{{ items.length }} saved</p></header>
    <div v-if="!items.length" class="empty">
      <h2 class="t-h3">Nothing saved yet</h2>
      <p class="t-muted mt-2 max-w-sm">Tap the heart on any product to keep it here for later.</p>
      <router-link to="/products" class="btn btn-ink mt-6">Shop products</router-link>
    </div>
    <div v-else class="grid-products"><ProductCard v-for="product in items" :key="product.id" :product="product" heading-level="h2" /></div>
  </div>
</template>

<style scoped>
.wl { padding-block: 32px 96px; }
.wl-head { display: flex; align-items: baseline; justify-content: space-between; padding-bottom: 24px; margin-bottom: 24px; border-bottom: 1px solid var(--line); }
.empty { padding: 56px 0; }
.grid-products { display: grid; gap: 12px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 768px) { .grid-products { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } }
@media (min-width: 1200px) { .grid-products { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
