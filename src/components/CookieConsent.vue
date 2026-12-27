<script setup lang="ts">
import { consentOpen, consentDetails, chooseConsent, privacySignal } from '../lib/consent'
</script>
<template>
  <section v-if="consentOpen && !consentDetails" role="region" aria-label="Analytics privacy choices" class="consent-bar">
    <p>Allow optional cookies for store statistics and Meta ads? <button type="button" class="consent-more" @click="consentDetails = true">Options</button></p>
    <div class="consent-bar-actions">
      <button type="button" class="btn btn-line btn-sm" @click="chooseConsent(false)">Reject</button>
      <button type="button" class="btn btn-line btn-sm" @click="chooseConsent(true,true)">Accept all</button>
    </div>
  </section>
  <section v-else-if="consentOpen" role="region" aria-label="Analytics privacy choices" class="consent">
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
/* Sits above the phone tab bar or purchase dock, so it never covers a shopping control. */
.consent-bar { position: fixed; left: 8px; right: 8px; bottom: calc(8px + var(--dock, 0px) + var(--tabbar, 0px)); z-index: 64; display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 12px; background: var(--surface); color: var(--muted); border: 1px solid var(--line); border-radius: 10px; font-size: .75rem; line-height: 1.35; }
.consent-bar p { flex: 1; margin: 0; }
.consent-more { padding: 4px 0; color: var(--ink); text-decoration: underline; text-underline-offset: 2px; }
.consent-bar-actions { display: flex; flex-shrink: 0; gap: 6px; }
.consent-bar-actions .btn { min-height: 40px; padding: 0 .7rem; font-size: .75rem; }
@media (min-width: 640px) { .consent-bar { left: 16px; right: auto; max-width: 480px; } }
.consent { position: fixed; left: 12px; right: 12px; bottom: max(12px, env(safe-area-inset-bottom)); z-index: 100; max-width: 560px; max-height: 70dvh; overflow-y: auto; padding: 20px; background: var(--surface); color: var(--ink); border: 1px solid var(--line); border-radius: var(--radius-l); box-shadow: 0 24px 60px -20px rgb(0 0 0 / .35); }
@media (min-width: 640px) { .consent { left: 24px; right: auto; bottom: 24px; } }
.consent-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.consent-actions .btn { min-height: 44px; }
</style>
