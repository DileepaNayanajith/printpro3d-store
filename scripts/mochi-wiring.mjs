// Draws public/flash/mochi-mini-wiring.svg, the recommended wiring in MochiMini/src/main.cpp.
import fs from 'node:fs'
const out = []
const INK = '#1f2430', C = { GND: '#1f2430', '3V3': '#b45309', SDA: '#1d4ed8', SCL: '#0f766e', IO: '#a3369c' }
const text = (x, y, s, o = {}) => out.push(`<text x="${x}" y="${y}" font-size="${o.size || 24}" fill="${o.fill || INK}" font-weight="${o.weight || 400}" text-anchor="${o.anchor || 'start'}">${s}</text>`)
const box = (x, y, w, h, fill = '#fff') => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${INK}" stroke-width="3"/>`)
const wire = (d, color, w = 6) => out.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w + 8}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round"/>`)
const pad = (x, y, on = true) => out.push(`<circle cx="${x}" cy="${y}" r="8" fill="${on ? '#e0a526' : '#d5d8de'}" stroke="${on ? INK : '#a5abb8'}" stroke-width="2.5"/>`)
/** Power tag next to a pad; side is where the tag sits. */
const tag = (x, y, net, side) => {
  const w = 66, left = side < 0 ? x - 16 - w : x + 16
  out.push(`<path d="M${x} ${y}H${x + side * 18}" stroke="${C[net]}" stroke-width="6"/><rect x="${left}" y="${y - 19}" width="${w}" height="38" rx="8" fill="${C[net]}"/>`)
  text(left + w / 2, y + 8, net, { size: 22, fill: '#fff', weight: 700, anchor: 'middle' })
}
/** Pads with names on one edge of a box: [name, y, power tag]. */
const pins = (edge, side, list) => list.forEach(([name, y, net]) => {
  if (net) tag(edge, y, net, side)
  pad(edge, y); text(edge - side * 18, y + 8, name, { anchor: side > 0 ? 'end' : 'start', weight: 600 })
})

text(40, 70, 'Small MOCHI wiring', { size: 46, weight: 700 })
text(40, 110, 'ESP32-C3 SuperMini, seen from the top with the USB port up', { size: 24, fill: '#525a6b' })

wire('M240 300H170V165H620V310H860', C.SCL)
wire('M520 480H680V365H860', C.SDA)
wire('M520 540H740V600H860', C.IO)

box(240, 225, 280, 560, '#eaf1fb')
out.push(`<rect x="325" y="208" width="110" height="44" rx="10" fill="#c3c9d4" stroke="${INK}" stroke-width="3"/>`)
text(380, 278, 'USB-C', { size: 20, anchor: 'middle', fill: '#525a6b' })
text(380, 500, 'ESP32-C3', { size: 28, weight: 700, anchor: 'middle' }); text(380, 534, 'SuperMini', { size: 24, anchor: 'middle' })
;['5', '6', '7', '8', '9', '10', '20', '21'].forEach((n, i) => {
  const y = 300 + i * 60, on = i === 0
  pad(240, y, on); text(260, y + 8, n, { weight: on ? 700 : 400, fill: on ? INK : '#8b92a1' })
})
;['5V', 'G', '3.3', '4', '3', '2', '1', '0'].forEach((n, i) => {
  const y = 300 + i * 60, on = i > 0 && i < 5
  if (i === 1 || i === 2) tag(520, y, ['GND', '3V3'][i - 1], 1)
  pad(520, y, on); text(500, y + 8, n, { anchor: 'end', weight: on ? 700 : 400, fill: on ? INK : '#8b92a1' })
})

box(860, 150, 300, 260); text(1142, 190, 'Screen (OLED)', { weight: 700, anchor: 'end' }); text(1142, 390, '0.96", SSD1306', { size: 20, fill: '#525a6b', anchor: 'end' })
out.push('<rect x="980" y="215" width="160" height="100" rx="8" fill="#1f2430"/><rect x="1018" y="246" width="30" height="36" rx="7" fill="#7dd3fc"/><rect x="1072" y="246" width="30" height="36" rx="7" fill="#7dd3fc"/>')
pins(860, -1, [['VCC', 200, '3V3'], ['GND', 255, 'GND'], ['SCL', 310], ['SDA', 365]])

box(860, 490, 300, 220); text(1142, 530, 'Touch sensor', { weight: 700, anchor: 'end' }); text(1142, 690, 'TTP223', { size: 20, fill: '#525a6b', anchor: 'end' })
out.push(`<circle cx="1072" cy="605" r="40" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="1072" cy="605" r="20" fill="#c3c9d4"/>`)
pins(860, -1, [['GND', 545, 'GND'], ['I/O', 600], ['VCC', 655, '3V3']])

out.push('<rect x="40" y="825" width="1120" height="155" rx="14" fill="#f3f4f7"/>')
;['Tags with the same name join together: every GND to G, every 3V3 to 3.3.',
  'Match the names printed on your modules. The pin order can differ.',
  'Do not use 5V for the screen or the sensor. Unplug the USB cable while you wire.'].forEach((s, i) => { out.push(`<circle cx="68" cy="${862 + i * 42}" r="5" fill="${INK}"/>`); text(84, 870 + i * 42, s) })

fs.mkdirSync('public/flash', { recursive: true })
fs.writeFileSync('public/flash/mochi-mini-wiring.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1010" width="1200" height="1010" font-family="Arial, Helvetica, sans-serif"><title>Small MOCHI wiring diagram</title><rect width="1200" height="1010" fill="#fff"/>${out.join('\n')}</svg>\n`)
