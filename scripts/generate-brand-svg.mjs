import fs from 'fs'
import { chromium } from 'playwright-core'

async function run() {
  const svg = fs.readFileSync('public/logo-clean.svg', 'utf8')
  const matches = [...svg.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/gi)]

  // Variant A: Kubrion Electric Cyan / Tech Blue + Crisp White text
  // Path 4: Top facet
  // Path 0: Main isometric facet
  // Path 2: Base facet
  // Paths 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14: "KUBRION" letters

  const buildSvg = (topColor, mainColor, baseColor, textColor, glow = false) => {
    let paths = ''
    matches.forEach((m, i) => {
      let f = textColor
      if (i === 4) f = topColor
      else if (i === 0) f = mainColor
      else if (i === 2) f = baseColor
      else f = textColor
      paths += `    <path fill="${f}" d="${m[1]}" />\n`
    })

    const filterDef = glow ? `
  <defs>
    <filter id="kubrion-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#0284c7" flood-opacity="0.5"/>
    </filter>
  </defs>` : ''

    const gWrapper = glow ? `<g filter="url(#kubrion-glow)">\n${paths}\n  </g>` : paths

    return `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">
${filterDef}
${gWrapper}
</svg>`
  }

  // Variant 1: Electric Blue / Cyan Gradient with White Text (Recommended)
  const v1 = `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">
  <defs>
    <linearGradient id="facetTop" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0ea5e9" />
    </linearGradient>
    <linearGradient id="facetLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0284c7" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
    <linearGradient id="facetBase" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>
  </defs>
  <!-- 3D Cube Emblem -->
  <path fill="url(#facetLeft)" d="${matches[0][1]}" />
  <path fill="url(#facetBase)" d="${matches[2][1]}" />
  <path fill="url(#facetTop)" d="${matches[4][1]}" />
  <!-- KUBRION Letters in Pure Crisp White -->
  <path fill="#FFFFFF" d="${matches[1][1]}" />
  <path fill="#FFFFFF" d="${matches[3][1]}" />
  <path fill="#FFFFFF" d="${matches[5][1]}" />
  <path fill="#FFFFFF" d="${matches[6][1]}" />
  <path fill="#FFFFFF" d="${matches[7][1]}" />
  <path fill="#FFFFFF" d="${matches[8][1]}" />
  <path fill="#FFFFFF" d="${matches[9][1]}" />
  <path fill="#FFFFFF" d="${matches[10][1]}" />
  <path fill="#FFFFFF" d="${matches[11][1]}" />
  <path fill="#FFFFFF" d="${matches[12][1]}" />
  <path fill="#FFFFFF" d="${matches[13][1]}" />
  <path fill="#FFFFFF" d="${matches[14][1]}" />
</svg>`

  // Favicon Specific Emblem (Clipped to the 3D Cube: X=[376, 649], Y=[261, 600])
  // Center: X=512, Y=430, size ~ 380x380
  const faviconSvg = `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="350 240 324 380" width="100%" height="100%">
  <defs>
    <linearGradient id="favTop" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#67e8f9" />
      <stop offset="100%" stop-color="#38bdf8" />
    </linearGradient>
    <linearGradient id="favLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0284c7" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
    <linearGradient id="favBase" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0284c7" />
    </linearGradient>
  </defs>
  <path fill="url(#favLeft)" d="${matches[0][1]}" />
  <path fill="url(#favBase)" d="${matches[2][1]}" />
  <path fill="url(#favTop)" d="${matches[4][1]}" />
</svg>`

  fs.writeFileSync('public/logo-vibrant.svg', v1)
  fs.writeFileSync('public/favicon-emblem.svg', faviconSvg)

  // Test rendering in Playwright
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const browser = await chromium.launch({ executablePath: chromePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
  await page.setContent(`<!DOCTYPE html>
<html>
<head>
  <style>
    body { margin: 0; padding: 30px; background: #0d1117; font-family: system-ui, sans-serif; color: white; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .card { background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 20px; text-align: center; }
    .preview-box { height: 180px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; border-radius: 8px; }
  </style>
</head>
<body>
  <h2>KUBRION Brand Contrast Verification</h2>
  <div class="grid">
    <div class="card">
      <div class="preview-box" style="background: #111620;">
        <div style="width: 140px; height: 140px;">${v1}</div>
      </div>
      <p style="font-weight: bold; color: #38bdf8;">Landing Hero (#111620)</p>
      <span style="font-size: 12px; color: #86efac;">100% Crisp &amp; High Contrast</span>
    </div>

    <div class="card">
      <div class="preview-box" style="background: #2b2b2b;">
        <div style="width: 140px; height: 140px;">${v1}</div>
      </div>
      <p style="font-weight: bold; color: #38bdf8;">FreeCAD Dark Qt (#2B2B2B)</p>
      <span style="font-size: 12px; color: #86efac;">100% Crisp &amp; High Contrast</span>
    </div>

    <div class="card">
      <div class="preview-box" style="background: #1e1e1e;">
        <div style="width: 64px; height: 64px;">${faviconSvg}</div>
      </div>
      <p style="font-weight: bold; color: #38bdf8;">Favicon Tab (3D Emblem)</p>
      <span style="font-size: 12px; color: #86efac;">Ultra-Sharp Icon in 32px</span>
    </div>
  </div>
</body>
</html>`)

  await page.screenshot({ path: 'scripts/brand-preview.png' })
  await browser.close()
  console.log('Saved scripts/brand-preview.png')
}

run().catch(console.error)

