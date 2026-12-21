// Local preview only: serves the built storefront with an in-memory mock OMS.
// No request leaves this machine and no real order is ever created.
// Usage: npm run build && node scripts/local-preview.mjs [port] [distDir]
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createStore } from '../server/index.mjs'

const port = Number(process.argv[2] || process.env.PORT || 4173)
const dist = resolve(process.argv[3] || 'dist')
const catalog = JSON.parse(await readFile(new URL('../src/data/products.json', import.meta.url), 'utf8'))
// Stock mirrors the catalogue file: products with a number keep that number.
const stock = Object.fromEntries(catalog.filter(p => Number.isInteger(p.stock)).map(p => [String(p.id), p.stock]))
const orders = []
let sequence = 1000

const oms = createServer(async (req, res) => {
  let raw = ''; for await (const chunk of req) raw += chunk
  const body = raw ? JSON.parse(raw) : {}
  const json = (code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)) }
  if (req.url === '/api/website/stock') return json(200, { stock })
  if (req.url === '/api/website/orders') {
    const existing = orders.find(o => o.request_id === body.request_id)
    if (existing) return json(200, { reference: existing.reference, status: 'received' })
    const order = { ...body, reference: `LOCAL-TEST-${++sequence}` }
    orders.push(order)
    console.log(`[mock OMS] test order ${order.reference}: ${body.product} — Rs. ${(body.total_cents / 100).toLocaleString()}`)
    return json(201, { reference: order.reference, status: 'received' })
  }
  if (req.url === '/api/website/account/config') return json(200, { google_client_id: '' })
  if (req.url === '/api/website/account/orders') return json(401, { error: 'Please sign in.' })
  if (req.url?.startsWith('/api/website/account/')) return json(400, { error: 'Accounts are disabled in the local preview.' })
  return json(204, {})
}).listen(0, '127.0.0.1')
await once(oms, 'listening')

const env = { OMS_URL: `http://127.0.0.1:${oms.address().port}`, OMS_WEBSITE_TOKEN: 'local-preview-only', PUBLIC_URL: `http://localhost:${port}` }
createStore(env, dist).listen(port, '0.0.0.0', () => console.log(`PRINTPRO3D local preview: http://localhost:${port} (mock OMS, test orders only)`))
