<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AdjustmentsHorizontalIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import ProductCard from '../components/ProductCard.vue'
import productsData from '../data/live-products'
import { publicProducts } from '../lib/seo'
import { trackSearch } from '../lib/ga4'
import { categoryLabel, groupFor, storeGroups, whatsappLink } from '../lib/store-config'

const route = useRoute()
const router = useRouter()
const products = computed(() => publicProducts(productsData))
const allCategories = computed(() => [...new Set(products.value.map(p => p.category))])

const queryString = (key: string) => typeof route.query[key] === 'string' ? route.query[key] as string : ''
const category = computed(() => { const c = queryString('category'); return c && c !== 'all' ? c : '' })
const group = computed(() => groupFor(queryString('group')))
const q = computed(() => queryString('q').trim())

const search = ref(q.value)
watch(q, value => { if (value !== search.value.trim()) search.value = value })
let searchTimer: ReturnType<typeof setTimeout> | undefined
const onSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    const value = search.value.trim()
    trackSearch(value)
    router.replace({ path: '/products', query: { ...route.query, q: value || undefined } })
  }, 350)
}
onBeforeUnmount(() => clearTimeout(searchTimer))

const sortBy = ref('featured')
const inStockOnly = ref(false)
const priceBands = [
  { id: 'all', label: 'Any price', min: 0, max: Infinity },
  { id: 'u1000', label: 'Under Rs. 1,000', min: 0, max: 999 },
  { id: '1-5', label: 'Rs. 1,000 to 4,999', min: 1000, max: 4999 },
  { id: '5-10', label: 'Rs. 5,000 to 9,999', min: 5000, max: 9999 },
  { id: '10p', label: 'Rs. 10,000 and over', min: 10000, max: Infinity },
]
const price = ref('all')
const filterDrawer = ref<HTMLDialogElement | null>(null)

const scopeCategories = computed(() => category.value ? [category.value] : group.value ? group.value.categories : null)
const filtered = computed(() => {
  const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean)
  const band = priceBands.find(b => b.id === price.value)!
  const result = products.value.filter(p =>
    (!scopeCategories.value || scopeCategories.value.includes(p.category)) &&
    terms.every(term => `${p.title} ${p.sku} ${p.description || ''} ${categoryLabel(p.category)}`.toLowerCase().includes(term)) &&
    (!inStockOnly.value || p.stock !== 0) &&
    p.price >= band.min && p.price <= band.max,
  )
  const byStock = (a: typeof result[number], b: typeof result[number]) => Number(a.stock === 0) - Number(b.stock === 0)
  if (sortBy.value === 'priceLow') return [...result].sort((a, b) => a.price - b.price)
  if (sortBy.value === 'priceHigh') return [...result].sort((a, b) => b.price - a.price)
  if (sortBy.value === 'name') return [...result].sort((a, b) => a.title.localeCompare(b.title))
  return [...result].sort(byStock)
})

const title = computed(() => category.value ? categoryLabel(category.value) : group.value ? group.value.label : q.value ? `Results for “${q.value}”` : 'All products')
const intro = computed(() => group.value?.blurb || (category.value ? '' : q.value ? '' : 'Electronics, robotics, 3D printing and RC, with prices in LKR and islandwide delivery.'))
const activeFilters = computed(() => Number(inStockOnly.value) + Number(price.value !== 'all'))
const countIn = (cats: string[]) => products.value.filter(p => cats.includes(p.category)).length

const showComingSoon = computed(() => group.value?.id === 'electronics' || ['development-boards', 'sensors', 'displays'].includes(queryString('category')))
const linkFor = (next: { category?: string; group?: string }) => ({ path: '/products', query: { ...(q.value ? { q: q.value } : {}), ...(next.category ? { category: next.category } : {}), ...(next.group ? { group: next.group } : {}) } })
const clearAll = () => { inStockOnly.value = false; price.value = 'all'; search.value = ''; router.push('/products') }
watch(() => route.fullPath, () => filterDrawer.value?.close())
</script>

<template>
  <div class="catalog">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb">
        <router-link to="/">Home</router-link><span aria-hidden="true">/</span>
        <router-link v-if="category || group || q" to="/products">Shop</router-link><span v-if="category || group || q" aria-hidden="true">/</span>
        <span aria-current="page">{{ category || group ? title : q ? 'Search' : 'Shop' }}</span>
      </nav>
      <header class="catalog-head">
        <div>
          <h1 class="t-h1">{{ title }}</h1>
          <p v-if="intro" class="t-lead mt-3 max-w-xl">{{ intro }}</p>
        </div>
      </header>
      <p v-if="showComingSoon" class="coming-soon">
        <span class="coming-dot" aria-hidden="true"></span>
        <span>More Arduino and ESP32 boards and modules are coming soon. Looking for something specific?</span>
        <a :href="whatsappLink('Hi PRINTPRO3D, I am looking for this Arduino / ESP32 module: ')" target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
      </p>
      <!-- Phones: one-tap switching between departments -->
      <nav class="group-chips" aria-label="Departments">
        <router-link :to="linkFor({})" :class="['group-chip', { 'is-on': !group && !category }]">All</router-link>
        <router-link v-for="g in storeGroups" :key="g.id" :to="linkFor({ group: g.id })" :class="['group-chip', { 'is-on': group?.id === g.id }]">{{ g.label }}</router-link>
      </nav>

      <div class="catalog-layout">
        <!-- Filters: sidebar on desktop, drawer on mobile, one template -->
        <aside class="filters-side" aria-label="Filters">
          <div class="filters">
            <div class="filter-block">
              <p class="filter-head">Shop by</p>
              <ul class="filter-list">
                <li><router-link :to="linkFor({})" :class="{ 'is-on': !category && !group }">All products <span>{{ products.length }}</span></router-link></li>
                <li v-for="g in storeGroups" :key="g.id">
                  <router-link :to="linkFor({ group: g.id })" :class="{ 'is-on': group?.id === g.id && !category }">{{ g.label }} <span>{{ countIn(g.categories) }}</span></router-link>
                  <ul v-if="group?.id === g.id || g.categories.includes(category)" class="filter-sub">
                    <li v-for="c in g.categories.filter(c => allCategories.includes(c))" :key="c"><router-link :to="linkFor({ category: c })" :class="{ 'is-on': category === c }">{{ categoryLabel(c) }} <span>{{ countIn([c]) }}</span></router-link></li>
                  </ul>
                </li>
              </ul>
            </div>
            <div class="filter-block">
              <p class="filter-head">Availability</p>
              <label class="check"><input v-model="inStockOnly" type="checkbox" /> In stock only</label>
            </div>
            <fieldset class="filter-block">
              <legend class="filter-head">Price</legend>
              <label v-for="band in priceBands" :key="band.id" class="check"><input v-model="price" type="radio" name="price" :value="band.id" /> {{ band.label }}</label>
            </fieldset>
          </div>
        </aside>

        <div class="catalog-main">
          <div class="toolbar">
            <label class="toolbar-search"><MagnifyingGlassIcon class="h-[18px] w-[18px]" aria-hidden="true" /><input v-model="search" type="search" class="input" placeholder="Search in shop" aria-label="Search products" @input="onSearch" /></label>
            <button type="button" class="btn btn-line toolbar-filter" aria-haspopup="dialog" @click="filterDrawer?.showModal()"><AdjustmentsHorizontalIcon class="h-5 w-5" /> Filters<span v-if="activeFilters" class="filter-count tabular">{{ activeFilters }}</span></button>
            <label class="toolbar-sort"><span class="sr-only">Sort products</span>
              <select v-model="sortBy" class="input" aria-label="Sort products"><option value="featured">Featured</option><option value="priceLow">Price: low to high</option><option value="priceHigh">Price: high to low</option><option value="name">Name: A to Z</option></select>
            </label>
          </div>
          <div class="result-row">
            <p class="t-label" role="status" aria-live="polite">{{ filtered.length }} {{ filtered.length === 1 ? 'product' : 'products' }}</p>
            <div v-if="activeFilters || q" class="chips">
              <button v-if="q" type="button" class="chip" @click="search = ''; router.replace({ path: '/products', query: { ...route.query, q: undefined } })">“{{ q }}” <XMarkIcon class="h-3.5 w-3.5" /><span class="sr-only">Remove search</span></button>
              <button v-if="inStockOnly" type="button" class="chip" @click="inStockOnly = false">In stock <XMarkIcon class="h-3.5 w-3.5" /><span class="sr-only">Remove filter</span></button>
              <button v-if="price !== 'all'" type="button" class="chip" @click="price = 'all'">{{ priceBands.find(b => b.id === price)?.label }} <XMarkIcon class="h-3.5 w-3.5" /><span class="sr-only">Remove filter</span></button>
            </div>
          </div>

          <div v-if="filtered.length" class="grid-products">
            <ProductCard v-for="(product, index) in filtered" :key="product.id" :product="product" :eager="index < 2" heading-level="h2" />
          </div>
          <div v-else class="empty">
            <h2 class="t-h3">No products match</h2>
            <p class="t-muted mt-2 max-w-md">Try a shorter search or remove a filter. Looking for something we don’t list? We may be able to source or print it.</p>
            <div class="mt-6 flex flex-wrap gap-2">
              <button type="button" class="btn btn-ink" @click="clearAll">Clear search and filters</button>
              <a :href="whatsappLink(`Hello PRINTPRO3D, I am looking for: ${q || 'a product'}`)" target="_blank" rel="noopener noreferrer" class="btn btn-line">Ask on WhatsApp</a>
            </div>
          </div>
        </div>
      </div>
    </div>

    <dialog ref="filterDrawer" class="drawer from-right" aria-label="Filters" @click="event => { if (event.target === event.currentTarget) filterDrawer?.close() }">
      <div class="drawer-bar"><p class="font-semibold">Filters</p><button class="icon-button" aria-label="Close filters" @click="filterDrawer?.close()"><XMarkIcon class="h-6 w-6" /></button></div>
      <div class="filters px-5 pb-28">
        <div class="filter-block">
          <p class="filter-head">Shop by</p>
          <ul class="filter-list">
            <li><router-link :to="linkFor({})" :class="{ 'is-on': !category && !group }">All products <span>{{ products.length }}</span></router-link></li>
            <li v-for="g in storeGroups" :key="g.id"><router-link :to="linkFor({ group: g.id })" :class="{ 'is-on': group?.id === g.id && !category }">{{ g.label }} <span>{{ countIn(g.categories) }}</span></router-link>
              <ul class="filter-sub"><li v-for="c in g.categories.filter(c => allCategories.includes(c))" :key="c"><router-link :to="linkFor({ category: c })" :class="{ 'is-on': category === c }">{{ categoryLabel(c) }} <span>{{ countIn([c]) }}</span></router-link></li></ul>
            </li>
          </ul>
        </div>
        <div class="filter-block"><p class="filter-head">Availability</p><label class="check"><input v-model="inStockOnly" type="checkbox" /> In stock only</label></div>
        <fieldset class="filter-block"><legend class="filter-head">Price</legend><label v-for="band in priceBands" :key="band.id" class="check"><input v-model="price" type="radio" name="price-m" :value="band.id" /> {{ band.label }}</label></fieldset>
      </div>
      <div class="drawer-actions"><button class="btn btn-line" @click="inStockOnly = false; price = 'all'">Reset</button><button class="btn btn-ink" @click="filterDrawer?.close()">Show {{ filtered.length }} products</button></div>
    </dialog>
  </div>
</template>

<style scoped>
.catalog { padding-block: 20px 96px; }
.crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: .8125rem; color: var(--muted); }
.crumbs a { color: var(--muted); min-height: 32px; display: inline-flex; align-items: center; }
.crumbs a:hover { color: var(--ink); }
.crumbs [aria-current] { color: var(--ink); }
.catalog-head { padding: 12px 0 28px; border-bottom: 1px solid var(--line); }
.catalog-layout { display: grid; gap: 32px; padding-top: 24px; }
@media (min-width: 1024px) { .catalog-layout { grid-template-columns: 232px minmax(0, 1fr); gap: 40px; } }
.filters-side { display: none; }
@media (min-width: 1024px) { .filters-side { display: block; } .filters-side .filters { position: sticky; top: 96px; } .toolbar-filter { display: none !important; } }
.filter-block { padding: 18px 0; border-bottom: 1px solid var(--line); margin: 0; border-inline: 0; border-top: 0; min-width: 0; }
.filter-block:first-child { padding-top: 0; }
.filter-head { margin: 0 0 10px; padding: 0; font-size: .8125rem; font-weight: 500; color: var(--muted); }
.filter-list, .filter-sub { margin: 0; padding: 0; list-style: none; }
.filter-sub { margin: 2px 0 6px 12px; padding-left: 10px; border-left: 1px solid var(--line); }
.filter-list a { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 38px; padding: 0 8px; margin-inline: -8px; border-radius: 6px; font-size: .925rem; color: var(--ink); }
.filter-sub a { font-size: .875rem; color: var(--muted); min-height: 34px; }
.filter-list a span { font-size: .78rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.filter-list a:hover { background: var(--surface-2); }
.filter-list a.is-on { font-weight: 600; color: var(--ink); background: var(--surface-2); }
.filter-list a.is-on::before { content: ""; width: 3px; height: 16px; margin-left: -6px; margin-right: -2px; border-radius: 2px; background: var(--accent); }
.filter-list a.is-on { justify-content: flex-start; }
.filter-list a.is-on span { margin-left: auto; }
.check { display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: .925rem; cursor: pointer; }
.check input { width: 18px; height: 18px; accent-color: var(--ink); }

.coming-soon { display: block; line-height: 1.55; margin: 16px 0 0; padding: 12px 14px; border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: var(--radius-m); background: var(--surface); font-size: .9rem; color: var(--ink-2); }
.coming-soon a { margin-left: 6px; white-space: nowrap; font-weight: 550; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
.coming-dot { display: inline-block; vertical-align: 2px; margin-right: 8px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
.group-chips { display: flex; gap: 8px; margin: 16px calc(-1 * clamp(16px, 4vw, 40px)) 0; padding: 0 clamp(16px, 4vw, 40px) 4px; overflow-x: auto; scrollbar-width: none; }
.group-chips::-webkit-scrollbar { display: none; }
.group-chip { flex: none; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 20px; background: var(--surface); font-size: .875rem; font-weight: 500; color: var(--ink); white-space: nowrap; }
.group-chip.is-on { background: var(--ink); border-color: var(--ink); color: var(--bg); }
@media (min-width: 1024px) { .group-chips { display: none; } }
.toolbar { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr) auto; }
@media (min-width: 640px) { .toolbar { grid-template-columns: minmax(0, 1fr) auto auto; } }
@media (min-width: 1024px) { .toolbar { grid-template-columns: minmax(0, 1fr) 220px; } }
.toolbar-search { position: relative; display: flex; align-items: center; grid-column: 1 / -1; }
@media (min-width: 640px) { .toolbar-search { grid-column: auto; } }
.toolbar-search svg { position: absolute; left: 12px; color: var(--muted); pointer-events: none; }
.toolbar-search .input { padding-left: 38px; }
.toolbar-filter { position: relative; }
.filter-count { display: inline-grid; place-items: center; min-width: 20px; height: 20px; border-radius: 10px; background: var(--accent); color: #111; font-size: .75rem; }
.toolbar-sort .input { min-width: 0; }
.result-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-height: 52px; padding-block: 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 10px; border-radius: 6px; background: var(--surface-2); font-size: .8125rem; font-weight: 500; color: var(--ink); }
.chip:hover { background: var(--line); }
.grid-products { display: grid; gap: 12px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 768px) { .grid-products { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } }
@media (min-width: 1440px) { .grid-products { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 339px) { .grid-products { grid-template-columns: 1fr; } }
.empty { padding: 56px 24px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); }
.drawer-bar { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; padding: 10px 10px 10px 20px; background: var(--surface); border-bottom: 1px solid var(--line); margin-bottom: 16px; }
.drawer-actions { position: fixed; bottom: 0; right: 0; width: min(380px, 92vw); display: grid; grid-template-columns: auto 1fr; gap: 8px; padding: 12px 16px max(12px, env(safe-area-inset-bottom)); background: var(--surface); border-top: 1px solid var(--line); }
</style>
