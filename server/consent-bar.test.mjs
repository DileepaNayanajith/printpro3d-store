import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('consent bar: asks once, opens slim, stays quiet for privacy signals and never opts in by itself',async()=>{
 const ts=await import('typescript')
 await import('vue') // load the real module before document is mocked
 const source=readFileSync(new URL('../src/lib/consent.ts',import.meta.url),'utf8').replace("from 'vue'",`from '${import.meta.resolve('vue')}'`)
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 const originals=new Map(['navigator','location','localStorage','document'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
 const values=new Map()
 try {
  const mocks={navigator:{doNotTrack:'0'},location:{hostname:'printpro3d.lk'},document:{cookie:''},localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}}
  for(const [key,value]of Object.entries(mocks))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})
  const consent=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
  consent.readConsent()
  assert.equal(consent.consentOpen.value,true);assert.equal(consent.consentDetails.value,false)
  assert.equal(consent.analyticsConsent.value,false);assert.equal(consent.advertisingConsent.value,false)
  consent.chooseConsent(false);consent.readConsent();assert.equal(consent.consentOpen.value,false,'a rejection is remembered')
  consent.openPrivacySettings();assert.equal(consent.consentOpen.value,true);assert.equal(consent.consentDetails.value,true)
  consent.chooseConsent(true);assert.equal(consent.consentDetails.value,false);assert.equal(consent.advertisingConsent.value,false)
  values.clear();navigator.doNotTrack='1';consent.readConsent()
  assert.equal(consent.consentOpen.value,false);assert.equal(consent.analyticsConsent.value,false)
 }finally{for(const [key,desc]of originals){if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key]}}
})
