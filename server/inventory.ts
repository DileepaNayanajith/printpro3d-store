import type { Connect } from 'vite'
export async function stockSnapshot(env: Record<string,string>): Promise<Record<string,number>> {
 const response=await fetch(new URL('/api/website/stock',env.OMS_URL),{headers:{Authorization:`Bearer ${env.OMS_WEBSITE_TOKEN}`},signal:AbortSignal.timeout(5000),redirect:'error'})
 if(!response.ok)throw Error('Stock unavailable')
 const data=await response.json() as {stock?:Record<string,number>}
 if(!data.stock || typeof data.stock!=='object' || Array.isArray(data.stock) || Object.values(data.stock).some(v=>!Number.isInteger(v)||Number(v)<0))throw Error('Invalid stock')
 return data.stock
}
export function inventoryMiddleware(env:Record<string,string>):Connect.NextHandleFunction {
 return async(req,res,next)=>{
  if(req.url?.split('?')[0]!=='/api/stock')return next()
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store')
  if(req.method!=='GET'){res.statusCode=405;return res.end('{}')}
  try{res.end(JSON.stringify({stock:await stockSnapshot(env)}))}
  catch{res.statusCode=503;res.end(JSON.stringify({error:'Stock temporarily unavailable'}))}
 }
}
