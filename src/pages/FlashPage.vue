<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { MochiError, choosePort, installFirmware, usbSupported } from '../lib/mochi-usb'
import { whatsappLink } from '../lib/store-config'
import { recordFlash } from '../lib/analytics'

const robots = [
  {
    id: 'mochi-mini', name: 'Small MOCHI', board: 'ESP32-C3 SuperMini', about: 'Robot eyes that react when you touch it. No microphone or speaker.',
    image: { src: '/flash/mochi-mini-wiring.svg', width: 1200, height: 1010 },
    after: [
      ['Touch it', 'Each tap shows another face: love, happy, wacky, angry, sleepy and sad.'],
      ['Hold for a second', 'The screen shows MOCHI’s own Wi-Fi name and password. Join it from your phone.'],
      ['Open 192.168.4.1', 'In your phone’s browser you can choose a face, put a photo on the screen or turn it off. Your phone may say this Wi-Fi has no internet. Stay connected.'],
    ],
    wiring: [
      ['Screen (0.96" OLED, SSD1306)', 'SDA to 4, SCL to 5', 'VCC to 3.3, GND to G'],
      ['Touch sensor (TTP223)', 'I/O to 3', 'VCC to 3.3, GND to G'],
    ],
    note: 'Already wired to other pins? MOCHI finds the screen and the sensor by itself on most of them.',
    setupIntro: '',
    afterNote: '',
    buy: [],
  },
  {
    id: 'mochi-ai', name: 'MOCHI AI chatbot', board: 'ESP32-S3 Zero', about: 'Talks with you in English through XiaoZhi. Also a clock, timer and reminders. No motors.',
    image: { src: '/flash/mochi-ai-wiring.svg', width: 1600, height: 1330 },
    after: [
      ['Switch it on', 'Charge it over USB-C and turn it on. The screen lights up.'],
      ['Connect it to Wi-Fi', 'The screen shows its own Wi-Fi hotspot. Join it from your phone, then choose your home Wi-Fi and enter the password. It must be a 2.4 GHz network.'],
      ['Make a free Xiaozhi account', 'On your phone or computer open xiaozhi.me and sign in with your phone number or Google.'],
      ['Add the robot', 'In the console open the agent page, choose “Add device” and type the 6-digit code shown on the robot’s screen. Set the language to English.'],
      ['Talk to it', 'Hold the touch sensor while you speak and let go when you finish. It also shows a clock, timers and reminders.'],
    ],
    wiring: [
      ['Screen (1.3" OLED, SH1106)', 'SDA to 5, SCL to 6', 'VCC to 3V3, GND'],
      ['Touch sensor (TTP223)', 'I/O to 10', 'VCC to 3V3, GND'],
      ['Microphone (INMP441)', 'SCK to 8, WS to 9, SD to 7', 'VDD to 3V3. GND and L/R to GND'],
      ['Amplifier (MAX98357A)', 'DIN to 1, BCLK to 2, LRC to 4', 'VIN to 5V, GND'],
      ['Speaker', 'None. Connects only to the amplifier + and −', 'None'],
    ],
    note: 'It must be the ESP32-S3 Zero with 4 MB flash and 2 MB PSRAM.',
    setupIntro: 'Bought the ready-made AI Desk Buddy? It arrives already installed — skip the install above and start from “Connect it to Wi-Fi”.',
    afterNote: 'No code on the screen, or it stopped working? Restart the robot and reconnect to Wi-Fi to get a new code.',
    buy: [['DIY kit', 'https://printpro3d.lk/products/1036'], ['Ready-made AI Desk Buddy', 'https://printpro3d.lk/products/1037']],
  },
] as const

const codes = [
  {
    id: 'wifi-motion-sensing',
    name: 'Wi-Fi motion sensing',
    board: 'ESP32-C3 SuperMini',
    about: 'Sense movement in a room using only Wi-Fi — no camera, no sensor and no wiring. It reads how your router’s signal (CSI) changes when someone moves.',
    how: 'Open it in the Arduino IDE, type your 2.4 GHz Wi-Fi name and password at the top, set “USB CDC On Boot” to Enabled, and flash it to an ESP32-C3 SuperMini. The blue LED lights up when it senses movement. Not yet tested on a real board.',
    files: ['/codes/wifi-motion-sensing/WifiMotion.ino'],
  },
  {
    id: 'esp-now-button-led',
    name: 'ESP-NOW button → LED',
    board: 'Two ESP32 boards',
    about: 'Press a button on one ESP32 and an LED lights up on another — straight board-to-board with ESP-NOW, no router and no internet.',
    how: 'Flash the receiver first and read its MAC address from the Serial Monitor, paste that into the sender, then flash the sender. Button on GPIO4 (sender), LED on GPIO5 (receiver).',
    files: ['/codes/esp-now-button-led/EspNowSender.ino', '/codes/esp-now-button-led/EspNowReceiver.ino'],
  },
  {
    id: 'gyro-car',
    name: 'Gyro car — tilt to drive',
    board: 'D1 Mini (ESP8266) + L298N',
    about: 'Drive a 4WD car by tilting your phone. It joins the car’s own Wi-Fi — no app and no internet — and reads the phone’s motion sensor.',
    how: 'Flash it to a D1 Mini (board “LOLIN(WEMOS) D1 R2 & mini”, CPU 160 MHz). Join the “PrintPro3D-Gyro” Wi-Fi (password 12345678), open https://192.168.4.1, tap START and tilt to drive. Not yet tested on a real board.',
    files: ['/codes/gyro-car/GyroCar.ino'],
  },
  {
    id: 'heart-ecg',
    name: 'Heart rate and ECG monitor',
    board: 'ESP32-C3 SuperMini + MAX30102 + AD8232 + OLED',
    about: 'See your pulse and a live ECG wave on a small OLED screen. For learning only, not a medical device.',
    how: 'Open it in the Arduino IDE, install the Adafruit SSD1306 and GFX libraries, and flash it to an ESP32-C3 SuperMini. The wiring is listed at the top of the code. While the ECG pads are on a person, power it only from a power bank that is not charging, never from a wall charger or a computer. Do not use it with a pacemaker or other implant. Not yet tested on a real board.',
    files: ['/codes/heart-ecg/HeartMonitor.ino'],
  },
] as const

const chosen = ref<(typeof robots)[number]['id']>('mochi-mini')
const robot = computed(() => robots.find(item => item.id === chosen.value)!)
const supported = ref<boolean | null>(null)
const phase = ref<'start' | 'installing' | 'done'>('start')
const error = ref(''), step = ref(''), percent = ref(0), installed = ref(''), eraseAll = ref(true)
const help = whatsappLink('Hi, I need help with installing the MOCHI firmware.')

function pick() { phase.value = 'start'; error.value = '' }
async function install() {
  error.value = ''
  try {
    const port = await choosePort()
    step.value = 'Downloading the firmware'; percent.value = 0; phase.value = 'installing'
    installed.value = await installFirmware(chosen.value, port, eraseAll.value, (text, value) => { step.value = text; percent.value = value })
    phase.value = 'done'
    recordFlash(robot.value.name, installed.value) // Counts this install in the OMS website tab; never throws
  } catch (problem) {
    phase.value = 'start'
    error.value = problem instanceof MochiError ? problem.message : 'Something interrupted the installation. Unplug MOCHI, plug it in again and retry.'
    if (!(problem instanceof MochiError)) console.error(problem)
  }
}
const leaving = (event: BeforeUnloadEvent) => { if (phase.value === 'installing') event.preventDefault() }
onMounted(() => { supported.value = usbSupported(); window.addEventListener('beforeunload', leaving) })
onBeforeUnmount(() => window.removeEventListener('beforeunload', leaving))
</script>

<template>
  <div class="wrap flash">
    <header class="flash-head">
      <h1 class="t-h1">Install MOCHI’s firmware</h1>
      <p class="t-lead mt-4">Choose your MOCHI, plug it into your computer and install. No code and no extra software.</p>
    </header>

    <p v-if="supported === false" class="notice" role="alert"><strong>This browser cannot reach USB devices.</strong> Open printpro3d.lk/flash in Chrome or Edge on a Windows, Mac or Linux computer. Phones and Safari do not work.</p>

    <fieldset class="robots" :disabled="phase === 'installing'">
      <legend class="t-h3">Which MOCHI do you have?</legend>
      <label v-for="item in robots" :key="item.id" class="robot" :class="{ on: chosen === item.id }">
        <input v-model="chosen" type="radio" name="robot" :value="item.id" @change="pick">
        <span><b>{{ item.name }}</b><small>{{ item.board }}</small><span class="about">{{ item.about }}</span></span>
      </label>
    </fieldset>

    <section class="panel" :aria-busy="phase === 'installing'">
      <p v-if="error" class="problem" role="alert">{{ error }}</p>
      <template v-if="phase === 'start'">
        <h2 class="t-h3">Install on {{ robot.name }}</h2>
        <p class="t-muted mt-2">Use a USB cable that carries data. Click the button and choose the board in the list. It is usually called “USB JTAG/serial debug unit”. Installing replaces what is on the board now.</p>
        <label class="check"><input v-model="eraseAll" type="checkbox"> <span>Erase the board first. Turn this off when you update, to keep the saved settings.</span></label>
        <button type="button" class="btn btn-accent btn-lg mt-6" :disabled="!supported" @click="install">Install firmware</button>
      </template>
      <template v-else-if="phase === 'installing'">
        <h2 class="t-h3" role="status">{{ step }}</h2>
        <progress class="bar" max="100" :value="percent" :aria-label="step">{{ percent }}%</progress>
        <p class="t-muted tabular">{{ percent }}%</p>
      </template>
      <template v-else>
        <h2 class="t-h3" role="status">Installed on {{ robot.name }}</h2>
        <p class="t-muted mt-2">Version {{ installed }} is on the board. If the screen stays dark, unplug the cable and plug it in again. Then follow the steps below.</p>
        <button type="button" class="btn btn-line mt-6" @click="pick">Install on another board</button>
      </template>
    </section>

    <section class="need">
      <h2 class="t-h3">Set up {{ robot.name }}</h2>
      <p v-if="robot.setupIntro" class="t-muted mt-2">{{ robot.setupIntro }}</p>
      <ol><li v-for="[title, text] in robot.after" :key="title"><strong>{{ title }}.</strong> {{ text }}</li></ol>
      <p v-if="robot.afterNote" class="t-muted mt-4">{{ robot.afterNote }}</p>
      <p v-if="robot.buy.length" class="buy mt-4">Get this robot:
        <template v-for="([label, url], i) in robot.buy" :key="url"><a :href="url">{{ label }}</a><span v-if="i < robot.buy.length - 1"> · </span></template>
      </p>
    </section>

    <section class="need">
      <h2 class="t-h3">{{ robot.name }} wiring</h2>
      <a class="diagram" :href="robot.image.src" target="_blank" rel="noopener"><img :key="robot.id" :src="robot.image.src" :width="robot.image.width" :height="robot.image.height" loading="lazy" :alt="`Wiring diagram for ${robot.name}. The table below lists every connection.`"><span>Open the full-size diagram</span></a>
      <div class="table"><table>
        <thead><tr><th scope="col">Part</th><th scope="col">To the {{ robot.board }} pins</th><th scope="col">Power</th></tr></thead>
        <tbody><tr v-for="row in robot.wiring" :key="row[0]"><th scope="row">{{ row[0] }}</th><td>{{ row[1] }}</td><td>{{ row[2] }}</td></tr></tbody>
      </table></div>
      <p class="t-muted mt-4">{{ robot.note }}</p>
    </section>

    <section class="need">
      <h2 class="t-h3">If the board is not in the list</h2>
      <ul>
        <li>Try another USB cable or another port on the computer.</li>
        <li>Hold BOOT while you plug in the cable, then let go and try again.</li>
        <li>Close Arduino, VS Code or any other program that is using the board.</li>
      </ul>
      <p class="mt-4"><a class="btn btn-line" :href="help" target="_blank" rel="noopener">Ask us on WhatsApp</a></p>
      <p class="t-small t-muted mt-4"><a :href="`/firmware/${robot.id}/LICENSES.txt`" target="_blank" rel="noopener">Open-source licences</a></p>
    </section>

    <section class="need" id="codes">
      <h2 class="t-h3">Project codes</h2>
      <p class="t-muted mt-2">Free Arduino code from our videos, for you to build yourself.</p>
      <ul class="code-list">
        <li v-for="c in codes" :key="c.id">
          <div class="code-head"><b>{{ c.name }}</b> <small>{{ c.board }}</small></div>
          <p class="t-muted mt-2">{{ c.about }}</p>
          <p class="t-small t-muted mt-2">{{ c.how }}</p>
          <p class="mt-4 downloads"><a v-for="path in c.files" :key="path" class="btn btn-line" :href="path" download>Download {{ path.split('/').pop() }}</a></p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.flash { max-width: 820px; padding-block: 56px 88px; }
.flash-head { max-width: 640px; }
.notice, .problem { padding: 14px 16px; border-radius: var(--radius-m); background: var(--accent-soft); color: var(--ink); line-height: 1.5; }
.notice { margin-top: 28px; }
.problem { margin-bottom: 20px; border: 1px solid var(--danger); }
.robots { display: grid; gap: 12px; margin: 36px 0 0; padding: 0; border: 0; min-width: 0; }
.robots legend { margin-bottom: 14px; padding: 0; }
@media (min-width: 640px) { .robots { grid-template-columns: 1fr 1fr; } }
.robot { display: flex; gap: 12px; padding: 18px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--surface); cursor: pointer; }
.robot.on { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.robot:focus-within { outline: 2px solid var(--ink); outline-offset: 2px; }
.robot input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--accent); flex: none; }
.robot b { display: block; font-weight: 600; }
.robot small { display: block; margin-top: 2px; font-size: .875rem; color: var(--ink); }
.robot .about { display: block; margin-top: 8px; font-size: .9375rem; line-height: 1.5; color: var(--muted); }
.need { margin-top: 44px; }
.need :is(ul, ol) { margin-top: 12px; padding-left: 20px; list-style: disc; color: var(--muted); line-height: 1.55; }
.need ol { list-style: decimal; }
.need li + li { margin-top: 8px; }
.need strong { color: var(--ink); font-weight: 600; }
.panel { margin-top: 20px; padding: clamp(20px, 4vw, 32px); border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--surface); }
.check { display: flex; align-items: flex-start; gap: 10px; margin-top: 16px; font-size: .9375rem; line-height: 1.45; cursor: pointer; }
.check input { width: 18px; height: 18px; margin-top: 2px; accent-color: var(--accent); flex: none; }
.bar { width: 100%; height: 10px; margin: 20px 0 8px; accent-color: var(--accent); }
.flash a:not(.btn) { text-decoration: underline; text-underline-offset: 3px; color: var(--ink); }
.diagram { display: block; margin-top: 20px; }
.diagram img { width: 100%; height: auto; border: 1px solid var(--line); border-radius: var(--radius-m); background: #fff; }
.diagram span { display: inline-block; margin-top: 10px; }
.table { margin-top: 20px; overflow-x: auto; }
.table table { width: 100%; min-width: 520px; border-collapse: collapse; font-size: .9375rem; line-height: 1.45; text-align: left; }
.table th, .table td { padding: 10px 12px 10px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
.table th { font-weight: 600; }
.code-list { margin-top: 16px; padding-left: 0; list-style: none; }
.code-list li { padding: 20px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--surface); }
.code-list li + li { margin-top: 12px; }
.code-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.code-head b { font-weight: 600; color: var(--ink); }
.code-head small { font-size: .875rem; color: var(--muted); }
.downloads { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
