<script setup lang="ts">
import { reactive } from 'vue'
import { useToast } from 'vue-toastification'
import { trackWhatsapp } from '../lib/ga4'
import { openSupportChat } from '../lib/support'
import { COD_DELIVERY_FEE, WHATSAPP_DISPLAY, formatLKR, whatsappLink } from '../lib/store-config'

// The store has no email backend, so the form prepares a WhatsApp message the customer sends themselves.
const toast = useToast()
const topics = ['A product question', 'An order I placed', 'A custom 3D print', 'Warranty or return', 'Something else']
const form = reactive({ name: '', topic: topics[0]!, order: '', message: '' })
const submit = () => {
  const text = [`Hello PRINTPRO3D, this is ${form.name.trim()}.`, `Topic: ${form.topic}`, ...(form.order.trim() ? [`Order reference: ${form.order.trim()}`] : []), '', form.message.trim()].join('\n')
  trackWhatsapp('whatsapp_contact', 'contact_form')
  window.open(whatsappLink(text), '_blank', 'noopener,noreferrer')
  toast.success('Opening your message in WhatsApp')
}
</script>

<template>
  <div class="contact wrap">
    <header class="c-head">
      <h1 class="t-h1">Contact and support</h1>
      <p class="t-lead mt-4 max-w-xl">The fastest way to reach the PRINTPRO3D team is WhatsApp. Write your message here and we open it in WhatsApp for you to send.</p>
    </header>
    <div class="c-grid">
      <form class="c-form" @submit.prevent="submit">
        <label class="field">Your name<input v-model="form.name" required autocomplete="name" class="input" /></label>
        <label class="field">What is it about?<select v-model="form.topic" class="input"><option v-for="t in topics" :key="t">{{ t }}</option></select></label>
        <label v-if="form.topic === 'An order I placed' || form.topic === 'Warranty or return'" class="field">Order reference <span class="t-muted font-normal">(optional)</span><input v-model="form.order" class="input" placeholder="For example WEB-1234" /></label>
        <label class="field">Message<textarea v-model="form.message" required rows="6" maxlength="2000" class="input resize-none" placeholder="Tell us what you need"></textarea></label>
        <button type="submit" class="btn btn-ink btn-lg">Continue in WhatsApp</button>
        <p class="t-small t-muted">WhatsApp opens with your message filled in. Nothing is sent until you press Send there.</p>
      </form>
      <aside class="c-side">
        <dl>
          <div><dt>WhatsApp</dt><dd><a :href="whatsappLink()" target="_blank" rel="noopener noreferrer">{{ WHATSAPP_DISPLAY }}</a></dd></div>
          <div><dt>Delivery</dt><dd>Islandwide. Cash on delivery {{ formatLKR(COD_DELIVERY_FEE) }}, bank deposit free.</dd></div>
          <div><dt>Orders and tracking</dt><dd><router-link to="/account">Your account</router-link></dd></div>
          <div><dt>Warranty</dt><dd>Keep your receipt, order reference and packaging. <router-link to="/warranty">Read the policy</router-link></dd></div>
          <div><dt>Quick answers</dt><dd><button type="button" @click="openSupportChat">Open the help panel</button></dd></div>
        </dl>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.contact { padding-block: 32px 96px; }
.c-head { padding-bottom: 28px; border-bottom: 1px solid var(--line); }
.c-grid { display: grid; gap: 40px; padding-top: 32px; }
@media (min-width: 1024px) { .c-grid { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 72px; } }
.c-form { display: grid; gap: 18px; align-content: start; max-width: 620px; }
.c-side dl { margin: 0; border-top: 1px solid var(--line); }
.c-side div { padding: 16px 0; border-bottom: 1px solid var(--line); }
.c-side dt { font-size: .8125rem; color: var(--muted); }
.c-side dd { margin: 4px 0 0; font-size: 1rem; line-height: 1.5; }
.c-side :is(a, button) { color: var(--ink); font-weight: 500; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); }
.c-side :is(a, button):hover { text-decoration-color: var(--accent); }
</style>
