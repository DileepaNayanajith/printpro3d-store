// Generates responsive WebP copies of product photos into public/img/ and a manifest
// the storefront uses for responsive srcset. Originals are untouched (SEO, Open Graph, OMS).
// Run after adding product photos: node scripts/optimize-images.mjs
import sharp from 'sharp'
import { readdir, mkdir, writeFile, stat } from 'node:fs/promises'
import { join, parse } from 'node:path'

const source = 'public/products', target = 'public/img', widths = [480, 960]
await mkdir(target, { recursive: true })
const manifest = {}
for (const file of (await readdir(source)).sort()) {
  if (!/\.(jpe?g|png|webp)$/i.test(file)) continue
  const input = join(source, file), { name } = parse(file)
  const image = sharp(input, { failOn: 'none' }).rotate()
  const meta = await image.metadata()
  // Corner sampling decides whether a photo sits on white (inset it) or is a full scene (fill the frame).
  const { data, info } = await sharp(input).rotate().flatten({ background: '#ffffff' }).resize(32, 32, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true })
  const px = (x, y) => { const i = (y * info.width + x) * info.channels; return (data[i] + data[i + 1] + data[i + 2]) / 3 }
  const corners = [px(0, 0), px(31, 0), px(0, 31), px(31, 31)]
  const white = corners.every(v => v > 238)
  const sizes = widths.filter(w => w < (meta.width || 0) * 1.05).concat(meta.width && meta.width < widths[0] ? [meta.width] : [])
  for (const w of sizes) {
    const out = join(target, `${name}-${w}.webp`)
    if (await stat(out).catch(() => null)) continue
    await sharp(input, { failOn: 'none' }).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out)
  }
  const ratio = meta.orientation && meta.orientation >= 5 ? (meta.height / meta.width) : (meta.width / meta.height)
  manifest[`/products/${file}`] = { name, widths: sizes, ratio: Number(ratio.toFixed(3)), white }
}
await writeFile('src/data/image-variants.json', JSON.stringify(manifest, null, 1) + '\n')
console.log(`Optimised ${Object.keys(manifest).length} product photos into ${target}/`)
