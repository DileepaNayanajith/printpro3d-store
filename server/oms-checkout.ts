import { stockSnapshot, inventoryMiddleware } from './inventory.ts'
import { allowedOrigin } from './origins.ts'
import { unitPrice } from '../src/lib/pricing.ts'
import { customerToken } from './customer-account.ts'
import type { Plugin, Connect } from 'vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Runs only on the server. Never expose the OMS token in VITE_* variables.
export function checkoutMiddleware(env: Record<string, string>): Connect.NextHandleFunction {
  const middleware: Connect.NextHandleFunction = async (req, res, next) => {
    const path = req.url?.split('?')[0]
    if (path !== '/api/checkout' && path !== '/api/meta/withdraw') return next()
    const reply = (status: number, data: unknown) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control','no-store'); res.end(JSON.stringify(data)) }
    if (req.method !== 'POST') return reply(405, {error:'Method not allowed'})
    if (!allowedOrigin(req,env)) return reply(403,{error:'Please order from the website checkout.'})
    if (!env.OMS_URL || !env.OMS_WEBSITE_TOKEN) return reply(503,{error:'Ordering is temporarily unavailable. Your cart is saved; please try again shortly.'})
    let body = ''
    try {
      for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body)>20000) return reply(413,{error:'Order is too large.'}) }
      const input = JSON.parse(body)
      if (path === '/api/meta/withdraw') {
        const keys = input?.request_ids
        if (!Array.isArray(keys) || keys.length > 100 || keys.some(key => typeof key !== 'string' || !/^[A-Za-z0-9_-]{20,80}$/.test(key))) return reply(400,{error:'Invalid request.'})
        const withdrawn = await fetch(new URL('/api/website/meta/withdraw',env.OMS_URL),{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json',Authorization:`Bearer ${env.OMS_WEBSITE_TOKEN}`},body:JSON.stringify({request_ids:keys})})
        if (!withdrawn.ok) return reply(503,{error:'Please retry withdrawal shortly.'})
        return reply(200,{ok:true})
      }
      if (!input || !Array.isArray(input.items) || !input.items.length || input.items.length>50 || !['cod','bank'].includes(input.payment)) return reply(400,{error:'Please check your order.'})
      const catalog = JSON.parse(readFileSync(fileURLToPath(new URL('../src/data/products.json',import.meta.url)), 'utf8'))
      const quantities = new Map<number,number>()
      const variants = new Map<string,{id:number;color:string;quantity:number}>()
      for (const item of input.items) {
        if (!item || !Number.isInteger(item.id) || !Number.isInteger(item.quantity) || item.quantity<1 || item.quantity>99) return reply(400,{error:'Invalid item quantity.'})
        const product=catalog.find((p: {id:number})=>p.id===item.id)
        if (!product) return reply(400,{error:'An item is unavailable. Please update your cart.'})
        const color=item.color ?? ''
        if (typeof color!=='string' || (product.colors ? !product.colors.includes(color) : color!=='')) return reply(400,{error:'Please choose a valid colour for your rack.'})
        quantities.set(item.id,(quantities.get(item.id)||0)+item.quantity)
        const key=`${item.id}:${color}`
        variants.set(key,{id:item.id,color,quantity:(variants.get(key)?.quantity||0)+item.quantity})
      }
      const stock=await stockSnapshot(env)
      for (const p of catalog) if(Object.hasOwn(stock,String(p.id)))p.stock=stock[String(p.id)]
      // Managed stock is checked atomically in OMS after its idempotency lookup.
      // A retry of an accepted order must still succeed when that order used the last unit.
      for (const [id,qty] of quantities) {
        const product=catalog.find((p: {id:number})=>p.id===id)
        if (qty>99 || (!Object.hasOwn(stock,String(id)) && product.stock!==null && qty>product.stock) || !Number.isFinite(product.price) || product.price<0) return reply(400,{error:'An item is unavailable or exceeds available stock. Please update your cart.'})
      }
      let subtotal=0, quantity=0
      const descriptions: string[]=[]
      for (const item of variants.values()) {
        const product=catalog.find((p: {id:number})=>p.id===item.id)
        const price=unitPrice(product,quantities.get(item.id)!)
        subtotal += Math.round(price*100)*item.quantity; quantity += item.quantity
        descriptions.push(`${item.quantity} x ${product.title}${item.color ? ' — '+item.color : ''}`)
      }
      const total=subtotal+(input.payment==='cod'?40000:0)
      if (input.expected_total_cents!==total) return reply(409,{error:'Prices have changed. Please refresh your cart before ordering.'})
      // Catalogue data and totals, rather than browser-supplied prices, are forwarded.
      let meta_attribution
      if(input.meta_attribution?.consent === true) {
        const cookies:Record<string,string> = {}
        for(const key of ['fbp','fbc']) {
          const value=input.meta_attribution[key]
          if(typeof value==='string' && /^fb\.\d\.\d{10,16}\.[A-Za-z0-9_-]{1,500}$/.test(value))cookies[key]=value
        }
        if(Object.keys(cookies).length)meta_attribution={consent:true,...cookies,...(typeof req.headers['user-agent']==='string' && /^[\x20-\x7e]{1,512}$/.test(req.headers['user-agent'])?{client_user_agent:req.headers['user-agent']}:{}),shipping:input.payment==='cod'?400:0,contents:[...variants.values()].map(item=>{
          const product=catalog.find((p:{id:number})=>p.id===item.id)
          return {id:product.sku,quantity:item.quantity,item_price:unitPrice(product,quantities.get(item.id)!)}
        })}
      }
      const response=await fetch(new URL('/api/website/orders',env.OMS_URL),{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
        headers:{'Content-Type':'application/json','Authorization':`Bearer ${env.OMS_WEBSITE_TOKEN}`, 'X-Customer-Session':customerToken(req)},
        body:JSON.stringify({request_id:input.request_id,name:input.fullName,phone:input.phone,address:input.address,city:input.city,
          items:[...variants.values()],product:descriptions.join('; '),quantity,total_cents:total,payment:input.payment,...(meta_attribution?{meta_attribution}:{}),
          notes:`District: ${String(input.district||'')}\nEmail: ${String(input.email||'')}\n${String(input.notes||'')}`})
      })
      const result=await response.json()
      if (![200,201,400,401,409].includes(response.status)) throw new Error('OMS unavailable')
      return reply(response.status,result)
    } catch { return reply(503,{error:'We could not confirm your order yet. Your cart is saved. Please retry without changing the order to avoid duplicates.'}) }
  }
  return middleware
}
export function omsCheckout(env: Record<string,string>): Plugin {
  const middleware=checkoutMiddleware(env)
  return {name:'oms-checkout',configureServer(server){server.middlewares.use(inventoryMiddleware(env));server.middlewares.use(middleware)},configurePreviewServer(server){server.middlewares.use(inventoryMiddleware(env));server.middlewares.use(middleware)}}
}
