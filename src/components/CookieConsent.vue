<script setup lang="ts">
import { consentOpen, chooseConsent, privacySignal } from '../lib/consent'
</script>
<template>
  <section v-if="consentOpen" role="region" aria-label="Analytics privacy choices" class="consent">
    <h2 class="text-base font-semibold">Your privacy choices</h2>
    <p class="mt-2 text-sm leading-relaxed text-[var(--muted)]">We use essential storage for shopping and sign-in. With your permission, Google Analytics and our visitor statistics help us understand store usage. Separately, optional Meta advertising measurement helps us measure ads and find interested shoppers. Both stay off until you choose. <router-link to="/privacy" class="underline underline-offset-2 text-[var(--ink)]">Privacy policy</router-link></p>
    <p v-if="privacySignal()" class="mt-2 text-sm">Your browser’s privacy signal keeps optional analytics off.</p>
    <div class="consent-actions">
      <button class="btn btn-line btn-sm" @click="chooseConsent(false)">Reject optional</button>
      <button :disabled="privacySignal()" class="btn btn-line btn-sm" @click="chooseConsent(true)">Accept analytics</button>
      <button :disabled="privacySignal()" class="btn btn-ink btn-sm" @click="chooseConsent(true,true)">Accept analytics &amp; advertising</button>
    </div>
  </section>
</template>
<style scoped>
.consent { position: fixed; left: 12px; right: 12px; bottom: max(12px, env(safe-area-inset-bottom)); z-index: 100; max-width: 560px; max-height: 70dvh; overflow-y: auto; padding: 20px; background: var(--surface); color: var(--ink); border: 1px solid var(--line); border-radius: var(--radius-l); box-shadow: 0 24px 60px -20px rgb(0 0 0 / .35); }
@media (min-width: 640px) { .consent { left: 24px; right: auto; bottom: 24px; } }
.consent-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.consent-actions .btn { min-height: 44px; }
</style>
