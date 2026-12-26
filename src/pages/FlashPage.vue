<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { MochiError, MochiLink, choosePort, installFirmware, parseSetup, usbSupported, type SetupState } from '../lib/mochi-usb'
import { whatsappLink } from '../lib/store-config'

const wiring = [
  ['Screen (SH1106 OLED)', 'SDA to 5, SCL to 6', '3V3, GND'],
  ['Servo driver (PCA9685)', 'SDA to 5, SCL to 6', 'VCC to 3V3. V+ to external 5 V. GND and OE to GND'],
  ['Head motors (MG90S)', 'None. Tilt goes to CH0 and pan to CH1 on the PCA9685', 'From the PCA9685'],
  ['Microphone (INMP441)', 'SCK to 8, WS to 9, SD to 11', '3V3. GND and L/R to GND'],
  ['Amplifier (MAX98357A)', 'DIN to 4, BCLK to 12, LRC to 13', 'VIN to external 5 V, GND'],
  ['Speaker (4 Ω)', 'None. Connects only to the amplifier + and −', 'None'],
  ['Push button', 'One leg to 10', 'Other leg to GND'],
]
const supported = ref<boolean | null>(null)
const phase = ref<'start' | 'installing' | 'waiting' | 'setup' | 'saving' | 'connecting' | 'done'>('start')
const error = ref(''), step = ref(''), percent = ref(0), installed = ref('')
const eraseAll = ref(false), showPassword = ref(false), servo = ref('')
const board = ref<SetupState | null>(null), code = ref(''), wifiUp = ref(false)
const log = ref<string[]>([])
const wifi = reactive({ ssid: '', pass: '', gemini: '' })
let link: MochiLink | null = null, asking = 0, deadline = 0
let joining = false // settings were sent, so a late "WiFi up" still counts after a failure message

const busy = computed(() => ['installing', 'waiting', 'saving', 'connecting'].includes(phase.value))
const help = whatsappLink('Hi, I need help with installing the MOCHI firmware.')
const tooLong = computed(() => new TextEncoder().encode(wifi.ssid).length > 32)

const stopTimers = () => { clearInterval(asking); clearTimeout(deadline) }
const fail = (problem: unknown) => {
  stopTimers()
  error.value = problem instanceof MochiError ? problem.message : 'Something interrupted the connection. Unplug MOCHI, plug it in again and retry.'
  if (!(problem instanceof MochiError)) console.error(problem)
}

function onLine(line: string) {
  if (!line) return
  log.value = [...log.value.slice(-79), line]
  const state = parseSetup(line)
  if (state) {
    board.value = state
    if (state.error) {
      stopTimers(); phase.value = 'setup'
      error.value = { ssid: 'Check the Wi-Fi name.', pass: 'A Wi-Fi password has 8 to 64 characters.', gemini: 'Check the Gemini key.' }[state.error] || 'MOCHI could not save the settings. Try again.'
    } else if (state.saved) waitForWifi()
    else if (phase.value === 'waiting') { stopTimers(); phase.value = 'setup'; if (!wifi.ssid) wifi.ssid = state.ssid }
    return
  }
  if (phase.value === 'waiting' && line.startsWith("Unknown command 'setup'")) {
    phase.value = 'start'; fail(new MochiError('This MOCHI has older firmware. Install the new firmware first.')); return
  }
  if (!joining || phase.value === 'saving') return
  if (line.startsWith('WiFi up')) { stopTimers(); wifiUp.value = true; error.value = ''; phase.value = 'done' }
  const activation = /^ACTIVATION CODE: (\w+)/.exec(line)
  if (activation) code.value = activation[1]!
  if (/^STATUS (GEMINI|XIAOZHI) READY/.test(line)) code.value = ''
  if (phase.value === 'connecting' && line.includes('configured SSID NOT visible')) wifiFailed('MOCHI cannot see that Wi-Fi network. It must be 2.4 GHz and close by. Check the name, including capital letters.')
  // Reasons 15, 202 and 204: the router refused the password.
  if (phase.value === 'connecting' && /^WiFi disconnected, reason (15|202|204)$/.test(line)) wifiFailed('The Wi-Fi password was not accepted. Check it and try again.')
}
function wifiFailed(message: string) { phase.value = 'setup'; fail(new MochiError(message)) }

async function openLink(port: SerialPort) {
  await link?.stop()
  phase.value = 'waiting'; step.value = 'Waiting for MOCHI to start'
  link = new MochiLink(port, onLine); link.start()
  asking = window.setInterval(() => link?.send('setup'), 1500)
  deadline = window.setTimeout(() => { phase.value = 'start'; fail(new MochiError('MOCHI did not start. Tap its RESET button, then choose “Only set up Wi-Fi”.')) }, 40000)
}
async function pickPort() {
  error.value = ''; servo.value = ''; code.value = ''; wifiUp.value = false
  stopTimers(); joining = false
  if (link) { await link.stop(); link = null }
  return choosePort()
}
async function install() {
  try {
    const port = await pickPort()
    phase.value = 'installing'; percent.value = 0; log.value = []
    installed.value = await installFirmware(port, eraseAll.value, (text, value) => { step.value = text; percent.value = value })
    await openLink(port)
  } catch (problem) { phase.value = 'start'; fail(problem) }
}
async function setupOnly() {
  try { await openLink(await pickPort()) } catch (problem) { phase.value = 'start'; fail(problem) }
}
async function save() {
  if (tooLong.value) { error.value = 'That Wi-Fi name is too long.'; return }
  error.value = ''; phase.value = 'saving'; step.value = 'Sending the settings to MOCHI'
  const settings: Record<string, string> = { ssid: wifi.ssid, pass: wifi.pass }
  if (wifi.gemini.trim()) settings.gemini = wifi.gemini.trim()
  deadline = window.setTimeout(() => wifiFailed('MOCHI did not answer. Check the cable and try again.'), 8000)
  if (!await link?.send('setup ' + JSON.stringify(settings))) wifiFailed('MOCHI is not connected. Check the cable and try again.')
}
function waitForWifi() {
  stopTimers(); joining = true; code.value = ''; phase.value = 'connecting'; step.value = 'MOCHI is restarting and joining your Wi-Fi'
  wifi.pass = ''; wifi.gemini = ''
  deadline = window.setTimeout(() => wifiFailed('MOCHI did not join the Wi-Fi. Check the name and password, then try again.'), 60000)
}
async function head(on: boolean) {
  servo.value = await link?.send(on ? 'arm' : 'disarm') ? (on ? 'Head movement is on.' : 'Head movement is off.') : 'MOCHI is not connected. Check the cable.'
}
const leaving = (event: BeforeUnloadEvent) => { if (phase.value === 'installing') event.preventDefault() }
onMounted(() => { supported.value = usbSupported(); window.addEventListener('beforeunload', leaving) })
onBeforeUnmount(() => { stopTimers(); window.removeEventListener('beforeunload', leaving); void link?.stop() })
</script>

<template>
  <div class="wrap flash">
    <header class="flash-head">
      <p class="section-kicker">MOCHI S3</p>
      <h1 class="t-h1">Install MOCHI’s firmware</h1>
      <p class="t-lead mt-4">Plug MOCHI into your computer, install the latest firmware and connect it to your Wi-Fi. No extra software needed.</p>
    </header>

    <p v-if="supported === false" class="notice" role="alert"><strong>This browser cannot reach USB devices.</strong> Open printpro3d.lk/flash in Chrome or Edge on a Windows, Mac or Linux computer. Phones and Safari do not work.</p>

    <section class="need">
      <h2 class="t-h3">Before you start</h2>
      <ul>
        <li>A MOCHI with an <strong>ESP32-S3</strong> board. The MOCHI Companion Robot with an ESP32-C3 board uses different firmware, and this page will not change it.</li>
        <li>A USB cable that carries data. Some charging cables do not.</li>
        <li>Your 2.4 GHz Wi-Fi name and password. MOCHI cannot use 5 GHz.</li>
      </ul>
    </section>

    <section class="panel" :aria-busy="busy">
      <p v-if="error" class="problem" role="alert">{{ error }}</p>

      <template v-if="phase === 'start'">
        <h2 class="t-h3">1. Install</h2>
        <p class="t-muted mt-2">Click the button and choose the board in the list. It is usually called “USB JTAG/serial debug unit”. Installing takes a minute or two.</p>
        <label class="check"><input v-model="eraseAll" type="checkbox"> <span>Erase everything first. This also removes saved Wi-Fi, reminders and settings.</span></label>
        <div class="actions">
          <button type="button" class="btn btn-accent btn-lg" :disabled="!supported" @click="install">Install firmware</button>
          <button type="button" class="btn btn-line btn-lg" :disabled="!supported" @click="setupOnly">Only set up Wi-Fi</button>
        </div>
      </template>

      <template v-else-if="busy">
        <h2 class="t-h3" role="status">{{ step }}</h2>
        <progress v-if="phase === 'installing'" class="bar" max="100" :value="percent" :aria-label="step">{{ percent }}%</progress>
        <progress v-else class="bar" :aria-label="step"></progress>
        <p v-if="phase === 'installing'" class="t-muted tabular">{{ percent }}%</p>
      </template>

      <form v-else-if="phase === 'setup'" @submit.prevent="save">
        <h2 class="t-h3">2. Connect MOCHI to Wi-Fi</h2>
        <p class="t-muted mt-2">{{ installed ? `Firmware ${installed} is installed.` : `MOCHI has firmware ${board?.fw}.` }} These details go straight to MOCHI over the cable. We never receive them.</p>
        <div class="fields">
          <label class="field">Wi-Fi name (2.4 GHz)<input v-model="wifi.ssid" class="input" required autocomplete="off" autocapitalize="none" spellcheck="false"></label>
          <label class="field">Wi-Fi password<input v-model="wifi.pass" class="input" :type="showPassword ? 'text' : 'password'" minlength="8" maxlength="64" autocomplete="off"></label>
          <label class="check"><input v-model="showPassword" type="checkbox"> <span>Show password</span></label>
          <label class="field">Google Gemini key (optional, for Sinhala)<input v-model="wifi.gemini" class="input" type="password" maxlength="120" autocomplete="off" :placeholder="board?.gemini ? 'A key is already saved' : ''"></label>
          <p class="t-small t-muted">Without a key, MOCHI speaks English through XiaoZhi. You can create a key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. Use your own key and do not share it.</p>
        </div>
        <div class="actions"><button class="btn btn-accent btn-lg">Save and connect</button></div>
      </form>

      <template v-else>
        <h2 class="t-h3" role="status">MOCHI is on your Wi-Fi</h2>
        <div v-if="code" class="code"><p>Add MOCHI to your XiaoZhi account at <a href="https://xiaozhi.me" target="_blank" rel="noopener">xiaozhi.me</a> with this code:</p><strong class="tabular">{{ code }}</strong></div>
        <p class="t-muted mt-2">When the screen says READY, say “Jarvis” or hold the button and talk. If a 6-digit code shows on the screen, enter it at xiaozhi.me first.</p>
        <h3 class="sub">Head movement</h3>
        <p class="t-muted">The motors are off on a new MOCHI. Turn them on only when the head can turn freely and the motors have their own 5 V supply. If the head jams or buzzes, unplug the power.</p>
        <div class="actions">
          <button type="button" class="btn btn-line" @click="head(true)">Turn on head movement</button>
          <button type="button" class="btn btn-ghost" @click="head(false)">Turn off</button>
        </div>
        <p v-if="servo" role="status" class="t-muted mt-2">{{ servo }}</p>
      </template>

      <details v-if="log.length" class="log"><summary>Messages from MOCHI</summary><pre>{{ log.join('\n') }}</pre></details>
    </section>

    <section id="wiring" class="need">
      <h2 class="t-h3">Wiring diagram</h2>
      <p class="t-muted mt-2">For building or repairing a MOCHI S3. Unplug USB and the 5 V supply before you change a wire.</p>
      <a class="diagram" href="/flash/mochi-s3-wiring.svg" target="_blank" rel="noopener"><img src="/flash/mochi-s3-wiring.svg" width="1700" height="1370" loading="lazy" alt="Wiring diagram for MOCHI S3. The table below lists every connection."><span>Open the full-size diagram</span></a>
      <div class="table"><table>
        <thead><tr><th scope="col">Part</th><th scope="col">To the ESP32-S3 pins</th><th scope="col">Power</th></tr></thead>
        <tbody><tr v-for="row in wiring" :key="row[0]"><th scope="row">{{ row[0] }}</th><td>{{ row[1] }}</td><td>{{ row[2] }}</td></tr></tbody>
      </table></div>
      <p class="t-muted mt-4">Use a regulated 5 V supply of 3 to 4 A for the motors and the amplifier, and join its minus to the ESP32 GND. Never power the motors from the ESP32.</p>
    </section>

    <section class="need">
      <h2 class="t-h3">If the board is not in the list</h2>
      <ul>
        <li>Try another USB cable or another port on the computer.</li>
        <li>Hold BOOT, tap RESET, then release BOOT. Try again.</li>
        <li>Close Arduino, VS Code or any other program that is using the board.</li>
      </ul>
      <p class="mt-4"><a class="btn btn-line" :href="help" target="_blank" rel="noopener">Ask us on WhatsApp</a></p>
      <p class="t-small t-muted mt-4"><a href="/firmware/mochi-s3/LICENSES.txt" target="_blank" rel="noopener">Open-source licences</a></p>
    </section>
  </div>
</template>

<style scoped>
.flash { max-width: 820px; padding-block: 56px 88px; }
.flash-head { max-width: 640px; }
.notice, .problem { padding: 14px 16px; border-radius: var(--radius-m); background: var(--accent-soft); color: var(--ink); line-height: 1.5; }
.notice { margin-top: 28px; }
.problem { margin-bottom: 20px; border: 1px solid var(--danger); }
.need { margin-top: 36px; }
.need ul { margin-top: 12px; padding-left: 20px; list-style: disc; color: var(--muted); line-height: 1.55; }
.need li + li { margin-top: 8px; }
.need strong { color: var(--ink); font-weight: 600; }
.panel { margin-top: 36px; padding: clamp(20px, 4vw, 32px); border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--surface); }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.fields { display: grid; gap: 16px; max-width: 440px; margin-top: 20px; }
.check { display: flex; align-items: flex-start; gap: 10px; margin-top: 16px; font-size: .9375rem; line-height: 1.45; cursor: pointer; }
.fields .check { margin-top: 0; }
.check input { width: 18px; height: 18px; margin-top: 2px; accent-color: var(--accent); flex: none; }
.bar { width: 100%; height: 10px; margin: 20px 0 8px; accent-color: var(--accent); }
.code { margin-top: 16px; padding: 16px; border-radius: var(--radius-m); background: var(--accent-soft); }
.code strong { display: block; margin-top: 6px; font-size: 2rem; letter-spacing: .12em; }
.sub { margin: 28px 0 6px; font-weight: 600; }
.flash a:not(.btn) { text-decoration: underline; text-underline-offset: 3px; color: var(--ink); }
.diagram { display: block; margin-top: 20px; }
.diagram img { width: 100%; height: auto; border: 1px solid var(--line); border-radius: var(--radius-m); background: #fff; }
.diagram span { display: inline-block; margin-top: 10px; }
.table { margin-top: 20px; overflow-x: auto; }
.table table { width: 100%; min-width: 520px; border-collapse: collapse; font-size: .9375rem; line-height: 1.45; text-align: left; }
.table th, .table td { padding: 10px 12px 10px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
.table th { font-weight: 600; }
.log { margin-top: 28px; font-size: .8125rem; color: var(--muted); }
.log summary { cursor: pointer; min-height: 32px; }
.log pre { max-height: 220px; overflow: auto; padding: 12px; border-radius: var(--radius-s); background: var(--surface-2); white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
