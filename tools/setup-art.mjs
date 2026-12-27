import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'

// NSIS Modern UI needs a Windows BMP. Render the hero and mark in a portrait layout.
export function renderWelcome(file) {
  const landscape = readFileSync('public/valley.png').toString('base64')
  const mark = readFileSync('public/mark.svg', 'utf8').replace(
    '<svg ',
    '<svg x="60" y="35" width="44" height="44" ',
  )
  const artwork =
    new Resvg(`<svg width="164" height="314" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
 <defs><linearGradient id="wash" x2="0%" y2="100%"><stop stop-color="#eeebff"/><stop offset="100%" stop-color="#ffe8da" stop-opacity="0"/></linearGradient></defs>
 <image x="-560" width="942" height="314" xlink:href="data:image/png;base64,${landscape}"/>
 <rect width="164" height="125" fill="url(#wash)"/>${mark}</svg>`).render()
  const { width, height, pixels } = artwork
  const stride = Math.ceil((width * 3) / 4) * 4
  const bmp = Buffer.alloc(54 + height * stride)
  bmp.write('BM')
  bmp.writeUInt32LE(bmp.length, 2)
  bmp.writeUInt32LE(54, 10)
  bmp.writeUInt32LE(40, 14)
  bmp.writeUInt32LE(width, 18)
  bmp.writeUInt32LE(height, 22)
  bmp.writeUInt16LE(1, 26)
  bmp.writeUInt16LE(24, 28)
  bmp.writeUInt32LE(height * stride, 34)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4,
        dst = 54 + (height - y - 1) * stride + x * 3
      bmp[dst] = pixels[src + 2]
      bmp[dst + 1] = pixels[src + 1]
      bmp[dst + 2] = pixels[src]
    }
  writeFileSync(file, bmp)
}
