<script setup lang="ts">
import { CheckCircleIcon, ExclamationTriangleIcon, ShieldCheckIcon } from '@heroicons/vue/24/outline'
const covered = ['Manufacturing defects under normal intended use', 'Electrical or electronic faults not caused by misuse', 'Items that do not reasonably match the confirmed product', 'Additional manufacturer coverage stated with the product']
const notCovered = ['Crash, impact, water, heat or accidental damage', 'Incorrect charging, unsafe use or failure to follow the manual', 'Unauthorised repairs, modifications or opened components', 'Normal wear, cosmetic marks or damage after delivery']
import { openSupportChat as openLiveChat } from '../lib/support'
</script>

<template>
  <div class="wrap policy">
    <header class="policy-head">
      <p class="section-kicker">Customer protection</p>
      <h1 class="t-h1">Warranty policy</h1>
      <p class="t-lead mt-4">Our electronic products include a minimum six-month guarantee from the date of sale or receipt, subject to applicable law and the conditions below. A product may include longer manufacturer coverage where stated.</p>
    </header>

    <div class="guarantee">
      <ShieldCheckIcon class="h-7 w-7 shrink-0" aria-hidden="true" />
      <div>
        <h2 class="t-h3">Minimum 6-month guarantee</h2>
        <p class="t-muted mt-1">Keep your receipt, order reference, packaging and supplied accessories. These help us assess and resolve a warranty request quickly.</p>
      </div>
    </div>

    <div class="cover-grid">
      <section class="cover">
        <h2 class="t-h3">What is covered</h2>
        <ul><li v-for="item in covered" :key="item"><CheckCircleIcon class="ico ok" aria-hidden="true" /><span>{{ item }}</span></li></ul>
      </section>
      <section class="cover">
        <h2 class="t-h3">What is normally not covered</h2>
        <ul><li v-for="item in notCovered" :key="item"><ExclamationTriangleIcon class="ico warn" aria-hidden="true" /><span>{{ item }}</span></li></ul>
      </section>
    </div>

    <section class="block">
      <h2 class="t-h3">How to make a warranty request</h2>
      <ol class="steps">
        <li><span class="step-n tabular">1</span><p>Contact us promptly with the order reference and a description of the issue.</p></li>
        <li><span class="step-n tabular">2</span><p>Provide clear photos or video and retain all included parts and packaging.</p></li>
        <li><span class="step-n tabular">3</span><p>Allow the item to be inspected before repair, replacement or another remedy is confirmed.</p></li>
      </ol>
    </section>

    <section class="block">
      <h2 class="t-h3">Assessment and remedy</h2>
      <p class="t-muted mt-2">After assessment, an appropriate repair, replacement, refund or other remedy will be offered where the claim is valid and as required by applicable law. This policy does not reduce any mandatory consumer rights.</p>
    </section>

    <div class="actions">
      <button type="button" class="btn btn-ink" @click="openLiveChat">Start a warranty request</button>
      <router-link to="/terms" class="btn btn-line">Read terms</router-link>
    </div>
  </div>
</template>

<style scoped>
.policy { max-width: 920px; padding-block: 56px 88px; }
.policy-head { max-width: 680px; }
.guarantee { display: flex; gap: 16px; margin-top: 40px; padding: 24px; border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: var(--radius-m); background: var(--surface); color: var(--ink); }
.cover-grid { display: grid; gap: 16px; margin-top: 16px; }
@media (min-width: 768px) { .cover-grid { grid-template-columns: 1fr 1fr; } }
.cover, .block { padding: 24px; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface); }
.block { margin-top: 16px; }
.cover ul { margin-top: 16px; display: grid; gap: 12px; }
.cover li { display: flex; gap: 10px; color: var(--ink-2); line-height: 1.5; }
.ico { width: 20px; height: 20px; flex-shrink: 0; margin-top: 2px; }
.ok { color: var(--success); }
.warn { color: var(--accent-ink); }
.steps { margin-top: 16px; display: grid; gap: 16px; }
@media (min-width: 768px) { .steps { grid-template-columns: repeat(3, 1fr); } }
.steps li { display: flex; gap: 12px; color: var(--ink-2); line-height: 1.5; }
.step-n { width: 26px; height: 26px; flex-shrink: 0; display: grid; place-items: center; border: 1px solid var(--line-strong); border-radius: 50%; font-size: 13px; font-weight: 600; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 32px; }
</style>
