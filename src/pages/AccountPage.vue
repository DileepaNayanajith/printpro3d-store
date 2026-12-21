<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
const customer=ref<{name:string}|null>(null)
const orders=ref<any[]>([])
const mode=ref('login'), error=ref(''), busy=ref(false), loading=ref(true), googleReady=ref(false)
const form=reactive({name:'',username:'',password:''})
const reasons=reactive<Record<string,string>>({})
const googleButton=ref<HTMLElement|null>(null)
async function api(path:string,body?:unknown){
 const response=await fetch('/api/account/'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await response.json();if(!response.ok)throw new Error(data.error||'Please try again.');return data
}
async function load(){try{const data=await api('orders');customer.value=data.customer;orders.value=data.orders}catch{customer.value=null}finally{loading.value=false}}
async function login(credential?:string){busy.value=true;error.value='';try{await api(credential?'google':mode.value,credential?{credential}:form);form.password='';await load()}catch(e){error.value=(e as Error).message}finally{busy.value=false}}
async function logout(){try{await api('logout',{});customer.value=null;orders.value=[];window.location.reload()}catch(e){error.value=(e as Error).message}}
async function requestReturn(reference:string){busy.value=true;error.value='';try{await api('returns',{reference,reason:reasons[reference]});await load()}catch(e){error.value=(e as Error).message}finally{busy.value=false}}
const status=(value:string)=>value?.replaceAll('_',' ')||'Not available yet'
const updated=(value:number)=>new Date(value*1000).toLocaleString()
const slip=(reference:string)=>'https://wa.me/94721272082?text='+encodeURIComponent(`Hello PRINTPRO3D, my order ID is ${reference}. Please find my bank payment slip attached.`)
onMounted(async()=>{
 await load()
 try{
  const config=await api('config');if(!config.google_client_id)return
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true
  script.onload=()=>{const google=(window as any).google;google.accounts.id.initialize({client_id:config.google_client_id,callback:(result:any)=>login(result.credential)});if(googleButton.value)google.accounts.id.renderButton(googleButton.value,{theme:'outline',size:'large'});googleReady.value=true}
  script.onerror=()=>{googleReady.value=false};document.head.appendChild(script)
 }catch{}
})
</script>
<template>
 <div class="acct wrap">
  <header class="acct-head"><h1 class="t-h1">{{ customer ? 'My orders' : 'Your account' }}</h1><p v-if="customer" class="t-muted mt-2">Signed in as <strong class="text-[var(--ink)]">{{ customer.name }}</strong></p></header>
  <div v-if="loading" class="acct-loading" role="status" aria-label="Loading your account"><div class="skeleton h-6 w-48"></div><div class="skeleton mt-4 h-40 w-full max-w-xl"></div></div>
  <p v-if="error" role="alert" class="acct-error">{{ error }}</p>

  <div v-show="!customer && !loading" class="acct-grid">
   <section class="acct-card" aria-labelledby="acct-form-title">
    <div class="tabs" role="tablist" aria-label="Account">
     <button role="tab" :aria-selected="mode==='login'" :class="{ 'is-on': mode==='login' }" @click="mode='login';error=''">Sign in</button>
     <button role="tab" :aria-selected="mode==='register'" :class="{ 'is-on': mode==='register' }" @click="mode='register';error=''">Create account</button>
    </div>
    <h2 id="acct-form-title" class="sr-only">{{ mode==='register'?'Create an account':'Sign in' }}</h2>
    <form class="mt-6 grid gap-4" @submit.prevent="login()">
     <label v-if="mode==='register'" class="field">Your name<input v-model="form.name" required maxlength="150" autocomplete="name" class="input" /></label>
     <label class="field">Username<input v-model="form.username" required pattern="[A-Za-z0-9_.-]{3,40}" autocomplete="username" class="input" /><span class="t-small t-muted">3 to 40 letters, numbers, dots, dashes or underscores.</span></label>
     <label class="field">Password<input v-model="form.password" type="password" required minlength="10" maxlength="128" :autocomplete="mode==='register'?'new-password':'current-password'" class="input" /><span class="t-small t-muted">At least 10 characters. Password reset is not available yet, so keep it safe.</span></label>
     <button :disabled="busy" class="btn btn-ink btn-lg w-full">{{ busy?'Please wait…':mode==='register'?'Create account':'Sign in' }}</button>
    </form>
    <div class="mt-5" ref="googleButton"></div><p v-if="!googleReady" class="t-small t-muted mt-3">Google sign-in will be available once store setup is complete.</p>
   </section>
   <aside class="acct-why">
    <h2 class="t-h3">Why sign in</h2>
    <ul><li>See every order placed while signed in, with its status.</li><li>Follow courier tracking once your parcel is booked.</li><li>Request a return or get help with an order.</li></ul>
    <p class="t-small t-muted mt-4">Email is not required. Guest checkout still works without an account.</p>
   </aside>
  </div>

  <section v-if="customer" class="mt-6">
   <div class="flex flex-wrap items-center gap-x-6 gap-y-2"><button @click="load" class="link">Refresh order status</button><button @click="logout" class="link">Sign out</button></div>
   <p class="t-small t-muted mt-3 max-w-xl">Only orders placed while signed in appear here. Guest or previous phone orders are not linked automatically.</p>
   <div v-if="!orders.length" class="acct-empty"><h2 class="t-h3">No orders yet</h2><p class="t-muted mt-2">Orders you place while signed in will show up here.</p><router-link to="/products" class="btn btn-ink mt-5">Shop products</router-link></div>
   <article v-for="order in orders" :key="order.reference" class="order">
    <header class="order-head"><div><h2 class="text-lg font-semibold tabular">{{ order.reference }}</h2><p v-if="order.order_reference" class="t-small t-muted">{{ order.order_reference }}</p></div><span class="status">{{ status(order.status) }}</span></header>
    <p class="mt-3">{{ order.product }}</p><p class="t-muted tabular mt-1">Total Rs. {{ (order.total_cents/100).toLocaleString() }}</p>
    <div v-if="order.payment==='bank'" class="order-note"><p class="font-medium">Bank deposit · {{ order.payment_verified?'Payment verified':'Awaiting payment verification' }}</p><p v-if="!order.payment_verified" class="t-small mt-1">Send {{ order.reference }} and your payment slip to 072 127 2082.</p><a v-if="!order.payment_verified" :href="slip(order.reference)" target="_blank" rel="noopener noreferrer" class="link mt-1 inline-flex">Open WhatsApp</a></div>
    <div class="order-sec"><h3 class="font-semibold">Parcel tracking</h3><p class="mt-1 tabular">{{ order.tracking || 'Tracking number will appear after courier booking.' }}</p><p v-if="order.courier_status" class="mt-1 capitalize">FDE: {{ status(order.courier_status) }}</p><p v-if="order.observed_at" class="t-small t-muted mt-1">Last courier sync: {{ updated(order.observed_at) }}. This is a saved update, not live tracking.</p><p v-else-if="order.tracking" class="t-small t-muted mt-1">No courier update synced yet.</p><a v-if="order.tracking" href="https://www.fdedomestic.com/#track" target="_blank" rel="noopener noreferrer" class="link mt-2 inline-flex">Latest tracking on FDE (enter the number above)</a></div>
    <div class="order-sec"><h3 class="font-semibold">Returns and order help</h3><p v-if="order.return_status" class="mt-1 capitalize">Request status: {{ status(order.return_status) }}</p><form v-else class="mt-3 grid gap-3" @submit.prevent="requestReturn(order.reference)"><label class="field">Tell us the reason for your return or order issue<textarea v-model="reasons[order.reference]" required minlength="10" maxlength="2000" rows="3" class="input" /></label><div><button :disabled="busy" class="btn btn-line">Request return or help</button></div><p class="t-small t-muted">Our team will review your request. This does not automatically approve a return or refund.</p></form></div>
   </article>
  </section>
 </div>
</template>
<style scoped>
.acct { padding-block: 32px 96px; }
.acct-head { padding-bottom: 24px; border-bottom: 1px solid var(--line); }
.acct-loading { padding-top: 32px; }
.acct-error { margin: 20px 0 0; padding: 12px 14px; border-radius: 8px; background: color-mix(in srgb, var(--danger) 10%, transparent); color: var(--danger); font-weight: 500; }
.acct-grid { display: grid; gap: 32px; padding-top: 32px; }
@media (min-width: 900px) { .acct-grid { grid-template-columns: minmax(0, 480px) minmax(0, 1fr); gap: 64px; } }
.acct-card { padding: 24px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-l); }
.tabs { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; background: var(--surface-2); border-radius: 10px; }
.tabs button { min-height: 44px; border-radius: 7px; font-weight: 550; color: var(--muted); }
.tabs button.is-on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-1); }
.acct-why ul { margin: 16px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
.acct-why li { padding: 12px 0; border-bottom: 1px solid var(--line); }
.acct-empty { margin-top: 24px; padding: 40px 24px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); }
.order { margin-top: 20px; padding: 24px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-l); }
.order-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; }
.status { align-self: start; padding: 4px 10px; border-radius: 6px; background: var(--surface-2); font-size: .85rem; font-weight: 550; text-transform: capitalize; }
.order-note { margin-top: 16px; padding: 12px 14px; border-left: 2px solid var(--accent); background: var(--bg); }
.order-sec { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--line); }
.link { color: var(--ink); font-weight: 500; text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--line-strong); min-height: 40px; display: inline-flex; align-items: center; }
.link:hover { text-decoration-color: var(--accent); }
button:disabled { opacity: .5; }
</style>
