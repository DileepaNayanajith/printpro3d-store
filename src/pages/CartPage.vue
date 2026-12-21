<script setup lang="ts">
import { computed, onBeforeUnmount, watchEffect } from 'vue'
import { MinusIcon, PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { productSku } from '../data/catalog'
import { useCartStore } from '../stores/cartStore'
import { COD_DELIVERY_FEE, categoryLabel, formatLKR } from '../lib/store-config'
import catalog from '../data/live-products'
import ProductImage from '../components/ProductImage.vue'

const cart = useCartStore()
const maxFor = (id: number) => Math.min(catalog.find(p => p.id === id)?.stock ?? 99, 99)
const totalFor = (id: number) => cart.items.filter(p => p.id === id).reduce((n, p) => n + p.quantity, 0)
const hasRack = computed(() => cart.items.some(item => item.id === 8))
const racks = computed(() => totalFor(8))
// Lift the floating help button above the mobile checkout bar.
watchEffect(() => { if (typeof document !== 'undefined') document.documentElement.style.setProperty('--dock', cart.items.length ? '72px' : '0px') })
onBeforeUnmount(() => document.documentElement.style.removeProperty('--dock'))
</script>

<template>
  <div class="cart wrap">
    <header class="cart-head">
      <h1 class="t-h1">Your cart</h1>
      <p v-if="cart.items.length" class="t-muted tabular">{{ cart.totalItems }} {{ cart.totalItems === 1 ? 'item' : 'items' }}</p>
    </header>

    <div v-if="!cart.items.length" class="empty">
      <svg viewBox="0 0 64 64" class="empty-art" aria-hidden="true"><path d="M14 22h36l-3 30H17Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M24 22v-4a8 8 0 0 1 16 0v4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
      <h2 class="t-h3 mt-6">Your cart is empty</h2>
      <p class="t-muted mt-2 max-w-sm">Add a board, a kit or a printed rack and it will wait for you here.</p>
      <div class="mt-6 flex flex-wrap justify-center gap-2"><router-link to="/products" class="btn btn-ink">Shop products</router-link><router-link to="/custom-print" class="btn btn-line">Get a print quote</router-link></div>
    </div>

    <div v-else class="cart-grid">
      <section aria-label="Cart items">
        <p v-if="hasRack" class="note">
          <template v-if="racks >= 3">Rack bundle price applied: Rs. 1,750 each for 3 or more racks, mixed colours included.</template>
          <template v-else>Add {{ 3 - racks }} more {{ 3 - racks === 1 ? 'rack' : 'racks' }} for Rs. 1,750 each. Mixed colours count.</template>
        </p>
        <ul class="lines">
          <li v-for="item in cart.items" :key="`${item.id}:${item.color}`" class="line">
            <router-link :to="`/products/${item.id}`" class="line-img" :aria-label="item.title"><ProductImage :src="item.thumbnail" alt="" sizes="120px" /></router-link>
            <div class="line-info">
              <div class="line-top">
                <div class="min-w-0">
                  <p class="t-label">{{ categoryLabel(item.category) }}</p>
                  <router-link :to="`/products/${item.id}`" class="line-title">{{ item.title }}</router-link>
                  <p class="t-small t-muted mt-1">SKU {{ productSku(item) }}<template v-if="item.color"> · Colour {{ item.color }}</template></p>
                  <p class="t-small t-muted tabular">{{ formatLKR(item.price) }} each</p>
                </div>
                <button class="remove" :aria-label="`Remove ${item.title}${item.color ? ` (${item.color})` : ''}`" @click="cart.removeFromCart(item.id, item.color)"><XMarkIcon class="h-5 w-5" /></button>
              </div>
              <div class="line-bottom">
                <div class="stepper" role="group" :aria-label="`Quantity for ${item.title}`">
                  <button :aria-label="item.quantity === 1 ? `Remove ${item.title}` : 'Decrease quantity'" @click="cart.decreaseQuantity(item.id, item.color)"><MinusIcon class="h-4 w-4" /></button>
                  <span class="tabular" aria-live="polite">{{ item.quantity }}</span>
                  <button aria-label="Increase quantity" :disabled="totalFor(item.id) >= maxFor(item.id)" @click="cart.increaseQuantity(item.id, item.color)"><PlusIcon class="h-4 w-4" /></button>
                </div>
                <p class="line-total tabular">{{ formatLKR(item.price * item.quantity) }}</p>
              </div>
            </div>
          </li>
        </ul>
        <router-link to="/products" class="continue">Continue shopping</router-link>
      </section>

      <aside class="summary" aria-labelledby="summary-title">
        <h2 id="summary-title" class="t-h3">Summary</h2>
        <dl class="sum">
          <div><dt>Subtotal</dt><dd class="tabular">{{ formatLKR(cart.totalPrice) }}</dd></div>
          <div><dt>Delivery</dt><dd>Chosen at checkout</dd></div>
        </dl>
        <ul class="delivery-opts">
          <li><span>Cash on delivery</span><span class="tabular">{{ formatLKR(COD_DELIVERY_FEE) }}</span></li>
          <li><span>Bank deposit</span><span>Free</span></li>
        </ul>
        <div class="sum-total"><span>Total before delivery</span><span class="tabular">{{ formatLKR(cart.totalPrice) }}</span></div>
        <router-link to="/checkout" class="btn btn-ink btn-lg mt-6 w-full">Checkout</router-link>
        <p class="t-small t-muted mt-4 text-center">Islandwide delivery. Prices in LKR.</p>
      </aside>
    </div>
    <div v-if="cart.items.length" class="cart-dock">
      <div><p class="t-small t-muted">Subtotal</p><p class="tabular font-semibold">{{ formatLKR(cart.totalPrice) }}</p></div>
      <router-link to="/checkout" class="btn btn-ink">Checkout</router-link>
    </div>
  </div>
</template>

<style scoped>
.cart { padding-block: 32px 112px; }
.cart-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; padding-bottom: 24px; border-bottom: 1px solid var(--line); }
.empty { display: flex; flex-direction: column; align-items: center; padding: 80px 16px; text-align: center; }
.empty-art { width: 64px; height: 64px; color: var(--accent); }
.cart-grid { display: grid; gap: 32px; padding-top: 24px; }
@media (min-width: 1024px) { .cart-grid { grid-template-columns: minmax(0, 1fr) 380px; gap: 56px; align-items: start; } }
.note { margin: 0 0 16px; padding: 12px 14px; border-left: 2px solid var(--accent); background: var(--surface); font-size: .9rem; }
.lines { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.line { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 16px; padding: 20px 0; border-bottom: 1px solid var(--line); }
@media (min-width: 640px) { .line { grid-template-columns: 128px minmax(0, 1fr); gap: 20px; } }
.line-img { display: block; aspect-ratio: 1; background: #fff; border: 1px solid var(--line); border-radius: var(--radius-m); overflow: hidden; }
.line-img :deep(img) { width: 100%; height: 100%; object-fit: contain; padding: 8%; }
.line-img :deep(img[data-photo="scene"]) { padding: 0; object-fit: cover; }
.line-info { display: flex; flex-direction: column; justify-content: space-between; gap: 12px; min-width: 0; }
.line-top { display: flex; justify-content: space-between; gap: 12px; }
.line-title { display: block; margin-top: 2px; font-weight: 550; line-height: 1.3; color: var(--ink); }
.line-title:hover { color: var(--accent-ink); }
.line-top p { margin: 0; }
.remove { display: grid; place-items: center; width: 44px; height: 44px; flex-shrink: 0; border-radius: 8px; color: var(--muted); margin: -10px -10px 0 0; }
.remove:hover { color: var(--danger); background: var(--surface-2); }
.line-bottom { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.stepper { display: inline-flex; align-items: center; height: 44px; border: 1px solid var(--line-strong); border-radius: 8px; }
.stepper button { display: grid; place-items: center; width: 44px; height: 100%; color: var(--ink); }
.stepper button:disabled { opacity: .3; }
.stepper span { min-width: 32px; text-align: center; font-weight: 550; }
.line-total { margin: 0; font-weight: 600; font-size: 1.05rem; }
.continue { display: inline-flex; min-height: 44px; align-items: center; margin-top: 12px; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); color: var(--ink); }
.summary { padding: 24px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-l); }
@media (min-width: 1024px) { .summary { position: sticky; top: 96px; } }
.sum { margin: 16px 0 0; }
.sum div, .sum-total { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; font-size: .95rem; }
.sum dt { color: var(--muted); }
.sum dd { margin: 0; }
.delivery-opts { margin: 4px 0 0; padding: 10px 12px; list-style: none; background: var(--surface-2); border-radius: 8px; font-size: .85rem; color: var(--muted); }
.delivery-opts li { display: flex; justify-content: space-between; padding: 3px 0; }
.sum-total { margin-top: 12px; padding-top: 16px; border-top: 1px solid var(--line); font-weight: 600; font-size: 1.05rem; }
.cart-dock { position: fixed; left: 0; right: 0; bottom: 0; z-index: 65; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px max(10px, env(safe-area-inset-bottom)); background: var(--surface); border-top: 1px solid var(--line); }
.cart-dock p { margin: 0; }
.cart-dock .btn { min-width: 150px; }
@media (min-width: 1024px) { .cart-dock { display: none; } }
</style>
