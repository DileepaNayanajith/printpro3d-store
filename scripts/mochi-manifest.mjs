// Writes public/firmware/mochi-s3/manifest.json for the /flash page.
// Usage: node scripts/mochi-manifest.mjs 1.2.0   (after copying the five .bin files, see docs/mochi-flash.md)
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
const version=process.argv[2]
if(!/^\d+\.\d+\.\d+$/.test(version||''))throw new Error('Give the firmware version, e.g. 1.2.0')
const base='public/firmware/mochi-s3/'
// Offsets from MochiS3/partitions_ww.csv. Saved settings (0x9000) are deliberately not written.
const files=[['bootloader.bin',0x0],['partitions.bin',0x8000],['boot_app0.bin',0xe000],['app.bin',0x10000],['wakeword.bin',0x300000]]
const parts=[]
for(const [name,address] of files){
  const data=await readFile(`${base}${version}/${name}`)
  parts.push({path:`/firmware/mochi-s3/${version}/${name}`,address,size:data.length,sha256:createHash('sha256').update(data).digest('hex')})
}
await writeFile(base+'manifest.json',JSON.stringify({version,chip:'ESP32-S3',parts},null,2)+'\n')
console.log(`Mochi S3 ${version}: ${parts.reduce((n,p)=>n+p.size,0)} bytes`)
