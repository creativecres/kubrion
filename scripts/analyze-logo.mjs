import fs from 'fs'
import { chromium } from 'playwright-core'

async function run() {
  const svg = fs.readFileSync('public/logo-clean.svg', 'utf8')
  const matches = [...svg.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/gi)]
  
  // Palette for inspection
  const colors = [
    '#38bdf8', '#0284c7', '#2563eb', '#1d4ed8', '#0ea5e9',
    '#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#8b5cf6',
    '#6366f1', '#10b981', '#14b8a6', '#06b6d4', '#eab308'
  ]

  let coloredPaths = ''
  matches.forEach((m, i) => {
    coloredPaths += `<path fill="${colors[i]}" d="${m[1]}" />\n`
  })

  const debugSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${coloredPaths}</svg>`
  fs.writeFileSync('scripts/debug-colored.svg', debugSvg)

  // Now create the high-contrast version for dark backgrounds
  // In dark backgrounds:
  // - Letters (paths 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14): Bright White (#FFFFFF) or luminous silver (#F8FAFC)
  // - Top facets / Cube 3D (paths 0, 2, 4):
  //   Path 4 (top facet): Vibrant Cyan #38BDF8
  //   Path 0 (left/right facet): Electric Sky Blue #0EA5E9
  //   Path 2 (bottom facet / shadow): Deep Cad Blue #0284C7
  
  let darkThemePaths = ''
  matches.forEach((m, i) => {
    let fill = '#FFFFFF'
    if (i === 4) fill = '#38BDF8'      // Top 3D facet
    else if (i === 0) fill = '#0EA5E9' // Left/side facet
    else if (i === 2) fill = '#0284C7' // Isometric base
    else fill = '#FFFFFF'              // "KUBRION" letters
    darkThemePaths += `<path fill="${fill}" d="${m[1]}" />\n`
  })

  const darkThemeSvg = `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">
  <defs>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="6" flood-color="#0284c7" flood-opacity="0.4"/>
    </filter>
  </defs>
  <g filter="url(#glow)">
${darkThemePaths}
  </g>
</svg>`

  fs.writeFileSync('public/logo-contrast.svg', darkThemeSvg)

  // Let's render a preview with dark background
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const browser = await chromium.launch({ executablePath: chromePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  await page.setContent(`<!DOCTYPE html>
<html>
<body style="margin:0;padding:40px;background:#0d1117;font-family:sans-serif;color:white;display:flex;flex-direction:column;align-items:center;gap:30px;">
  <h2 style="margin:0;color:#94a3b8;">KUBRION Dark Background Contrast Test</h2>
  <div style="display:flex;gap:40px;align-items:center;">
    <!-- Original #1c1c1c -->
    <div style="background:#161b22;padding:24px;border-radius:12px;border:1px solid #30363d;text-align:center;">
      <div style="width:240px;height:240px;">${svg}</div>
      <p style="color:#ef4444;margin-top:10px;font-size:14px;">Original (#1C1C1C - INVISIBLE)</p>
    </div>
    <!-- High-Contrast Brand -->
    <div style="background:#161b22;padding:24px;border-radius:12px;border:1px solid #30363d;text-align:center;">
      <div style="width:240px;height:240px;">${darkThemeSvg}</div>
      <p style="color:#22c55e;margin-top:10px;font-size:14px;">High-Contrast Brand (#FFFFFF &amp; #38BDF8)</p>
    </div>
  </div>
</body>
</html>`)
  await page.screenshot({ path: 'scripts/contrast-comparison.png' })
  await browser.close()
  console.log('Saved scripts/contrast-comparison.png')
}

run().catch(console.error)

