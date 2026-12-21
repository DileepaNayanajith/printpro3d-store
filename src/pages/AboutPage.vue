<script setup lang="ts">
const pillars = [
  { title: 'Curated products', text: 'A focused selection of maker electronics, robotics, 3D printing supplies, RC vehicles and camera drones.' },
  { title: 'Clear information', text: 'Straightforward prices in LKR, live stock indicators and product details to help you choose confidently.' },
  { title: 'Flexible delivery', text: 'Islandwide delivery with cash-on-delivery and free-delivery bank deposit options.' },
  { title: 'Made to order', text: 'Custom 3D printing from your own STL files, quoted by a person on WhatsApp.' },
]
const journey = [
  { title: 'Discover', text: 'Explore the collection, compare prices and find the right product.' },
  { title: 'Order', text: 'Add your favourites to the cart and choose a convenient payment option.' },
  { title: 'Receive', text: 'We confirm your order and arrange islandwide delivery.' },
]
</script>

<template>
  <div class="about">
    <section class="wrap a-hero">
      <h1 class="t-display a-title">Technology for people who love to build.</h1>
      <p class="t-lead mt-6 max-w-2xl">PRINTPRO3D is a Sri Lankan store for makers: development boards and sensors, robotics kits, 3D printing, RC vehicles and drones, with custom printing for the parts you can’t buy.</p>
    </section>
    <section class="wrap a-sec" aria-labelledby="approach">
      <h2 id="approach" class="t-h2">Our approach</h2>
      <ul class="pillars"><li v-for="p in pillars" :key="p.title"><h3 class="t-h3">{{ p.title }}</h3><p>{{ p.text }}</p></li></ul>
    </section>
    <section class="wrap a-sec" aria-labelledby="how">
      <h2 id="how" class="t-h2">From discovery to delivery</h2>
      <ol class="journey"><li v-for="(step, i) in journey" :key="step.title"><span class="no tabular">{{ i + 1 }}</span><h3 class="t-h3">{{ step.title }}</h3><p>{{ step.text }}</p></li></ol>
    </section>
    <section class="a-cta on-dark">
      <div class="wrap a-cta-inner">
        <h2 class="t-h2">Find the parts for your next build.</h2>
        <div class="flex flex-wrap gap-2"><router-link to="/products" class="btn btn-accent btn-lg">Shop products</router-link><router-link to="/custom-print" class="btn btn-line btn-lg">Get a print quote</router-link></div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.a-hero { padding-block: clamp(56px, 9vw, 120px) 56px; border-bottom: 1px solid var(--line); }
.a-title { max-width: 14ch; }
.a-sec { padding-block: 64px; }
.pillars, .journey { display: grid; margin: 28px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
@media (min-width: 768px) { .pillars { grid-template-columns: repeat(2, 1fr); } .journey { grid-template-columns: repeat(3, 1fr); } }
@media (min-width: 1100px) { .pillars { grid-template-columns: repeat(4, 1fr); } }
.pillars li, .journey li { padding: 24px 24px 24px 0; border-bottom: 1px solid var(--line); }
.pillars p, .journey p { margin: 8px 0 0; color: var(--muted); line-height: 1.6; }
.no { display: grid; place-items: center; width: 30px; height: 30px; margin-bottom: 16px; border-radius: 50%; border: 1px solid var(--line-strong); font-size: .85rem; font-weight: 600; }
.a-cta { background: var(--dark); color: var(--dark-ink); padding-block: 72px; }
.a-cta-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; }
.a-cta .t-h2 { max-width: 18ch; color: var(--dark-ink); }
</style>
