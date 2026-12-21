<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChatBubbleLeftRightIcon, PaperAirplaneIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { COD_DELIVERY_FEE, WHATSAPP_DISPLAY, whatsappLink } from '../lib/store-config'
import { trackWhatsapp } from '../lib/ga4'

// Quick answers in the page, plus a direct line to the team on WhatsApp.
type Message = { id: number; from: 'support' | 'customer'; text: string }
const isOpen = ref(false)
const open = () => { isOpen.value = true; nextTick(() => input.value?.focus()) }
defineExpose({ open })
onMounted(() => window.addEventListener('pp3d:open-support', open))
onBeforeUnmount(() => window.removeEventListener('pp3d:open-support', open))
const draft = ref('')
const input = ref<HTMLInputElement | null>(null)
const lastQuestion = ref('')
const messages = ref<Message[]>([
  { id: 1, from: 'support', text: 'Hi! Ask a quick question here, or message our team on WhatsApp.' },
])
const messageList = ref<HTMLElement | null>(null)
const quickQuestions = ['Product availability', 'Delivery details', 'Custom 3D print', 'Help choosing a product']

const replies = [
  { words: ['stock', 'available', 'availability'], reply: 'Each product page shows live stock. Our team confirms final availability after you order. For a specific item, ask us on WhatsApp.' },
  { words: ['delivery', 'shipping'], reply: `We deliver islandwide. Cash-on-delivery orders have a Rs. ${COD_DELIVERY_FEE} delivery fee, and bank-deposit orders get free delivery.` },
  { words: ['print', 'stl', 'custom'], reply: 'Upload your STL on the Custom 3D print page, choose material and colour, and we reply on WhatsApp with the price and print time.' },
  { words: ['choose', 'recommend', 'help'], reply: 'Happy to help. Tell us your budget and what you are building on WhatsApp, and we will suggest the right parts.' },
  { words: ['price', 'cost'], reply: 'Current prices in LKR are on every product page. Rack bundles get a lower price automatically in your cart.' },
]

const scrollToLatest = async () => { await nextTick(); messageList.value?.scrollTo({ top: messageList.value.scrollHeight, behavior: 'smooth' }) }
const sendMessage = (text = draft.value) => {
  const cleanText = text.trim()
  if (!cleanText) return
  lastQuestion.value = cleanText
  messages.value.push({ id: Date.now(), from: 'customer', text: cleanText })
  draft.value = ''
  scrollToLatest()
  window.setTimeout(() => {
    const lower = cleanText.toLowerCase()
    const match = replies.find(item => item.words.some(word => lower.includes(word)))
    messages.value.push({ id: Date.now() + 1, from: 'support', text: match?.reply || 'This chat gives quick answers only. Send your question to our team on WhatsApp for a reply.' })
    scrollToLatest()
  }, 350)
}
const whatsapp = () => { trackWhatsapp('whatsapp_contact', 'live_chat'); window.open(whatsappLink(lastQuestion.value ? `Hello PRINTPRO3D, ${lastQuestion.value}` : undefined), '_blank', 'noopener,noreferrer') }
</script>

<template>
  <div class="chat" @keydown.esc="isOpen = false">
    <transition name="chat">
      <section v-if="isOpen" role="dialog" aria-label="PRINTPRO3D support" class="chat-panel">
        <header class="chat-head">
          <div><h2 class="text-base font-semibold">Support</h2><p class="text-xs opacity-70">Quick answers, or WhatsApp {{ WHATSAPP_DISPLAY }}</p></div>
          <button class="chat-x" aria-label="Close support chat" @click="isOpen = false"><XMarkIcon class="h-5 w-5" /></button>
        </header>
        <div ref="messageList" class="chat-body" aria-live="polite">
          <p v-for="message in messages" :key="message.id" :class="['bubble', message.from === 'customer' ? 'is-me' : '']">{{ message.text }}</p>
          <div class="chat-quick">
            <button v-for="question in quickQuestions" :key="question" type="button" @click="sendMessage(question)">{{ question }}</button>
          </div>
        </div>
        <div class="chat-foot">
          <button type="button" class="btn btn-accent w-full" @click="whatsapp">Message our team on WhatsApp</button>
          <form class="chat-form" @submit.prevent="sendMessage()">
            <input ref="input" v-model="draft" class="input" placeholder="Ask a quick question" aria-label="Chat message" />
            <button type="submit" class="chat-send" aria-label="Send message"><PaperAirplaneIcon class="h-5 w-5" /></button>
          </form>
        </div>
      </section>
    </transition>
    <button class="chat-launcher" :aria-label="isOpen ? 'Close support chat' : 'Open support chat'" :aria-expanded="isOpen" @click="isOpen ? (isOpen = false) : open()">
      <XMarkIcon v-if="isOpen" class="h-6 w-6" /><ChatBubbleLeftRightIcon v-else class="h-6 w-6" /><span v-if="!isOpen" class="chat-launcher-text">Help</span>
    </button>
  </div>
</template>

<style scoped>
.chat { position: fixed; right: 16px; bottom: calc(16px + var(--dock, 0px) + var(--tabbar, 0px)); z-index: 70; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; }
@media (min-width: 768px) { .chat { right: 24px; bottom: 24px; } }
.chat-launcher { display: inline-flex; align-items: center; gap: 8px; height: 52px; min-width: 52px; padding: 0 18px 0 16px; border-radius: 26px; background: #111; color: #f2f2f0; border: 1px solid rgb(255 255 255 / .16); box-shadow: 0 10px 30px -10px rgb(0 0 0 / .45); transition: transform .2s var(--ease); }
.chat-launcher:hover { transform: translateY(-1px); }
.chat-launcher-text { font-weight: 550; font-size: .925rem; }
.chat-panel { display: flex; flex-direction: column; width: min(380px, calc(100vw - 32px)); height: min(560px, calc(100dvh - 120px)); overflow: hidden; border-radius: var(--radius-l); background: var(--surface); border: 1px solid var(--line); box-shadow: 0 30px 70px -20px rgb(0 0 0 / .4); }
.chat-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 10px 14px 18px; background: #111; color: #f2f2f0; }
.chat-x { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 8px; }
.chat-x:hover { background: #222; }
.chat-body { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding: 16px; }
.bubble { max-width: 85%; margin: 0; padding: 10px 12px; border-radius: 10px 10px 10px 2px; background: var(--surface-2); font-size: .9rem; line-height: 1.5; color: var(--ink); }
.bubble.is-me { align-self: flex-end; border-radius: 10px 10px 2px 10px; background: #111; color: #f2f2f0; }
.dark-theme .bubble.is-me { background: #f2f2f0; color: #111; }
.chat-quick { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 6px; }
.chat-quick button { min-height: 36px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: 18px; font-size: .8125rem; font-weight: 500; color: var(--ink); }
.chat-quick button:hover { border-color: var(--ink); }
.chat-foot { display: grid; gap: 8px; padding: 12px; border-top: 1px solid var(--line); }
.chat-form { display: flex; gap: 6px; }
.chat-send { display: grid; place-items: center; width: 48px; flex-shrink: 0; border-radius: 8px; background: var(--ink); color: var(--bg); }
.chat-enter-active, .chat-leave-active { transition: opacity .18s var(--ease), transform .18s var(--ease); }
.chat-enter-from, .chat-leave-to { opacity: 0; transform: translateY(8px); }
/* On phones and tablets Help lives in the tab bar and menu, so the floating button never covers products or forms. */
@media (max-width: 1023px) { .chat-launcher { display: none; } .chat { right: 12px; left: 12px; bottom: calc(12px + var(--dock, 0px) + var(--tabbar, 0px)); } .chat-panel { width: 100%; height: min(560px, calc(100dvh - 140px - var(--tabbar, 0px))); } }
</style>
