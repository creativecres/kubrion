import { chromium } from 'playwright-core'
import fs from 'fs'
import path from 'path'

async function run() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const browser = await chromium.launch({ executablePath: chromePath, headless: true })

  // High-contrast logo with 3D cube + KUBRION white text
  const logoSvg = fs.readFileSync('public/logo.svg', 'utf8')
  // Favicon emblem 3D cube
  const favSvg = fs.readFileSync('public/favicon.svg', 'utf8')

  const html = (svgContent, size) => `<!DOCTYPE html>
<html>
<head>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${size}px; height: ${size}px; background: transparent; overflow: hidden; display: flex; align-items: center; justify-content: center; }
    svg { width: 100%; height: 100%; display: block; }
  </style>
</head>
<body>
  ${svgContent}
</body>
</html>`

  // 1. 512x512 logo.png
  const page512 = await browser.newPage({ viewport: { width: 512, height: 512 } })
  await page512.setContent(html(logoSvg, 512), { waitUntil: 'networkidle' })
  const png512 = await page512.screenshot({ omitBackground: true, type: 'png' })
  fs.writeFileSync('public/logo.png', png512)
  fs.writeFileSync('dist/logo.png', png512)
  console.log('Generated 512x512 logo.png:', png512.length, 'bytes')
  await page512.close()

  // 2. 192x192 logo-192.png
  const page192 = await browser.newPage({ viewport: { width: 192, height: 192 } })
  await page192.setContent(html(logoSvg, 192), { waitUntil: 'networkidle' })
  const png192 = await page192.screenshot({ omitBackground: true, type: 'png' })
  fs.writeFileSync('public/logo-192.png', png192)
  fs.writeFileSync('dist/logo-192.png', png192)
  console.log('Generated 192x192 logo-192.png:', png192.length, 'bytes')
  await page192.close()

  // 3. Favicon 32x32 & 64x64 using the 3D emblem (favSvg)
  const page64 = await browser.newPage({ viewport: { width: 64, height: 64 } })
  await page64.setContent(html(favSvg, 64), { waitUntil: 'networkidle' })
  const png64 = await page64.screenshot({ omitBackground: true, type: 'png' })
  await page64.close()

  const page32 = await browser.newPage({ viewport: { width: 32, height: 32 } })
  await page32.setContent(html(favSvg, 32), { waitUntil: 'networkidle' })
  const png32 = await page32.screenshot({ omitBackground: true, type: 'png' })
  await page32.close()

  // Build standard multi-resolution ICO (32x32 + 64x64) with PNG compression
  const header = Buffer.from([0, 0, 1, 0, 2, 0])

  // Entry 1: 32x32
  const entry1 = Buffer.alloc(16)
  entry1.writeUInt8(32, 0)
  entry1.writeUInt8(32, 1)
  entry1.writeUInt8(0, 2)
  entry1.writeUInt8(0, 3)
  entry1.writeUInt16LE(1, 4)
  entry1.writeUInt16LE(32, 6)
  entry1.writeUInt32LE(png32.length, 8)
  const offset1 = 6 + 16 * 2 // 38
  entry1.writeUInt32LE(offset1, 12)

  // Entry 2: 64x64
  const entry2 = Buffer.alloc(16)
  entry2.writeUInt8(64, 0)
  entry2.writeUInt8(64, 1)
  entry2.writeUInt8(0, 2)
  entry2.writeUInt8(0, 3)
  entry2.writeUInt16LE(1, 4)
  entry2.writeUInt16LE(32, 6)
  entry2.writeUInt32LE(png64.length, 8)
  const offset2 = offset1 + png32.length
  entry2.writeUInt32LE(offset2, 12)

  const icoBuf = Buffer.concat([header, entry1, entry2, png32, png64])
  fs.writeFileSync('public/favicon.ico', icoBuf)
  fs.writeFileSync('dist/favicon.ico', icoBuf)
  console.log('Generated favicon.ico with 32px (' + png32.length + 'b) & 64px (' + png64.length + 'b). Total ICO:', icoBuf.length, 'bytes')

  await browser.close()
}

run().catch(console.error)
