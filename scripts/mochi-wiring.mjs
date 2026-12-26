// Draws public/flash/mochi-s3-wiring.svg. Pins come from MochiS3/src/pins.h; run again after changing them there.
import fs from 'node:fs'
const out = []
const INK = '#1f2430', C = { GND: '#1f2430', '3V3': '#b45309', '5V': '#c81e1e', SDA: '#1d4ed8', SCL: '#0f766e', DIN: '#be185d', LRC: '#15803d', BCLK: '#6d28d9', SD: '#1d4ed8', WS: '#be185d', SCK: '#15803d', BTN: '#6d28d9' }
const text = (x, y, s, o = {}) => out.push(`<text x="${x}" y="${y}" font-size="${o.size || 24}" fill="${o.fill || INK}" font-weight="${o.weight || 400}" text-anchor="${o.anchor || 'start'}">${s}</text>`)
const box = (x, y, w, h, fill = '#fff') => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${INK}" stroke-width="3"/>`)
const wire = (d, color, w = 6) => out.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w + 8}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>`)
const dot = (x, y, color) => out.push(`<circle cx="${x}" cy="${y}" r="9" fill="${color}"/>`)
const pad = (x, y, on = true) => out.push(`<circle cx="${x}" cy="${y}" r="8" fill="${on ? '#e0a526' : '#d5d8de'}" stroke="${on ? INK : '#a5abb8'}" stroke-width="2.5"/>`)
/** Power tag next to a pad; side is where the tag sits. */
const tag = (x, y, net, side) => {
  const w = net === '5V' ? 98 : 66, left = side < 0 ? x - 16 - w : x + 16
  out.push(`<path d="M${x} ${y}H${x + side * 18}" stroke="${C[net]}" stroke-width="6"/><rect x="${left}" y="${y - 19}" width="${w}" height="38" rx="8" fill="${C[net]}"/>`)
  text(left + w / 2, y + 8, net === '5V' ? '5V EXT' : net, { size: 22, fill: '#fff', weight: 700, anchor: 'middle' })
}
/** Pads with names on one edge of a box: [name, y, power tag]. */
const pins = (edge, side, list) => list.forEach(([name, y, net]) => {
  if (net) tag(edge, y, net, side)
  pad(edge, y); text(edge - side * 18, y + 8, name, { anchor: side > 0 ? 'end' : 'start', weight: 600 })
})

text(-50, 66, 'MOCHI S3 wiring diagram', { size: 48, weight: 700 })
text(-50, 106, 'Match the names printed on your boards. Pin order can differ between makers.', { size: 26, fill: '#525a6b' })

// Wires first, so boards and pads sit on top. The white edge shows where one wire passes over another.
wire('M640 606H545V160H1120V240H1180', C.DIN)
wire('M960 382H1005V296H1180', C.LRC)
wire('M960 438H1040V352H1180', C.BCLK)
wire('M960 494H1090V690H1180', C.SD)
wire('M960 550H1180', C.BTN)
wire('M960 606H1045V740H1180', C.WS)
wire('M960 662H1000V790H1180', C.SCK)
wire('M380 350H510V860H380', C.SCL); wire('M640 718H510', C.SCL)
wire('M380 400H475V910H380', C.SDA); wire('M640 662H475', C.SDA)
dot(510, 718, C.SCL); dot(475, 662, C.SDA)
wire('M1400 290H1475', C['5V'], 5); wire('M1400 360H1475', C.GND, 5)
for (const y of [800, 940]) { wire(`M130 ${y - 22}H200`, '#92400e', 5); wire(`M130 ${y}H200`, C['5V'], 5); wire(`M130 ${y + 22}H200`, '#ea8a0c', 5) }

// ESP32-S3 Zero, USB at the top.
box(640, 205, 320, 560, '#eaf1fb')
out.push(`<rect x="745" y="190" width="110" height="44" rx="10" fill="#c3c9d4" stroke="${INK}" stroke-width="3"/>`)
text(800, 262, 'USB-C', { size: 20, anchor: 'middle', fill: '#525a6b' })
text(800, 470, 'ESP32-S3', { size: 32, weight: 700, anchor: 'middle' }); text(800, 506, 'Zero', { size: 28, anchor: 'middle' })
;['5V', 'GND', '3V3', '1', '2', '3', '4', '5', '6'].forEach((n, i) => {
  const y = 270 + i * 56, on = [1, 2, 6, 7, 8].includes(i)
  if (i === 1 || i === 2) tag(640, y, n, -1)
  pad(640, y, on); text(660, y + 8, n, { weight: on ? 700 : 400, fill: on ? INK : '#8b92a1' })
})
;['TX', 'RX', '13', '12', '11', '10', '9', '8', '7'].forEach((n, i) => {
  const y = 270 + i * 56, on = i > 1 && i < 8
  pad(960, y, on); text(940, y + 8, n, { anchor: 'end', weight: on ? 700 : 400, fill: on ? INK : '#8b92a1' })
})

box(130, 180, 250, 265); text(150, 222, 'Screen (OLED)', { weight: 700 }); text(150, 260, 'SH1106 1.3"', { size: 22, fill: '#525a6b' })
out.push('<rect x="150" y="285" width="130" height="86" rx="8" fill="#1f2430"/><rect x="182" y="308" width="20" height="38" rx="9" fill="#7dd3fc"/><rect x="228" y="308" width="20" height="38" rx="9" fill="#7dd3fc"/>')
pins(380, 1, [['GND', 250, 'GND'], ['VCC', 300, '3V3'], ['SCL', 350], ['SDA', 400]])

box(200, 640, 180, 420); text(290, 680, 'PCA9685', { weight: 700, anchor: 'middle' }); text(290, 710, 'servo driver', { size: 22, fill: '#525a6b', anchor: 'middle' })
pins(380, 1, [['GND', 760, 'GND'], ['OE', 810, 'GND'], ['SCL', 860], ['SDA', 910], ['VCC', 960, '3V3'], ['V+', 1010, '5V']])
text(214, 808, 'CH0', { weight: 700 }); text(214, 948, 'CH1', { weight: 700 })
for (const [y, a, b] of [[800, 'Tilt servo', 'up / down'], [940, 'Pan servo', 'left / right']]) {
  box(-50, y - 52, 180, 104); text(40, y - 6, a, { weight: 700, anchor: 'middle' }); text(40, y + 26, b, { size: 22, fill: '#525a6b', anchor: 'middle' })
}
text(-50, 1030, 'MG90S servo plugs:', { size: 22 }); text(-50, 1060, 'brown wire to GND side', { size: 22 })

box(1180, 180, 220, 320); text(1385, 220, 'Amplifier', { weight: 700, anchor: 'end' })
pins(1180, -1, [['DIN', 240], ['LRC', 296], ['BCLK', 352], ['VIN', 408, '5V'], ['GND', 464, 'GND']])
text(1385, 480, 'MAX98357A', { size: 20, fill: '#525a6b', anchor: 'end' })
pad(1400, 290); pad(1400, 360); text(1382, 299, '+', { size: 30, weight: 700, anchor: 'end' }); text(1382, 369, '−', { size: 30, weight: 700, anchor: 'end' })
out.push(`<circle cx="1530" cy="325" r="62" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="1530" cy="325" r="24" fill="#c3c9d4" stroke="${INK}" stroke-width="3"/>`)
text(1530, 425, 'Speaker 4 Ω', { weight: 700, anchor: 'middle' })

box(1180, 520, 220, 60); text(1290, 558, 'Push button', { weight: 700, anchor: 'middle' }); pad(1180, 550); tag(1400, 550, 'GND', 1); pad(1400, 550)

box(1180, 610, 220, 370); text(1385, 650, 'Microphone', { weight: 700, anchor: 'end' }); text(1385, 960, 'INMP441', { size: 20, fill: '#525a6b', anchor: 'end' })
pins(1180, -1, [['SD', 690], ['WS', 740], ['SCK', 790], ['L/R', 840, 'GND'], ['VDD', 890, '3V3'], ['GND', 940, 'GND']])

box(590, 850, 420, 190, '#fdf3e3'); text(800, 895, 'External 5 V supply', { size: 28, weight: 700, anchor: 'middle' }); text(800, 930, 'regulated, 3 to 4 A', { size: 22, fill: '#525a6b', anchor: 'middle' })
text(640, 996, '+', { size: 34, weight: 700, anchor: 'middle' }); tag(650, 986, '5V', 1); text(840, 996, '−', { size: 34, weight: 700, anchor: 'middle' }); tag(850, 986, 'GND', 1)

out.push('<rect x="-50" y="1100" width="1640" height="240" rx="14" fill="#f3f4f7"/>')
;['Tags with the same name join together. Every GND joins, including the 5 V supply minus and the ESP32 GND.',
  'Power the ESP32 through its USB-C port. Leave its 5V pin empty.',
  'Never power the servos or amplifier from the ESP32. 5V EXT comes only from the external supply.',
  'Never put 5 V on the 3V3 pins (screen, microphone, PCA9685 VCC). It can damage the ESP32.',
  'Speaker wires go only to the amplifier + and −, never to GND.'].forEach((s, i) => { out.push(`<circle cx="-22" cy="${1137 + i * 42}" r="5" fill="${INK}"/>`); text(-6, 1145 + i * 42, s) })

fs.mkdirSync('public/flash', { recursive: true })
fs.writeFileSync('public/flash/mochi-s3-wiring.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 0 1700 1370" width="1700" height="1370" font-family="Arial, Helvetica, sans-serif"><title>MOCHI S3 wiring diagram</title><rect x="-80" width="1700" height="1370" fill="#fff"/>${out.join('\n')}</svg>\n`)
