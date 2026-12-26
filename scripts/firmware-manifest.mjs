// Writes public/firmware/<name>/manifest.json for the /flash page. See docs/mochi-flash.md.
// Usage: node scripts/firmware-manifest.mjs mochi-mini 1.0.0
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
// Saved settings (0x9000) are deliberately not written, so an update keeps them.
const boards={
  'mochi-mini':{chip:'ESP32-C3',files:[['bootloader.bin',0x0],['partitions.bin',0x8000],['boot_app0.bin',0xe000],['app.bin',0x10000]]},
  'mochi-ai':{chip:'ESP32-S3',files:[['bootloader.bin',0x0],['partition-table.bin',0x8000],['chatbot.bin',0x10000]]},
}
const [name,version]=process.argv.slice(2)
if(!boards[name]||!/^\d+\.\d+\.\d+$/.test(version||''))throw new Error(`Give a firmware (${Object.keys(boards).join(', ')}) and a version, e.g. 1.0.0`)
const parts=[]
for(const [file,address] of boards[name].files){
  const path=`/firmware/${name}/${version}/${file}`, data=await readFile('public'+path)
  parts.push({path,address,size:data.length,sha256:createHash('sha256').update(data).digest('hex')})
}
await writeFile(`public/firmware/${name}/manifest.json`,JSON.stringify({version,chip:boards[name].chip,parts},null,2)+'\n')
console.log(`${name} ${version}: ${parts.reduce((n,p)=>n+p.size,0)} bytes`)
