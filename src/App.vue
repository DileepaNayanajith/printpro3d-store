<script setup lang="ts">
import CookieConsent from './components/CookieConsent.vue'
import SearchBox from './components/SearchBox.vue'
import LiveChat from './components/LiveChat.vue'
import QuickView from './components/QuickView.vue'
import SnowFall from './components/SnowFall.vue'
import { openPrivacySettings } from './lib/consent'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Bars3Icon, ChatBubbleLeftRightIcon, HeartIcon, HomeIcon, MagnifyingGlassIcon, MoonIcon, ShoppingBagIcon, Squares2X2Icon, SunIcon, UserIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { openSupportChat } from './lib/support'
import { useCartStore } from './stores/cartStore'
import { useWishlistStore } from './stores/wishlistStore'
import { useCompareStore } from './stores/compareStore'
import { useThemeStore } from './stores/themeStore'
import { storeGroups, whatsappLink, WHATSAPP_DISPLAY, COD_DELIVERY_FEE } from './lib/store-config'

const theme = useThemeStore()
const cart = useCartStore()
const wishlist = useWishlistStore()
const compare = useCompareStore()
const route = useRoute()
const menu = ref<HTMLDialogElement | null>(null)
const mobileSearchOpen = ref(false)
const mobileSearch = ref<InstanceType<typeof SearchBox> | null>(null)
const year = new Date().getFullYear()
const isAdminArea = computed(() => route.path.startsWith('/admin'))

// Phone tab bar. Product, cart and checkout pages have their own purchase dock instead.
const showTabbar = computed(() => !/^\/products\/[^/]+$/.test(route.path) && !['/cart', '/checkout', '/success'].includes(route.path))
const openHelp = () => { closeMenu(); openSupportChat() }

const primaryNav = [{ label: 'Shop', to: '/products' }, ...storeGroups.map(group => ({ label: group.label, to: `/products?group=${group.id}` }))]
const isActive = (to: string) => {
  const [path, query] = to.split('?')
  if (route.path !== path) return false
  const group = typeof route.query.group === 'string' ? route.query.group : ''
  return query ? query === `group=${group}` : !group
}

const openMenu = () => menu.value?.showModal()
const closeMenu = () => menu.value?.close()
const toggleMobileSearch = async () => {
  mobileSearchOpen.value = !mobileSearchOpen.value
  if (mobileSearchOpen.value) { await nextTick(); mobileSearch.value?.focus() }
}

onMounted(() => { theme.restore(); cart.loadCart(); wishlist.loadWishlist(); compare.load() })
watch(() => route.fullPath, () => {
  closeMenu()
  mobileSearchOpen.value = false
  if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
})
</script>

<template>
  <div v-if="isAdminArea" class="min-h-screen bg-slate-950 text-white"><router-view /></div>
  <div v-else :class="['storefront min-h-screen', { 'dark-theme': theme.theme === 'dark', 'has-tabbar': showTabbar }]">
    <a href="#main" class="skip-link">Skip to content</a>
    <div class="announce">
      <div class="wrap announce-inner">
        <p><span>Islandwide delivery</span><span class="announce-sep" aria-hidden="true"></span><span>Cash on delivery<span class="hide-sm">, Rs. {{ COD_DELIVERY_FEE }} delivery</span></span><span class="announce-sep hide-md" aria-hidden="true"></span><span class="hide-md">Free delivery with bank deposit</span></p>
        <a :href="whatsappLink()" target="_blank" rel="noopener noreferrer" class="announce-link">WhatsApp<span class="hide-sm">&nbsp;{{ WHATSAPP_DISPLAY }}</span></a>
      </div>
    </div>

    <header class="site-header">
      <div class="wrap header-row">
        <button class="icon-button lg:!hidden" aria-label="Open menu" aria-haspopup="dialog" @click="openMenu"><Bars3Icon class="h-6 w-6" /></button>
        <router-link to="/" class="brand" aria-label="PRINTPRO3D home">
          <img src="/brand/mark-112.webp" alt="" width="28" height="28" class="brand-mark" />
          <span class="brand-word">PRINTPRO3D</span>
        </router-link>
        <nav class="primary-nav" aria-label="Main">
          <router-link v-for="link in primaryNav" :key="link.to" :to="link.to" :class="['nav-link', { 'is-active': isActive(link.to) }]" :aria-current="isActive(link.to) ? 'page' : undefined">{{ link.label }}</router-link>
        </nav>
        <div class="header-search"><SearchBox id="header-search" /></div>
        <div class="header-actions">
          <button class="icon-button search-toggle" :aria-expanded="mobileSearchOpen" aria-controls="mobile-search" aria-label="Search" @click="toggleMobileSearch"><MagnifyingGlassIcon class="h-[22px] w-[22px]" /></button>
          <router-link to="/account" class="icon-button max-lg:!hidden" aria-label="My account"><UserIcon class="h-[22px] w-[22px]" /></router-link>
          <router-link to="/wishlist" class="icon-button max-sm:!hidden" :aria-label="`Wishlist${wishlist.totalItems ? `, ${wishlist.totalItems} saved` : ''}`"><HeartIcon class="h-[22px] w-[22px]" /><span v-if="wishlist.totalItems" class="count-badge">{{ wishlist.totalItems }}</span></router-link>
          <button class="icon-button max-lg:!hidden" :aria-label="theme.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'" @click="theme.toggle()"><MoonIcon v-if="theme.theme === 'light'" class="h-[22px] w-[22px]" /><SunIcon v-else class="h-[22px] w-[22px]" /></button>
          <router-link to="/cart" class="icon-button" :aria-label="`Cart${cart.totalItems ? `, ${cart.totalItems} items` : ', empty'}`"><ShoppingBagIcon class="h-[22px] w-[22px]" /><span v-if="cart.totalItems" class="count-badge">{{ cart.totalItems }}</span></router-link>
        </div>
      </div>
      <div v-show="mobileSearchOpen" id="mobile-search" class="wrap mobile-search"><SearchBox id="mobile-search-box" ref="mobileSearch" @done="mobileSearchOpen = false" /></div>
    </header>

    <dialog ref="menu" class="drawer" aria-label="Menu" @click="event => { if (event.target === event.currentTarget) closeMenu() }">
      <div class="drawer-head">
        <span class="brand-word">PRINTPRO3D</span>
        <button class="icon-button" aria-label="Close menu" autofocus @click="closeMenu"><XMarkIcon class="h-6 w-6" /></button>
      </div>
      <nav class="drawer-nav" aria-label="Shop">
        <router-link v-for="link in primaryNav" :key="link.to" :to="link.to" :aria-current="isActive(link.to) ? 'page' : undefined">{{ link.label }}</router-link>
      </nav>
      <nav class="drawer-nav drawer-nav-secondary" aria-label="More">
        <router-link to="/custom-print">Custom 3D print quote</router-link>
        <router-link to="/account">My account and orders</router-link>
        <router-link to="/wishlist">Wishlist<span v-if="wishlist.totalItems" class="t-muted"> ({{ wishlist.totalItems }})</span></router-link>
        <router-link to="/compare">Compare<span v-if="compare.items.length" class="t-muted"> ({{ compare.items.length }})</span></router-link>
        <router-link to="/contact">Contact and support</router-link>
        <button type="button" class="drawer-link" @click="openHelp">Quick help</button>
      </nav>
      <div class="drawer-foot">
        <button class="btn btn-line w-full" @click="theme.toggle()"><MoonIcon v-if="theme.theme === 'light'" class="h-5 w-5" /><SunIcon v-else class="h-5 w-5" />{{ theme.theme === 'light' ? 'Dark theme' : 'Light theme' }}</button>
        <a :href="whatsappLink()" target="_blank" rel="noopener noreferrer" class="btn btn-ink w-full">WhatsApp {{ WHATSAPP_DISPLAY }}</a>
      </div>
    </dialog>

    <main id="main" tabindex="-1"><router-view v-slot="{ Component }"><transition name="page" mode="out-in"><component :is="Component" /></transition></router-view></main>

    <footer class="site-footer on-dark">
      <div class="wrap footer-grid">
        <div class="footer-brand">
          <p class="brand-word text-[1.35rem]">PRINTPRO3D</p>
          <p class="mt-3 max-w-xs text-[.95rem] leading-relaxed text-[var(--dark-muted)]">3D printing, electronics, robotics and RC for makers in Sri Lanka.</p>
          <a :href="whatsappLink()" target="_blank" rel="noopener noreferrer" class="btn btn-line btn-sm mt-6">WhatsApp {{ WHATSAPP_DISPLAY }}</a>
        </div>
        <div>
          <p class="footer-head">Shop</p>
          <ul class="footer-list">
            <li><router-link to="/products">All products</router-link></li>
            <li v-for="group in storeGroups" :key="group.id"><router-link :to="`/products?group=${group.id}`">{{ group.label }}</router-link></li>
            <li><router-link to="/custom-print">Custom 3D printing</router-link></li>
          </ul>
        </div>
        <div>
          <p class="footer-head">Help</p>
          <ul class="footer-list">
            <li><router-link to="/account">Orders and tracking</router-link></li>
            <li><router-link to="/contact">Contact</router-link></li>
            <li><router-link to="/warranty">Warranty and returns</router-link></li>
            <li><router-link to="/compare">Compare products</router-link></li>
            <li><router-link to="/about">About PRINTPRO3D</router-link></li>
          </ul>
        </div>
        <div>
          <p class="footer-head">Delivery and payment</p>
          <ul class="footer-list footer-facts">
            <li>Islandwide delivery</li>
            <li>Cash on delivery, Rs. {{ COD_DELIVERY_FEE }} delivery</li>
            <li>Bank deposit, free delivery</li>
            <li>Prices in Sri Lankan rupees</li>
          </ul>
        </div>
      </div>
      <div class="wrap footer-base">
        <p>© {{ year }} PRINTPRO3D</p>
        <div class="footer-legal">
          <router-link to="/terms">Terms</router-link>
          <router-link to="/privacy">Privacy</router-link>
          <button type="button" @click="openPrivacySettings">Privacy settings</button>
        </div>
      </div>
    </footer>

    <nav v-if="showTabbar" class="tabbar" aria-label="Quick links">
      <router-link to="/" :class="['tab', { 'is-on': route.path === '/' }]" :aria-current="route.path === '/' ? 'page' : undefined"><HomeIcon class="tab-icon" />Home</router-link>
      <router-link to="/products" :class="['tab', { 'is-on': route.path === '/products' }]" :aria-current="route.path === '/products' ? 'page' : undefined"><Squares2X2Icon class="tab-icon" />Shop</router-link>
      <router-link to="/wishlist" :class="['tab', { 'is-on': route.path === '/wishlist' }]"><span class="tab-icon-wrap"><HeartIcon class="tab-icon" /><span v-if="wishlist.totalItems" class="count-badge">{{ wishlist.totalItems }}</span></span>Saved</router-link>
      <router-link to="/account" :class="['tab', { 'is-on': route.path === '/account' }]"><UserIcon class="tab-icon" />Account</router-link>
      <button type="button" class="tab" @click="openHelp"><ChatBubbleLeftRightIcon class="tab-icon" />Help</button>
    </nav>

    <SnowFall :dark="theme.theme === 'dark'" />
    <QuickView />
    <LiveChat />
    <CookieConsent />
  </div>
</template>

<style scoped>
.skip-link { position: absolute; left: 12px; top: -60px; z-index: 200; padding: 10px 14px; border-radius: 8px; background: var(--ink); color: var(--bg); font-weight: 500; }
.skip-link:focus { top: 12px; }
main:focus { outline: none; }
/* Reserve the viewport while a lazy page loads so the footer never jumps up and back down. */
main { min-height: calc(100svh - var(--header-h, 64px)); }

.announce { background: var(--dark); color: var(--dark-ink); font-size: .8125rem; }
.announce-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 36px; }
.announce p { display: flex; align-items: center; gap: 12px; margin: 0; color: #d6d6d3; }
.announce-sep { width: 3px; height: 3px; border-radius: 50%; background: var(--accent); }
.announce-link { color: var(--dark-ink); font-weight: 500; text-decoration: underline; text-decoration-color: #555; text-underline-offset: 3px; white-space: nowrap; display: inline-flex; align-items: center; min-height: 24px; }
.announce-link:hover { text-decoration-color: var(--accent); }
@media (max-width: 1023px) { .hide-md { display: none; } }
@media (max-width: 767px) { .hide-sm { display: none; } .announce { font-size: .75rem; } .announce p { gap: 8px; white-space: nowrap; } }
@media (max-width: 359px) { .announce p > span:nth-child(n+2) { display: none; } }

.site-header { position: sticky; top: 0; z-index: 60; background: color-mix(in srgb, var(--bg) 97%, transparent); backdrop-filter: saturate(1.4) blur(14px); -webkit-backdrop-filter: saturate(1.4) blur(14px); border-bottom: 1px solid var(--line); }
.header-row { display: flex; align-items: center; gap: 8px; height: var(--header-h); }
.brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); flex-shrink: 0; margin-right: 8px; }
.brand-mark { width: 28px; height: 28px; border-radius: 6px; }
.brand-word { font-weight: 650; letter-spacing: -.035em; font-size: 1.15rem; color: inherit; }
.primary-nav { display: none; align-items: center; gap: 2px; }
.nav-link { position: relative; padding: 8px 12px; border-radius: 6px; font-size: .9rem; font-weight: 500; color: var(--muted); white-space: nowrap; transition: color .15s; }
.nav-link:hover, .nav-link.is-active { color: var(--ink); }
.nav-link.is-active::after { content: ""; position: absolute; left: 12px; right: 12px; bottom: 2px; height: 2px; background: var(--accent); }
.header-search { display: none; flex: 1; max-width: 420px; margin-left: auto; }
.header-actions { display: flex; align-items: center; gap: 2px; margin-left: auto; }
.mobile-search { padding-bottom: 12px; }
@media (min-width: 1024px) {
  .primary-nav { display: flex; }
  .header-actions { margin-left: 12px; }
  .site-header { --header-h: 72px; }
}
@media (max-width: 1023px) { .brand { margin-left: 2px; } }
@media (min-width: 1200px) {
  .header-search { display: block; }
  .search-toggle, .mobile-search { display: none !important; }
}
@media (max-width: 380px) { .brand-mark { display: none; } }

.drawer-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 12px 12px 20px; border-bottom: 1px solid var(--line); }
.drawer-nav { display: flex; flex-direction: column; padding: 8px 8px 12px; }
.drawer-nav a, .drawer-nav .drawer-link { display: flex; align-items: center; min-height: 52px; padding: 0 12px; border-radius: 8px; font-size: 1.25rem; font-weight: 550; letter-spacing: -.02em; color: var(--ink); }
.drawer-nav a[aria-current="page"] { color: var(--accent-ink); }
.drawer-nav a:hover, .drawer-nav .drawer-link:hover { background: var(--surface-2); }
.drawer-nav-secondary { border-top: 1px solid var(--line); padding-top: 12px; }
.drawer-nav-secondary a, .drawer-nav-secondary .drawer-link { font-size: 1rem; font-weight: 450; min-height: 46px; }
.drawer-foot { display: grid; gap: 8px; padding: 16px 20px 24px; border-top: 1px solid var(--line); }

.site-footer { margin-top: 0; background: var(--dark); color: var(--dark-ink); }
.footer-grid { display: grid; gap: 40px; padding-top: 64px; padding-bottom: 48px; grid-template-columns: 1fr; }
@media (max-width: 639px) { .footer-grid { grid-template-columns: 1fr 1fr; gap: 32px 16px; padding-top: 48px; } .footer-brand, .footer-grid > div:last-child { grid-column: 1 / -1; } }
@media (min-width: 640px) { .footer-grid { grid-template-columns: 1fr 1fr; } }
@media (min-width: 1024px) { .footer-grid { grid-template-columns: 1.4fr 1fr 1fr 1fr; } }
.footer-head { font-size: .8125rem; font-weight: 500; color: var(--dark-muted); }
.footer-list { margin: 14px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.footer-list a { display: inline-flex; min-height: 32px; align-items: center; color: var(--dark-ink); font-size: .95rem; }
.footer-list a:hover { color: var(--accent); }
.footer-facts li { color: #cfcfcb; font-size: .95rem; min-height: 32px; display: flex; align-items: center; }
.footer-base { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-top: 20px; padding-bottom: 28px; border-top: 1px solid var(--dark-line); font-size: .8125rem; color: var(--dark-muted); }
.footer-base p { margin: 0; }
.footer-legal { display: flex; gap: 20px; align-items: center; }
.footer-legal a, .footer-legal button { color: var(--dark-muted); min-height: 32px; display: inline-flex; align-items: center; font-size: inherit; }
.footer-legal a:hover, .footer-legal button:hover { color: var(--dark-ink); }
@media (max-width: 767px) { .site-footer { padding-bottom: var(--dock, 0px); } }

/* Phone tab bar */
.tabbar { display: none; }
@media (max-width: 1023px) {
  .has-tabbar { --tabbar: calc(60px + env(safe-area-inset-bottom)); padding-bottom: var(--tabbar); }
  .tabbar { position: fixed; inset: auto 0 0 0; z-index: 65; display: grid; grid-template-columns: repeat(5, 1fr); height: var(--tabbar); padding-bottom: env(safe-area-inset-bottom); background: color-mix(in srgb, var(--surface) 97%, transparent); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-top: 1px solid var(--line); }
  .tab { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-height: 48px; font-size: .7rem; font-weight: 500; color: var(--muted); }
  .tab.is-on { color: var(--ink); }
  .tab.is-on .tab-icon { color: var(--accent); }
  .tab-icon { width: 22px; height: 22px; }
  .tab-icon-wrap { position: relative; display: inline-flex; }
  .tab-icon-wrap .count-badge { top: -6px; right: -10px; }
}
.drawer-link { text-align: left; }
</style>
