<script setup lang="ts">
import StlQuote from '../components/StlQuote.vue'
import { whatsappLink, WHATSAPP_DISPLAY } from '../lib/store-config'
const steps = [
  { title: 'Upload and check', text: 'Add your STL. We show it in 3D with its size and volume, worked out from the file on your device.' },
  { title: 'Choose how it’s printed', text: 'Pick material, colour, infill and how many copies. Add notes about finish or deadlines.' },
  { title: 'Get your price on WhatsApp', text: 'Your request opens in WhatsApp. Attach the STL there and we reply with the price, print time and delivery.' },
]
</script>

<template>
  <div class="cp">
    <section class="wrap cp-head">
      <h1 class="t-h1">Custom 3D printing</h1>
      <p class="t-lead mt-4 max-w-2xl">Send us a model and we print it. Prices depend on size, material and quantity, so every quote is confirmed by a person on WhatsApp. No automated estimates.</p>
    </section>
    <section class="wrap" aria-label="Quote request">
      <StlQuote tone="light" id-prefix="page-quote" />
    </section>
    <section class="wrap cp-steps" aria-labelledby="how-title">
      <h2 id="how-title" class="t-h2">How a quote works</h2>
      <ol>
        <li v-for="(step, index) in steps" :key="step.title"><span class="no tabular">{{ index + 1 }}</span><h3 class="t-h3">{{ step.title }}</h3><p>{{ step.text }}</p></li>
      </ol>
      <p class="t-muted mt-8">No STL yet? Describe what you need and send photos or sketches to <a :href="whatsappLink('Hello PRINTPRO3D, I would like help with a custom 3D print.')" target="_blank" rel="noopener noreferrer" class="u">WhatsApp {{ WHATSAPP_DISPLAY }}</a>.</p>
    </section>
  </div>
</template>

<style scoped>
.cp { padding-bottom: 96px; }
.cp-head { padding-block: 40px 32px; }
.cp-steps { margin-top: 96px; }
.cp-steps ol { display: grid; gap: 0; margin: 28px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
@media (min-width: 900px) { .cp-steps ol { grid-template-columns: repeat(3, 1fr); } .cp-steps li + li { border-left: 1px solid var(--line); padding-left: 28px; } }
.cp-steps li { padding: 24px 24px 24px 0; border-bottom: 1px solid var(--line); }
@media (min-width: 900px) { .cp-steps li { border-bottom: 0; } }
.no { display: grid; place-items: center; width: 30px; height: 30px; margin-bottom: 18px; border-radius: 50%; background: var(--accent); color: #111; font-weight: 600; font-size: .85rem; }
.cp-steps p { margin: 8px 0 0; color: var(--muted); line-height: 1.6; max-width: 40ch; }
.u { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
</style>
