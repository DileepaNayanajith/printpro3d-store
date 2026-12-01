import { reactive } from 'vue'
import initial from './products.json'
const products=reactive(initial.map(p=>({...p})))
export default products
let pending=false
export async function refreshStock() {
 if(pending)return
 pending=true
 try {
  const response=await fetch('/api/stock',{cache:'no-store'})
  if(!response.ok)return
  const data=await response.json()
  if(!data.stock || typeof data.stock!=='object')return
  for(const p of products){const qty=data.stock[String(p.id)];if(Number.isInteger(qty)&&qty>=0)p.stock=qty}
 } catch { /* Checkout validates stock again before accepting the order. */ }
 finally{pending=false}
}
export function startStockUpdates(){void refreshStock();setInterval(()=>{if(!document.hidden)void refreshStock()},30000);window.addEventListener('focus',()=>void refreshStock())}
