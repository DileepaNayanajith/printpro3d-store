<script setup lang="ts">
import { trackShipping, recordOrder } from '../lib/ga4'
import { metaAttribution, metaOrderSubmitted } from '../lib/meta-pixel'
import { productSku } from '../data/catalog'
import { computed, nextTick, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { LockClosedIcon } from '@heroicons/vue/24/outline'
import { useCartStore } from '../stores/cartStore'
import { COD_DELIVERY_FEE, WHATSAPP_DISPLAY, formatLKR } from '../lib/store-config'
import ProductImage from '../components/ProductImage.vue'

const cart = useCartStore()
const router = useRouter()
const details = reactive({ fullName: '', phone: '', email: '', address: '', city: '', district: '', notes: '', payment: 'cod' })
const districts = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla', 'Monaragala', 'Ratnapura', 'Kegalle']
const deliveryFee = computed(() => details.payment === 'cod' ? COD_DELIVERY_FEE : 0)
const orderTotal = computed(() => cart.totalPrice + deliveryFee.value)

// Inline validation before the order is sent; the server validates again.
const errors = reactive<Record<string, string>>({})
const validate = () => {
  for (const key of Object.keys(errors)) delete errors[key]
  if (details.fullName.trim().length < 2) errors.fullName = 'Enter your full name.'
  const digits = details.phone.replace(/\D/g, '')
  if (digits.length < 9 || digits.length > 12) errors.phone = 'Enter a phone number like 071 234 5678.'
  if (details.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) errors.email = 'Check the email address, or leave it empty.'
  if (details.address.trim().length < 5) errors.address = 'Enter your house number, street and area.'
  if (!details.city.trim()) errors.city = 'Enter your city.'
  if (!details.district) errors.district = 'Choose your district.'
  return Object.keys(errors).length === 0
}
const firstError = async () => { await nextTick(); document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus() }

const submitting = ref(false)
const error = ref('')
const placeOrder = async () => {
  if (submitting.value) return
  if (!cart.items.length) return router.push('/products')
  if (!validate()) return firstError()
  submitting.value = true; error.value = ''
  try {
    trackShipping(cart.items)
    const payload = { ...details, items: cart.items.map(item => ({id:item.id, quantity:item.quantity, color:item.color})), expected_total_cents: Math.round(orderTotal.value*100) }
    const fingerprint = JSON.stringify(payload)
    let pending: {fingerprint:string, key:string} | null = null
    try { pending = JSON.parse(localStorage.getItem('oms-checkout-pending') || 'null') } catch {}
    if (!pending || pending.fingerprint !== fingerprint) {
      pending = {fingerprint, key:crypto.randomUUID()}
      localStorage.setItem('oms-checkout-pending',JSON.stringify(pending))
    }
    const response = await fetch('/api/checkout', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...payload,request_id:pending.key,meta_attribution:metaAttribution(cart.items,deliveryFee.value)})})
    const result = await response.json()
    if (!response.ok || !result.reference) throw new Error(result.error || 'Could not save your order. Please try again.')
    sessionStorage.setItem('oms-order-receipt',JSON.stringify({...result,payment:details.payment,total:orderTotal.value}))
    recordOrder(result.reference,cart.items,deliveryFee.value,details.payment)
    metaOrderSubmitted(result.reference,cart.items,deliveryFee.value,pending.key)
    cart.clearCart()
    localStorage.removeItem('oms-checkout-pending')
    await router.push('/success')
  } catch (e) { error.value = e instanceof Error ? e.message : 'Could not save your order. Your cart is saved.' }
  finally { submitting.value = false }
}
const summaryOpen = ref(false)
</script>

<template>
  <div class="checkout wrap">
    <header class="co-head">
      <router-link to="/cart" class="back">Back to cart</router-link>
      <h1 class="t-h1 mt-2">Checkout</h1>
      <p class="t-muted mt-3">Guest checkout is fine. <router-link to="/account" class="u">Sign in</router-link> first if you want this order in your account with tracking and returns.</p>
    </header>

    <div v-if="!cart.items.length" class="empty">
      <h2 class="t-h3">There is nothing to check out</h2>
      <p class="t-muted mt-2">Your cart is empty. Add products to place an order.</p>
      <router-link to="/products" class="btn btn-ink mt-6">Shop products</router-link>
    </div>

    <form v-else class="co-grid" novalidate @submit.prevent="placeOrder">
      <!-- Mobile summary toggle -->
      <button type="button" class="summary-toggle" :aria-expanded="summaryOpen" aria-controls="co-summary" @click="summaryOpen = !summaryOpen">
        <span>{{ summaryOpen ? 'Hide' : 'Show' }} order summary ({{ cart.totalItems }})</span><span class="tabular font-semibold">{{ formatLKR(orderTotal) }}</span>
      </button>

      <div class="co-main">
        <fieldset class="co-step">
          <legend class="step-title"><span class="step-no">1</span>Delivery details</legend>
          <div class="fields">
            <label class="field span-2">Full name<input v-model="details.fullName" autocomplete="name" class="checkout-field" :aria-invalid="!!errors.fullName" aria-describedby="e-name" @input="delete errors.fullName" /><span v-if="errors.fullName" id="e-name" class="err">{{ errors.fullName }}</span></label>
            <label class="field">Phone number<input v-model="details.phone" type="tel" inputmode="tel" autocomplete="tel" class="checkout-field" placeholder="07X XXX XXXX" :aria-invalid="!!errors.phone" aria-describedby="e-phone" @input="delete errors.phone" /><span v-if="errors.phone" id="e-phone" class="err">{{ errors.phone }}</span></label>
            <label class="field">Email <span class="opt">(optional)</span><input v-model="details.email" type="email" autocomplete="email" class="checkout-field" placeholder="you@example.com" :aria-invalid="!!errors.email" aria-describedby="e-email" @input="delete errors.email" /><span v-if="errors.email" id="e-email" class="err">{{ errors.email }}</span></label>
            <label class="field span-2">Delivery address<textarea v-model="details.address" autocomplete="street-address" rows="3" class="checkout-field resize-none" placeholder="House number, street and area" :aria-invalid="!!errors.address" aria-describedby="e-address" @input="delete errors.address"></textarea><span v-if="errors.address" id="e-address" class="err">{{ errors.address }}</span></label>
            <label class="field">City<input v-model="details.city" autocomplete="address-level2" class="checkout-field" :aria-invalid="!!errors.city" aria-describedby="e-city" @input="delete errors.city" /><span v-if="errors.city" id="e-city" class="err">{{ errors.city }}</span></label>
            <label class="field">District<select v-model="details.district" class="checkout-field" :aria-invalid="!!errors.district" aria-describedby="e-district" @change="delete errors.district"><option value="" disabled>Select district</option><option v-for="d in districts" :key="d">{{ d }}</option><option>Other</option></select><span v-if="errors.district" id="e-district" class="err">{{ errors.district }}</span></label>
            <label class="field span-2">Order notes <span class="opt">(optional)</span><textarea v-model="details.notes" rows="2" class="checkout-field resize-none" placeholder="Landmarks or delivery instructions"></textarea></label>
          </div>
        </fieldset>

        <fieldset class="co-step">
          <legend class="step-title"><span class="step-no">2</span>Payment</legend>
          <div class="pay">
            <label :class="['pay-opt', { 'is-on': details.payment === 'cod' }]"><input v-model="details.payment" type="radio" name="payment" value="cod" /><span><span class="pay-name">Cash on delivery</span><span class="pay-note">Pay when your order arrives. Delivery {{ formatLKR(COD_DELIVERY_FEE) }}.</span></span></label>
            <label :class="['pay-opt', { 'is-on': details.payment === 'bank' }]"><input v-model="details.payment" type="radio" name="payment" value="bank" /><span><span class="pay-name">Bank deposit</span><span class="pay-note">Free delivery. We dispatch after your payment is verified.</span></span></label>
          </div>
          <p v-if="details.payment === 'bank'" class="bank-note">After placing your order, send your order ID and payment slip to WhatsApp <strong>{{ WHATSAPP_DISPLAY }}</strong>. We confirm the payment before dispatch.</p>
        </fieldset>
      </div>

      <aside id="co-summary" :class="['co-summary', { 'is-open': summaryOpen }]" aria-labelledby="co-summary-title">
        <h2 id="co-summary-title" class="t-h3">Order summary</h2>
        <ul class="items">
          <li v-for="item in cart.items" :key="`${item.id}:${item.color}`">
            <span class="item-img"><ProductImage :src="item.thumbnail" alt="" sizes="64px" /><span class="item-qty tabular">{{ item.quantity }}</span></span>
            <span class="min-w-0 flex-1"><span class="block text-sm font-medium leading-snug">{{ item.title }}</span><span class="t-small t-muted">SKU {{ productSku(item) }}<template v-if="item.color"> · {{ item.color }}</template> · {{ formatLKR(item.price) }} each</span></span>
            <span class="tabular text-sm font-medium">{{ formatLKR(item.price * item.quantity) }}</span>
          </li>
        </ul>
        <dl class="totals">
          <div><dt>Subtotal</dt><dd class="tabular">{{ formatLKR(cart.totalPrice) }}</dd></div>
          <div><dt>Delivery</dt><dd class="tabular">{{ deliveryFee === 0 ? 'Free' : formatLKR(deliveryFee) }}</dd></div>
          <div class="grand"><dt>Total</dt><dd class="tabular">{{ formatLKR(orderTotal) }}</dd></div>
        </dl>
      </aside>

      <div class="co-submit">
        <button type="submit" :disabled="submitting" class="btn btn-ink btn-lg w-full">{{ submitting ? 'Placing order…' : `Place order · ${formatLKR(orderTotal)}` }}</button>
        <p v-if="error" role="alert" class="submit-error">{{ error }}</p>
        <p v-if="Object.keys(errors).length" role="alert" class="submit-error">Check the highlighted fields.</p>
        <p class="t-small t-muted mt-3 flex items-center justify-center gap-2"><LockClosedIcon class="h-4 w-4" /> Your details are sent securely and only used for this order.</p>
      </div>
    </form>
  </div>
</template>

<style scoped>
.checkout { padding-block: 24px 96px; }
.co-head { padding-bottom: 24px; border-bottom: 1px solid var(--line); }
.back { display: inline-flex; min-height: 36px; align-items: center; font-size: .875rem; color: var(--muted); }
.back::before { content: "←"; margin-right: 6px; }
.back:hover { color: var(--ink); }
.u { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
.empty { padding: 64px 0; }
.co-grid { display: grid; gap: 24px; padding-top: 24px; grid-template-areas: "toggle" "summary" "main" "submit"; }
@media (min-width: 1024px) { .co-grid { grid-template-columns: minmax(0, 1fr) 400px; grid-template-areas: "main summary" "submit summary"; column-gap: 56px; row-gap: 0; align-items: start; } }
.summary-toggle { grid-area: toggle; display: flex; justify-content: space-between; gap: 12px; align-items: center; min-height: 52px; padding: 0 16px; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface); color: var(--ink); font-size: .925rem; }
@media (min-width: 1024px) { .summary-toggle { display: none; } }
.co-main { grid-area: main; display: grid; gap: 8px; }
.co-step { margin: 0; padding: 0 0 28px; border: 0; border-bottom: 1px solid var(--line); min-width: 0; }
.co-step + .co-step { padding-top: 28px; }
.step-title { display: flex; align-items: center; gap: 10px; padding: 0; margin-bottom: 18px; font-size: 1.2rem; font-weight: 600; letter-spacing: -.02em; }
.step-no { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--ink); color: var(--bg); font-size: .8rem; font-weight: 600; }
.fields { display: grid; gap: 16px; }
@media (min-width: 640px) { .fields { grid-template-columns: 1fr 1fr; } .span-2 { grid-column: span 2; } }
.opt { font-weight: 400; color: var(--muted); }
.err { font-size: .8125rem; font-weight: 450; color: var(--danger); }
.checkout-field[aria-invalid="true"] { border-color: var(--danger); }
.pay { display: grid; gap: 10px; }
@media (min-width: 640px) { .pay { grid-template-columns: 1fr 1fr; } }
.pay-opt { display: flex; align-items: flex-start; gap: 12px; padding: 16px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--surface); cursor: pointer; transition: border-color .15s; }
.pay-opt input { width: 18px; height: 18px; margin-top: 2px; accent-color: var(--ink); flex-shrink: 0; }
.pay-opt.is-on { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
.pay-name { display: block; font-weight: 600; }
.pay-note { display: block; margin-top: 4px; font-size: .85rem; line-height: 1.45; color: var(--muted); }
.bank-note { margin: 14px 0 0; padding: 12px 14px; border-left: 2px solid var(--accent); background: var(--surface); font-size: .9rem; line-height: 1.55; }
.co-summary { grid-area: summary; display: none; padding: 20px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-l); }
.co-summary.is-open { display: block; }
@media (min-width: 1024px) { .co-summary { display: block; position: sticky; top: 96px; padding: 24px; } }
.items { margin: 16px 0 0; padding: 0; list-style: none; max-height: 320px; overflow: auto; }
.items li { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
.item-img { position: relative; width: 56px; height: 56px; flex-shrink: 0; background: #fff; border: 1px solid var(--line); border-radius: 8px; }
.item-img :deep(img) { width: 100%; height: 100%; object-fit: contain; padding: 4px; border-radius: 8px; }
.item-qty { position: absolute; right: -6px; top: -6px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--ink); color: var(--bg); font-size: .72rem; font-weight: 600; line-height: 20px; text-align: center; }
.totals { margin: 12px 0 0; }
.totals div { display: flex; justify-content: space-between; padding: 6px 0; font-size: .95rem; }
.totals dt { color: var(--muted); }
.totals dd { margin: 0; }
.totals .grand { margin-top: 8px; padding-top: 14px; border-top: 1px solid var(--line); font-size: 1.15rem; font-weight: 600; }
.totals .grand dt { color: var(--ink); }
.co-submit { grid-area: submit; padding-top: 24px; }
.submit-error { margin: 12px 0 0; padding: 12px 14px; border-radius: 8px; background: color-mix(in srgb, var(--danger) 10%, transparent); color: var(--danger); font-size: .9rem; font-weight: 500; }
</style>
