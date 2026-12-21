<script setup lang="ts">
import { useRouter } from 'vue-router'
import { WHATSAPP_DISPLAY, formatLKR, whatsappLink } from '../lib/store-config'

const router = useRouter()
let orderReference = ''
let payment = ''
let total = 0
try { const receipt = JSON.parse(sessionStorage.getItem('oms-order-receipt') || 'null'); orderReference = receipt?.reference || ''; payment = receipt?.payment || ''; total = Number(receipt?.total) || 0 } catch {}
const paymentLink = whatsappLink(`Hello PRINTPRO3D, my order ID is ${orderReference}. I selected bank deposit. I am sending my payment slip for verification.`)
if (!orderReference) router.replace('/cart')
const steps = payment === 'bank'
  ? ['Send your payment slip on WhatsApp with your order ID.', 'We verify the payment and confirm your order.', 'Your order is packed and sent with islandwide delivery.']
  : ['We review your order and call or message you to confirm.', 'Your order is packed and handed to the courier.', 'Pay cash when the parcel arrives.']
</script>

<template>
  <div class="done wrap">
    <div class="done-inner">
      <svg class="done-mark" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m17 29 7 7 15-16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h1 class="t-h1 mt-6">Order received</h1>
      <p class="t-lead mt-3">Thank you. Our team will contact you to confirm the order and delivery details.</p>

      <dl class="receipt">
        <div><dt>Order reference</dt><dd class="ref tabular">{{ orderReference }}</dd></div>
        <div v-if="total"><dt>Total</dt><dd class="tabular">{{ formatLKR(total) }}</dd></div>
        <div><dt>Payment</dt><dd>{{ payment === 'bank' ? 'Bank deposit' : 'Cash on delivery' }}</dd></div>
      </dl>

      <section v-if="payment === 'bank'" class="slip" aria-labelledby="slip-title">
        <h2 id="slip-title" class="t-h3">Send your payment slip</h2>
        <p class="mt-2">Send order ID <strong>{{ orderReference }}</strong> and your payment slip to WhatsApp <strong>{{ WHATSAPP_DISPLAY }}</strong>. We dispatch after we verify the payment.</p>
        <a :href="paymentLink" target="_blank" rel="noopener noreferrer" class="btn btn-accent mt-4">Send payment slip on WhatsApp</a>
        <p class="t-small t-muted mt-3">Attach the slip photo in WhatsApp, then press Send.</p>
      </section>

      <section class="next" aria-labelledby="next-title">
        <h2 id="next-title" class="t-h3">What happens next</h2>
        <ol><li v-for="step in steps" :key="step">{{ step }}</li></ol>
      </section>

      <div class="mt-10 flex flex-wrap gap-2">
        <router-link to="/products" class="btn btn-ink">Continue shopping</router-link>
        <router-link to="/account" class="btn btn-line">My orders and tracking</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.done { padding-block: clamp(48px, 8vw, 96px); }
.done-inner { max-width: 640px; }
.done-mark { width: 56px; height: 56px; color: var(--accent); }
.receipt { margin: 32px 0 0; border-top: 1px solid var(--line); }
.receipt div { display: flex; justify-content: space-between; gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--line); }
.receipt dt { color: var(--muted); }
.receipt dd { margin: 0; font-weight: 550; }
.ref { font-size: 1.1rem; letter-spacing: .02em; }
.slip { margin-top: 32px; padding: 20px; border-left: 2px solid var(--accent); background: var(--surface); }
.next { margin-top: 40px; }
.next ol { margin: 16px 0 0; padding: 0; list-style: none; counter-reset: s; }
.next li { counter-increment: s; position: relative; padding: 12px 0 12px 40px; border-top: 1px solid var(--line); line-height: 1.5; }
.next li::before { content: counter(s); position: absolute; left: 0; top: 12px; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; border: 1px solid var(--line-strong); font-size: .8rem; font-weight: 600; }
</style>
