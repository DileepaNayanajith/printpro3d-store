<script setup lang="ts">
import { computed } from 'vue'
// Phone shortcuts under the hero, so shoppers reach a category without scrolling past the robot.
const quickCats = [
  { label: 'Development boards', to: '/products?category=development-boards' },
  { label: 'Sensors', to: '/products?category=sensors' },
  { label: 'Robotics kits', to: '/products?group=robotics' },
  { label: '3D printing', to: '/products?group=3d-printing' },
  { label: 'RC cars', to: '/products?category=rc-cars' },
  { label: 'Drones', to: '/products?group=drones' },
]
import { ArrowRightIcon, BanknotesIcon, ChatBubbleLeftRightIcon, CubeIcon, TruckIcon, WrenchScrewdriverIcon } from '@heroicons/vue/24/outline'
import HeroRobot from '../components/HeroRobot.vue'
import ProductCard from '../components/ProductCard.vue'
import ProductImage from '../components/ProductImage.vue'
import StlQuote from '../components/StlQuote.vue'
import catalog from '../data/live-products'
import { publicProducts } from '../lib/seo'
import { COD_DELIVERY_FEE, WHATSAPP_DISPLAY, formatLKR, whatsappLink } from '../lib/store-config'

const products = computed(() => publicProducts(catalog))
const byId = (id: number) => products.value.find(p => p.id === id)
const countIn = (categories: string[]) => products.value.filter(p => categories.includes(p.category)).length
const ids = (list: number[]) => list.map(byId).filter((p): p is NonNullable<ReturnType<typeof byId>> => !!p)

// Category tiles use real product photography from the catalogue.
const tiles = computed(() => [
  { label: 'Electronics', to: '/products?group=electronics', categories: ['development-boards', 'sensors', 'displays'], image: '/products/esp32-30p-c.webp', size: 'xl' },
  { label: '3D Printing', to: '/products?group=3d-printing', categories: ['filament', '3d-printed-models', 'display-racks'], image: '/products/esun-pla-blk.webp', size: 'wide' },
  { label: 'Development boards', to: '/products?category=development-boards', categories: ['development-boards'], image: '/products/stm32-f411-blk.webp' },
  { label: 'Sensors and modules', to: '/products?category=sensors', categories: ['sensors'], image: '/products/hc-sr04.webp' },
  { label: 'Robotics and DIY kits', to: '/products?category=robotics', categories: ['robotics'], image: '/products/chassis-4wd.webp' },
  { label: 'Display racks', to: '/products?category=display-racks', categories: ['display-racks'], image: '/products/rack-132-green.webp' },
  { label: 'RC vehicles', to: '/products?category=rc-cars', categories: ['rc-cars'], image: '/products/rc-crawler-2wd-reference.jpg' },
  { label: 'Drones and accessories', to: '/products?group=drones', categories: ['drones', 'drone-spare-parts'], image: '/products/e99-max.png' },
].map(tile => ({ ...tile, count: countIn(tile.categories) })))

const featured = computed(() => ids([1001, 1036, 1003, 1014, 8, 1018, 1037, 1007, 1008, 1021]).filter(p => p.stock !== 0).slice(0, 8))

const collections = computed(() => [
  { id: 'electronics', title: 'Electronics and development boards', text: 'ESP32, STM32 and Arduino-compatible boards with the sensors and displays to go with them.', to: '/products?group=electronics', cta: 'Shop electronics', items: ids([1018, 1005, 1013, 1017]) },
  { id: 'robotics', title: 'Robotics', text: 'Companion robots, AI kits, chassis and motor drivers for builds that move.', to: '/products?category=robotics', cta: 'Shop robotics', feature: byId(1036), items: ids([1037, 1021, 1006]) },
  { id: 'rc', title: 'RC cars', text: 'Crawlers and trucks, from a rechargeable 2WD starter to 1:12 scale 4WD.', to: '/products?category=rc-cars', cta: 'Shop RC cars', items: ids([6, 7, 1026, 1033]) },
  { id: 'drones', title: 'Camera drones', text: 'Foldable camera drones, batteries and spare parts.', to: '/products?group=drones', cta: 'Shop drones and spares', items: ids([1, 4, 1027, 1030]) },
  { id: 'printed', title: 'Custom 3D printed products', text: 'Display racks for collectors, printed figure packs, and your own designs printed to order.', to: '/products?group=3d-printing', cta: 'Shop 3D printed', items: ids([8, 1024, 1035, 1023]) },
])
const dronesSoldOut = computed(() => ids([1, 2, 3, 4, 5]).every(p => p.stock === 0))

const trust = [
  { icon: TruckIcon, title: 'Islandwide delivery', text: 'We deliver to every district in Sri Lanka.' },
  { icon: BanknotesIcon, title: 'Cash on delivery', text: `Pay when it arrives. Delivery is ${formatLKR(COD_DELIVERY_FEE)}.` },
  { icon: CubeIcon, title: 'Bank deposit', text: 'Free delivery. Send your slip on WhatsApp and we confirm before dispatch.' },
  { icon: ChatBubbleLeftRightIcon, title: 'WhatsApp support', text: `Questions about a product or order? Message ${WHATSAPP_DISPLAY}.`, href: whatsappLink() },
  { icon: WrenchScrewdriverIcon, title: 'Custom manufacturing', text: 'Send an STL and we print it in the material and colour you choose.', to: '/custom-print' },
]

const faqs = [
  { question: 'Do you deliver across Sri Lanka?', answer: `Yes. Islandwide delivery is available. Cash-on-delivery orders include a ${formatLKR(COD_DELIVERY_FEE)} delivery fee.` },
  { question: 'How do I get free delivery?', answer: 'Choose bank deposit at checkout to receive free delivery on your order.' },
  { question: 'How is product availability confirmed?', answer: 'Stock indicators are shown on each product. Our team will confirm final availability after you place the order.' },
  { question: 'How much does a custom print cost?', answer: 'It depends on the model size, material and quantity. Upload your STL, choose your options and we reply on WhatsApp with the exact price and print time.' },
]
</script>

<template>
  <div class="home">
    <!-- Hero -->
    <section class="hero" aria-labelledby="hero-title">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1 id="hero-title" class="t-display hero-title"><span>Imagine it.</span><span>Build it.</span><span>Bring it to life.</span></h1>
          <p class="t-lead hero-lead">Discover 3D printing, electronics and robotics for your next big idea.</p>
          <div class="hero-ctas">
            <router-link to="/products" class="btn btn-ink btn-lg">Shop Products</router-link>
            <router-link to="/custom-print" class="btn btn-line btn-lg">Get a 3D Print Quote</router-link>
          </div>
          <nav class="quick-cats" aria-label="Popular categories">
            <router-link v-for="chip in quickCats" :key="chip.to" :to="chip.to" class="quick-cat">{{ chip.label }}</router-link>
          </nav>
        </div>
        <div class="hero-visual"><HeroRobot /></div>
      </div>
    </section>

    <!-- Shop by category -->
    <section class="section" aria-labelledby="cat-title">
      <div class="wrap">
        <div class="section-head">
          <h2 id="cat-title" class="t-h2">Shop by category</h2>
          <router-link to="/products" class="head-link">All {{ products.length }} products <ArrowRightIcon class="h-4 w-4" /></router-link>
        </div>
        <div class="tiles">
          <router-link v-for="(tile, index) in tiles" :key="tile.label" :to="tile.to" :class="['tile', tile.size && `tile-${tile.size}`]">
            <span class="tile-text"><span class="tile-label">{{ tile.label }}</span><span class="tile-count tabular">{{ tile.count }} {{ tile.count === 1 ? 'product' : 'products' }}</span></span>
            <ProductImage :src="tile.image" alt="" :eager="index < 2" class="tile-img" sizes="(max-width: 768px) 50vw, 25vw" />
            <ArrowRightIcon class="tile-arrow" aria-hidden="true" />
          </router-link>
        </div>
      </div>
    </section>

    <!-- Featured -->
    <section class="section section-tight" aria-labelledby="featured-title">
      <div class="wrap">
        <div class="section-head">
          <div><h2 id="featured-title" class="t-h2">In stock now</h2><p class="t-muted mt-2">Popular picks, ready to ship.</p></div>
          <router-link to="/products" class="head-link">Shop all <ArrowRightIcon class="h-4 w-4" /></router-link>
        </div>
        <div class="product-grid">
          <ProductCard v-for="product in featured" :key="product.id" :product="product" />
        </div>
      </div>
    </section>

    <!-- Custom 3D printing -->
    <section id="custom-print" class="print on-dark" aria-labelledby="print-title">
      <div class="wrap">
        <div class="print-head">
          <h2 id="print-title" class="t-h1">Your idea, printed.</h2>
          <p class="print-lead">Upload an STL, turn it around in 3D, pick a material and colour. We reply on WhatsApp with the exact price and print time.</p>
        </div>
        <StlQuote tone="dark" id-prefix="home-quote" />
      </div>
    </section>

    <!-- Collections -->
    <section class="section" aria-labelledby="collections-title">
      <div class="wrap">
        <h2 id="collections-title" class="sr-only">Collections</h2>
        <article v-for="(collection, index) in collections" :key="collection.id" :class="['collection', `collection-${collection.id}`, { 'is-flipped': index % 2 === 1 }]" :aria-labelledby="`col-${collection.id}`">
          <div class="collection-copy">
            <h3 :id="`col-${collection.id}`" class="t-h2">{{ collection.title }}</h3>
            <p class="t-lead mt-3">{{ collection.text }}</p>
            <p v-if="collection.id === 'drones' && dronesSoldOut" class="soldout-note">Our drones are sold out right now. <a :href="whatsappLink('Hello PRINTPRO3D, when will camera drones be back in stock?')" target="_blank" rel="noopener noreferrer">Ask about restock dates on WhatsApp</a>.</p>
            <router-link :to="collection.to" class="btn btn-line mt-6">{{ collection.cta }} <ArrowRightIcon class="h-4 w-4" /></router-link>
          </div>
          <div class="collection-items">
            <router-link v-if="collection.feature" :to="`/products/${collection.feature.id}`" class="feature">
              <ProductImage :src="collection.feature.thumbnail" :alt="collection.feature.title" class="feature-img" />
              <span class="feature-cap"><span class="font-medium">{{ collection.feature.title }}</span><span class="tabular">{{ formatLKR(collection.feature.price) }}</span></span>
            </router-link>
            <div class="rail collection-rail">
              <ProductCard v-for="product in collection.items" :key="product.id" :product="product" class="rail-card" heading-level="h3" />
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Trust -->
    <section class="trust" aria-labelledby="trust-title">
      <div class="wrap">
        <h2 id="trust-title" class="t-h2">Buying from PRINTPRO3D</h2>
        <ul class="trust-grid">
          <li v-for="item in trust" :key="item.title" class="trust-item">
            <component :is="item.icon" class="trust-icon" aria-hidden="true" />
            <h3 class="trust-title">{{ item.title }}</h3>
            <p class="trust-text">{{ item.text }}</p>
            <a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer" class="trust-link">Open WhatsApp</a>
            <router-link v-else-if="item.to" :to="item.to" class="trust-link">Get a quote</router-link>
          </li>
        </ul>
      </div>
    </section>

    <!-- FAQ -->
    <section class="section faq" aria-labelledby="faq-title">
      <div class="wrap faq-grid">
        <div>
          <h2 id="faq-title" class="t-h2">Questions, answered</h2>
          <p class="t-muted mt-3 max-w-sm">Something else? Message us on WhatsApp and a person from our team will reply.</p>
        </div>
        <div class="faq-list">
          <details v-for="(faq, index) in faqs" :key="faq.question" :open="index === 0">
            <summary>{{ faq.question }}</summary>
            <p>{{ faq.answer }}</p>
          </details>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home { background: var(--bg); }
.section { padding-block: clamp(56px, 8vw, 112px); }
.section-tight { padding-top: 0; }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 28px; }
.head-link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-size: .925rem; font-weight: 500; color: var(--ink); white-space: nowrap; }
.head-link:hover { color: var(--accent-ink); }

/* Hero */
.hero { border-bottom: 1px solid var(--line); overflow: hidden; }
.hero-grid { display: grid; align-items: center; gap: 8px; padding-top: clamp(32px, 6vw, 72px); }
@media (min-width: 1024px) { .hero-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 24px; min-height: min(660px, calc(100svh - 108px)); padding-top: 0; } }
.hero-copy { min-width: 0; }
.hero-title { display: flex; flex-direction: column; margin: 0; }
.hero-lead { margin-top: 24px; max-width: 34ch; }
.hero-ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 32px; }
.hero-visual { position: relative; height: clamp(340px, 82vw, 520px); margin-inline: -8px; }
@media (min-width: 1024px) { .hero-visual { height: 100%; min-height: 540px; margin: 0 -24px 0 0; } }
@media (max-width: 479px) { .hero-ctas .btn { flex: 1 1 100%; } }
.quick-cats { display: none; }
@media (max-width: 1023px) {
  .hero-lead { margin-top: 16px; }
  .hero-ctas { margin-top: 24px; }
  .hero-visual { height: clamp(260px, 62vw, 440px); }
  .quick-cats { display: flex; gap: 8px; margin: 20px calc(-1 * clamp(16px, 4vw, 40px)) 0; padding: 0 clamp(16px, 4vw, 40px) 4px; overflow-x: auto; scrollbar-width: none; }
  .quick-cats::-webkit-scrollbar { display: none; }
  .quick-cat { flex: none; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 20px; background: var(--surface); font-size: .875rem; font-weight: 500; color: var(--ink); white-space: nowrap; }
  .quick-cat:active { background: var(--surface-2); }
}
@media (min-width: 380px) and (max-width: 479px) {
  .hero-ctas { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .hero-ctas .btn { min-height: 50px; padding: 0 10px; font-size: .9rem; white-space: normal; line-height: 1.2; text-align: center; }
}

/* Category tiles */
.tiles { display: grid; gap: 12px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 768px) { .tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 210px; } }
@media (min-width: 1280px) { .tiles { grid-auto-rows: 240px; } }
.tile { position: relative; display: block; min-height: 180px; overflow: hidden; border-radius: var(--radius-m); background: #fff; border: 1px solid var(--line); color: #111; isolation: isolate; }
.tile-xl { grid-column: span 2; }
@media (min-width: 768px) { .tile-xl { grid-row: span 2; } .tile-wide { grid-column: span 2; } .tile { min-height: 0; } }
.tile-text { position: absolute; left: 16px; top: 14px; right: 44px; z-index: 1; display: flex; flex-direction: column; gap: 2px; }
.tile-label { font-size: 1rem; font-weight: 550; letter-spacing: -.015em; line-height: 1.2; }
.tile-xl .tile-label { font-size: clamp(1.25rem, 2.2vw, 1.75rem); letter-spacing: -.03em; }
.tile-count { font-size: .8rem; color: #686868; }
.tile-img { position: absolute; left: 12px; right: 12px; top: 64px; bottom: 12px; width: calc(100% - 24px); height: calc(100% - 76px); object-fit: contain; transition: transform .5s var(--ease); z-index: -1; }
.tile-xl .tile-img { left: 12%; right: 12%; width: 76%; top: 96px; height: calc(100% - 120px); }
@media (min-width: 768px) { .tile-wide .tile-img { left: auto; right: 16px; top: 16px; width: 52%; height: calc(100% - 32px); } .tile-wide .tile-text { right: 52%; } }
@media (max-width: 767px) { .tile-xl { min-height: 260px; } .tile-xl .tile-img { top: 72px; height: calc(100% - 84px); } }
.tile:hover .tile-img { transform: scale(1.05) translateY(-2px); }
.tile-arrow { position: absolute; right: 14px; top: 16px; width: 18px; height: 18px; color: #111; transition: transform .2s var(--ease), color .2s; }
.tile:hover .tile-arrow { transform: translateX(3px); color: var(--accent); }
.tile:hover { border-color: #d4d4d0; }

/* Product grid */
.product-grid { display: grid; gap: 12px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (min-width: 900px) { .product-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } }
@media (min-width: 1200px) { .product-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

/* Custom print */
.print { background: var(--dark); color: var(--dark-ink); padding-block: clamp(64px, 9vw, 128px); }
.print-head { display: grid; gap: 16px; margin-bottom: 36px; }
@media (min-width: 1024px) { .print-head { grid-template-columns: 1fr 1fr; align-items: end; gap: 48px; } }
.print-head .t-h1 { color: var(--dark-ink); margin: 0; }
.print-lead { margin: 0; max-width: 46ch; font-size: 1.05rem; line-height: 1.6; color: var(--dark-muted); }

/* Collections */
.collection { display: grid; gap: 24px; padding-block: 40px; border-top: 1px solid var(--line); }
.collection:first-of-type { border-top: 0; padding-top: 0; }
@media (min-width: 1024px) { .collection { grid-template-columns: minmax(260px, 1fr) minmax(0, 2.4fr); gap: 48px; padding-block: 56px; } .collection.is-flipped { grid-template-columns: minmax(0, 2.4fr) minmax(260px, 1fr); } .collection.is-flipped .collection-copy { order: 2; } }
.collection-copy { align-self: start; }
@media (min-width: 1024px) { .collection-copy { position: sticky; top: 104px; } }
.collection-copy .t-lead { max-width: 38ch; }
.collection-items { display: grid; gap: 12px; min-width: 0; }
.collection-robotics .collection-items { grid-template-columns: 1fr; }
@media (min-width: 900px) { .collection-robotics .collection-items { grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); align-items: stretch; } .collection-robotics .collection-rail { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } .collection-robotics .rail-card:nth-child(3) { display: none; } }
.collection-rail .rail-card { flex: 0 0 min(260px, 70vw); }
@media (min-width: 1024px) { .collection-rail { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); overflow: visible; } .collection-rail .rail-card { flex: initial; } }
.feature { position: relative; display: block; min-height: 340px; overflow: hidden; border-radius: var(--radius-m); background: #fff; border: 1px solid var(--line); color: #111; }
.feature-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .6s var(--ease); }
.feature:hover .feature-img { transform: scale(1.03); }
.feature-cap { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; gap: 12px; padding: 40px 16px 14px; font-size: .95rem; color: #f2f2f0; background: linear-gradient(transparent, rgb(0 0 0 / .72)); }
.soldout-note { margin-top: 16px; max-width: 40ch; padding: 12px 14px; border-left: 2px solid var(--accent); background: var(--surface); font-size: .9rem; line-height: 1.5; color: var(--ink); }
.soldout-note a { text-decoration: underline; text-underline-offset: 3px; }

/* Trust */
.trust { padding-block: clamp(56px, 7vw, 96px); background: var(--surface); border-block: 1px solid var(--line); }
.trust-grid { display: grid; margin: 32px 0 0; padding: 0; list-style: none; grid-template-columns: 1fr; border-top: 1px solid var(--line); }
@media (min-width: 640px) { .trust-grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .trust-grid { grid-template-columns: repeat(5, 1fr); } }
.trust-item { padding: 24px 20px 24px 0; border-bottom: 1px solid var(--line); }
@media (min-width: 1024px) { .trust-item { border-bottom: 0; border-right: 1px solid var(--line); padding: 28px 24px 8px; } .trust-item:first-child { padding-left: 0; } .trust-item:last-child { border-right: 0; } }
.trust-icon { width: 24px; height: 24px; color: var(--accent); stroke-width: 1.5; }
.trust-title { margin: 16px 0 0; font-size: 1rem; font-weight: 600; }
.trust-text { margin: 6px 0 0; font-size: .9rem; line-height: 1.55; color: var(--muted); }
.trust-link { display: inline-flex; min-height: 40px; align-items: center; font-size: .875rem; font-weight: 500; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); }
.trust-link:hover { text-decoration-color: var(--accent); }

/* FAQ */
.faq-grid { display: grid; gap: 32px; }
@media (min-width: 1024px) { .faq-grid { grid-template-columns: 1fr 1.6fr; gap: 64px; } }
.faq-list { border-top: 1px solid var(--line); }
details { border-bottom: 1px solid var(--line); }
summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; padding: 16px 0; cursor: pointer; list-style: none; font-size: 1.05rem; font-weight: 550; letter-spacing: -.01em; }
summary::-webkit-details-marker { display: none; }
summary::after { content: ""; width: 12px; height: 12px; flex-shrink: 0; background: linear-gradient(var(--ink), var(--ink)) center / 12px 1.5px no-repeat, linear-gradient(var(--ink), var(--ink)) center / 1.5px 12px no-repeat; transition: transform .2s var(--ease); }
details[open] summary::after { transform: rotate(45deg); }
details p { margin: 0; padding: 0 0 20px; max-width: 60ch; line-height: 1.65; color: var(--muted); }
</style>
