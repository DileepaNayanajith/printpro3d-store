<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { ArrowUpTrayIcon, CheckCircleIcon, MinusIcon, PlusIcon } from '@heroicons/vue/24/outline'
import { useToast } from 'vue-toastification'
import { trackWhatsapp } from '../lib/ga4'
import { whatsappLink } from '../lib/store-config'

// The quote request is the existing WhatsApp flow: the model stays in the browser and
// PRINTPRO3D confirms price, print time and delivery in the chat. No price is shown here.
const StlViewer = defineAsyncComponent(() => import('./StlViewer.vue'))
const props = withDefaults(defineProps<{ tone?: 'dark' | 'light'; showInfill?: boolean; idPrefix?: string }>(), { tone: 'dark', showInfill: true, idPrefix: 'quote' })
const toast = useToast()
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const dimensions = ref<{ x: number; y: number; z: number } | null>(null)
const metrics = ref<{ volume: number; surfaceArea: number; triangles: number } | null>(null)
const dragging = ref(false)
const material = ref('PLA')
const infill = ref('20%')
const quantity = ref(1)
const notes = ref('')
const colors = [
  { name: 'Black', hex: '#1a1a1a' }, { name: 'White', hex: '#f2f2ef' }, { name: 'Gray', hex: '#8c8c8a' }, { name: 'Orange', hex: '#ff5700' },
  { name: 'Red', hex: '#d62828' }, { name: 'Yellow', hex: '#f2c230' }, { name: 'Green', hex: '#2f9e55' }, { name: 'Blue', hex: '#2563eb' },
]
const color = ref(colors[3]!)
const materials = [
  { id: 'PLA', note: 'Everyday parts and models' }, { id: 'PETG', note: 'Tougher, handles heat better' },
  { id: 'ABS', note: 'Heat resistant, for functional parts' }, { id: 'TPU', note: 'Flexible and rubbery' },
]
const fileSize = computed(() => { if (!file.value) return ''; const kb = file.value.size / 1024; return kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1)} MB` })
const size = computed(() => dimensions.value ? `${dimensions.value.x.toFixed(1)} × ${dimensions.value.y.toFixed(1)} × ${dimensions.value.z.toFixed(1)} mm` : '')

const selectFile = (selected?: File) => {
  const next = selected || fileInput.value?.files?.[0]
  if (fileInput.value) fileInput.value.value = ''
  if (!next) return
  if (!next.name.toLowerCase().endsWith('.stl')) return toast.error('Choose a file that ends in .stl')
  if (next.size > 50 * 1024 * 1024) return toast.error('That file is over 50 MB. Send it to us on WhatsApp instead.')
  file.value = next
}
const drop = (event: DragEvent) => { dragging.value = false; const selected = event.dataTransfer?.files?.[0]; if (selected) selectFile(selected) }
const clamp = (value: number) => Math.min(100, Math.max(1, Math.round(value) || 1))

const requestQuote = () => {
  if (!file.value) { toast.warning('Add your STL file first'); return fileInput.value?.click() }
  const lines = [
    'Hello PRINTPRO3D! I would like a quote for a custom 3D print.',
    '',
    `STL file: ${file.value.name}`,
    `File size: ${fileSize.value}`,
    `Model size: ${size.value || 'Not available'}`,
    ...(metrics.value ? [`Volume: ${(metrics.value.volume / 1000).toFixed(2)} cm³`] : []),
    `Material: ${material.value}`,
    ...(props.showInfill ? [`Infill: ${infill.value}`] : []),
    `Colour: ${color.value.name}`,
    `Quantity: ${quantity.value}`,
    ...(notes.value.trim() ? ['', `Notes: ${notes.value.trim()}`] : []),
    '',
    'Please confirm the final price, print time and delivery options. I will send the STL file in this chat.',
  ]
  trackWhatsapp('whatsapp_checkout', 'custom_print')
  window.open(whatsappLink(lines.join('\n')), '_blank', 'noopener,noreferrer')
  toast.success('Opening your quote request in WhatsApp')
}
</script>

<template>
  <div :class="['quote', `tone-${tone}`, { 'on-dark': tone === 'dark' }]">
    <div class="quote-stage" :class="{ 'is-dragging': dragging }" @dragover.prevent="dragging = true" @dragleave.self="dragging = false" @drop.prevent="drop">
      <StlViewer v-if="file" :file="file" :color="color.hex" :tone="tone" @dimensions="dimensions = $event" @metrics="metrics = $event" @error="file = null" />
      <div v-else :class="['drop', `drop-${tone}`]">
        <svg class="drop-art" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14 98 36v48L60 106 22 84V36Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 5"/><path d="M60 14v46m0 0 38-24M60 60 22 36m38 24v46" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/></svg>
        <p class="drop-title">Drop your STL file here</p>
        <p class="drop-sub">Up to 50 MB. Your file stays on your device for the preview.</p>
        <button type="button" class="btn btn-accent mt-5" @click="fileInput?.click()"><ArrowUpTrayIcon class="h-5 w-5" /> Choose STL file</button>
      </div>
    </div>

    <form class="quote-form" @submit.prevent="requestQuote">
      <input :id="`${idPrefix}-file`" ref="fileInput" type="file" aria-label="Choose an STL file" accept=".stl,model/stl,application/sla" class="sr-only" tabindex="-1" @change="selectFile()" />
      <div class="step">
        <p class="step-head"><span class="step-no">1</span>Model</p>
        <div v-if="file" class="file">
          <CheckCircleIcon class="h-5 w-5 shrink-0 text-[var(--accent)]" />
          <div class="min-w-0 flex-1"><p class="truncate font-medium">{{ file.name }}</p><p class="file-meta tabular">{{ fileSize }}<template v-if="size"> · {{ size }}</template><template v-if="metrics"> · {{ (metrics.volume / 1000).toFixed(1) }} cm³</template></p></div>
          <button type="button" class="file-change" @click="fileInput?.click()">Change</button>
        </div>
        <button v-else type="button" class="btn btn-line w-full" @click="fileInput?.click()"><ArrowUpTrayIcon class="h-5 w-5" /> Choose STL file</button>
      </div>

      <div class="step">
        <p class="step-head"><span class="step-no">2</span>Print options</p>
        <fieldset class="mt-3">
          <legend class="sr-only">Material</legend>
          <div class="materials">
            <label v-for="m in materials" :key="m.id" :class="['material', { 'is-on': material === m.id }]">
              <input v-model="material" type="radio" :name="`${idPrefix}-material`" :value="m.id" class="sr-only" />
              <span class="material-name">{{ m.id }}</span><span class="material-note">{{ m.note }}</span>
            </label>
          </div>
        </fieldset>
        <fieldset class="mt-4">
          <legend class="opt-label">Colour <span class="opt-value">{{ color.name }}</span></legend>
          <div class="swatches">
            <button v-for="c in colors" :key="c.name" type="button" :class="['swatch', { 'is-on': color.name === c.name }]" :style="{ '--swatch': c.hex }" :aria-pressed="color.name === c.name" :aria-label="c.name" @click="color = c"></button>
          </div>
        </fieldset>
        <div class="opt-row">
          <label v-if="showInfill" class="field"><span class="opt-label">Infill</span>
            <select v-model="infill" class="input"><option>10%</option><option>20%</option><option>40%</option><option>60%</option><option>100%</option></select>
          </label>
          <div class="field"><span :id="`${idPrefix}-qty`" class="opt-label">Quantity</span>
            <div class="stepper" role="group" :aria-labelledby="`${idPrefix}-qty`">
              <button type="button" aria-label="Fewer copies" :disabled="quantity <= 1" @click="quantity = clamp(quantity - 1)"><MinusIcon class="h-4 w-4" /></button>
              <input v-model.number="quantity" type="number" min="1" max="100" inputmode="numeric" aria-label="Quantity" class="tabular" @change="quantity = clamp(quantity)" />
              <button type="button" aria-label="More copies" :disabled="quantity >= 100" @click="quantity = clamp(quantity + 1)"><PlusIcon class="h-4 w-4" /></button>
            </div>
          </div>
        </div>
        <label class="field mt-4"><span class="opt-label">Notes (optional)</span><textarea v-model="notes" rows="2" maxlength="500" class="input resize-none" placeholder="Finish, tolerances, deadline…"></textarea></label>
      </div>

      <div class="step">
        <p class="step-head"><span class="step-no">3</span>Request your quote</p>
        <button type="submit" class="btn btn-accent btn-lg mt-3 w-full">Request quote on WhatsApp</button>
        <p class="quote-fine">We reply with the price, print time and delivery options. Attach the STL file in the WhatsApp chat before you send.</p>
      </div>
    </form>
  </div>
</template>

<style scoped>
.quote { display: grid; gap: 20px; }
@media (min-width: 1024px) { .quote { grid-template-columns: minmax(0, 1.35fr) minmax(340px, 1fr); gap: 28px; align-items: stretch; } }
.quote-stage { position: relative; min-height: 380px; height: 100%; border-radius: var(--radius-l); transition: box-shadow .2s; }
@media (min-width: 1024px) { .quote-stage { min-height: 600px; } }
.quote-stage.is-dragging { box-shadow: 0 0 0 2px var(--accent); }
.quote-stage :deep(.viewer) { position: absolute; inset: 0; }
.drop { position: absolute; inset: 0; border-radius: var(--radius-l); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; text-align: center; }
.drop-dark { background: radial-gradient(120% 90% at 50% 100%, #1d1d1d 0%, #121212 60%); border: 1px dashed #3a3a3a; color: var(--dark-ink); }
.drop-light { background: radial-gradient(120% 90% at 50% 100%, #ffffff 0%, #f1f1ee 70%); border: 1px dashed var(--line-strong); }
.is-dragging .drop { border-color: var(--accent); border-style: solid; }
.drop-art { width: 92px; height: 92px; color: var(--accent); }
.drop-title { margin: 18px 0 0; font-size: 1.15rem; font-weight: 550; }
.drop-sub { margin: 6px 0 0; max-width: 30ch; font-size: .875rem; opacity: .7; }

.quote-form { display: flex; flex-direction: column; }
.step { padding: 18px 0; border-top: 1px solid var(--line); }
.tone-dark .step { border-color: var(--dark-line); }
.step:first-child { border-top: 0; padding-top: 0; }
.step-head { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; font-weight: 550; }
.step-no { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; border: 1px solid currentColor; font-size: .75rem; font-variant-numeric: tabular-nums; opacity: .7; }
.file { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--line); }
.tone-dark .file { border-color: var(--dark-line); background: #161616; }
.file-meta { margin: 2px 0 0; font-size: .8rem; opacity: .7; }
.file-change { font-size: .85rem; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; min-height: 40px; color: inherit; }
.materials { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.material { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 10px; border: 1px solid var(--line-strong); cursor: pointer; transition: border-color .15s; }
.tone-dark .material { border-color: #333; }
.material:hover { border-color: var(--muted); }
.material.is-on { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.material:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
.material-name { font-weight: 600; }
.material-note { font-size: .78rem; opacity: .7; line-height: 1.35; }
.opt-label { display: flex; align-items: baseline; gap: 8px; font-size: .8125rem; font-weight: 500; opacity: .75; margin-bottom: 8px; }
.opt-value { opacity: 1; font-weight: 550; }
.swatches { display: flex; flex-wrap: wrap; gap: 8px; }
.swatch { width: 36px; height: 36px; border-radius: 50%; background: var(--swatch); box-shadow: inset 0 0 0 1px rgb(127 127 127 / .45); position: relative; }
.swatch::after { content: ""; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid transparent; }
.swatch.is-on::after { border-color: var(--accent); }
.opt-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-top: 16px; }
.opt-row .field { color: inherit; }
.field { color: inherit; }
.stepper { display: flex; align-items: center; height: 48px; border: 1px solid var(--line-strong); border-radius: 8px; }
.tone-dark .stepper { border-color: #343434; background: #181818; }
.stepper button { display: grid; place-items: center; width: 44px; height: 100%; color: inherit; }
.stepper button:disabled { opacity: .3; }
.stepper input { width: 100%; min-width: 0; height: 100%; border: 0; background: transparent; color: inherit; text-align: center; font: inherit; font-weight: 550; -moz-appearance: textfield; }
.stepper input::-webkit-inner-spin-button { appearance: none; }
.quote-fine { margin: 10px 0 0; font-size: .8125rem; line-height: 1.5; opacity: .7; }
.tone-dark { color: var(--dark-ink); }
</style>
