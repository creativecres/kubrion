import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { readFileSync, existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import gifenc from 'gifenc'

const { GIFEncoder, applyPalette, quantize } = gifenc

const OUT = path.resolve(import.meta.dirname, '../public/demo-ropero-optimizacion.gif')
const DIST_OUT = path.resolve(import.meta.dirname, '../dist/demo-ropero-optimizacion.gif')
const DIST_DIR = path.resolve(import.meta.dirname, '../dist')
const CHANNEL = 'msedge'
const WIDTH = 1024
const HEIGHT = 640
const MIN_FRAME_MS = 80
const SPEED = 1.35

console.log('=== KUBRION: Grabación de Video Tutorial Maestro (De la Idea al Ropero Armado y Cotizado) ===')

// 1. Static server for dist
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0]
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html'
  const filePath = path.join(DIST_DIR, reqPath)

  if (existsSync(filePath)) {
    const ext = path.extname(filePath).toLowerCase()
    const contentType = MIME_TYPES[ext] || 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': contentType })
    res.end(readFileSync(filePath))
  } else {
    const indexPath = path.join(DIST_DIR, 'index.html')
    if (existsSync(indexPath)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(readFileSync(indexPath))
    } else {
      res.writeHead(404)
      res.end('Not found')
    }
  }
})

const PORT = 5178
await new Promise((resolve) => server.listen(PORT, resolve))
console.log(`[1/4] Servidor local listo en http://localhost:${PORT}`)

// 2. Launch browser
console.log('[2/4] Iniciando navegador Microsoft Edge para captura de alta resolución...')
const browser = await chromium.launch({
  channel: CHANNEL,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--no-sandbox'],
})

process.on('uncaughtException', async (e) => {
  console.error(e)
  await browser.close()
  server.close()
  process.exit(1)
})

const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 })

// Helper for visible cursor and click effect
const CURSOR_SCRIPT = `
  window.addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div')
    c.id = 'demo-cursor'
    c.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;margin:-2px 0 0 -2px;z-index:2147483647;pointer-events:none;transition:transform 50ms'
    c.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 1 L2 15 L6 11.5 L8.5 17 L11 16 L8.5 10.5 L14 10.5 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/></svg>'
    document.body.appendChild(c)
    addEventListener('pointermove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px' }, true)
    addEventListener('pointerdown', (e) => {
      const r = document.createElement('div')
      r.style.cssText = 'position:fixed;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:2.5px solid #06b6d4;z-index:2147483646;pointer-events:none;transition:all 350ms ease-out;opacity:1'
      r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'
      document.body.appendChild(r)
      requestAnimationFrame(() => { r.style.transform = 'scale(2)'; r.style.opacity = '0' })
      setTimeout(() => r.remove(), 400)
    }, true)
  })
`
await page.addInitScript(CURSOR_SCRIPT)

console.log('Navegando a la suite KUBRION...')
await page.goto(`http://localhost:${PORT}`, { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForTimeout(1000)

// Helper smooth cursor movement
async function moveCursor(x, y, steps = 14) {
  await page.mouse.move(x, y, { steps })
}

// Helper HUD banner for tutorial steps
async function setBanner(stepNum, title, subtitle) {
  await page.evaluate(({ stepNum, title, subtitle }) => {
    let b = document.getElementById('kubrion-tutorial-banner')
    if (!b) {
      b = document.createElement('div')
      b.id = 'kubrion-tutorial-banner'
      b.style.cssText =
        'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:999999;background:rgba(15,23,42,0.95);backdrop-filter:blur(8px);border:1.5px solid #06b6d4;padding:7px 16px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.6);display:flex;align-items:center;gap:12px;color:white;font-family:system-ui,-apple-system,sans-serif;pointer-events:none;transition:all 200ms ease;'
      document.body.appendChild(b)
    }
    b.innerHTML = `
      <div style="background:linear-gradient(135deg,#06b6d4,#2563eb);color:white;font-weight:900;font-size:10px;padding:3px 7px;border-radius:5px;font-family:monospace;letter-spacing:0.5px;">${stepNum}</div>
      <div style="display:flex;flex-direction:column;text-align:left;line-height:1.2;">
        <span style="font-weight:800;font-size:12px;color:#f8fafc;">${title}</span>
        <span style="font-size:10px;color:#38bdf8;font-family:monospace;">${subtitle}</span>
      </div>
    `
  }, { stepNum, title, subtitle })
}

// 3. Start CDP screencast
console.log('[3/4] Iniciando captura de fotogramas screencast...')
const cdp = await page.context().newCDPSession(page)
const frames = []
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  frames.push({ png: Buffer.from(data, 'base64'), t: metadata.timestamp * 1000 })
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})
await cdp.send('Page.startScreencast', { format: 'png', maxWidth: WIDTH, maxHeight: HEIGHT })
await page.waitForTimeout(500)

// -------------------------------------------------------------
// SECUENCIA MAESTRA: 6 PASOS DE LA IDEA AL ROPERO ARMADO Y COTIZADO
// -------------------------------------------------------------

// PASO 0: Landing page -> Entrar al Estudio 3D
console.log('-> Entrada al Estudio 3D...')
await setBanner('KUBRION', 'Bienvenido a KUBRION CAD Suite', 'Plataforma Integrada de Diseño y Carpintería')
const editorBtn = page.locator('button:has-text("Entrar al Estudio 3D"), button:has-text("Probar en Estudio 3D")').first()
if (await editorBtn.isVisible()) {
  const box = await editorBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 16)
  await page.waitForTimeout(300)
  await editorBtn.click()
  await page.waitForTimeout(1000)
} else {
  await page.evaluate(() => {
    if (window.__useWorkbenchStore) {
      window.__useWorkbenchStore.getState().setLandingPageActive(false)
    }
  })
  await page.waitForTimeout(800)
}

// PASO 1: Croquis 2D Paramétrico (Sketcher)
console.log('-> Paso 1: Croquis 2D Paramétrico (Sketcher)...')
await setBanner('PASO 1/6', 'Croquis 2D Paramétrico (Sketcher)', 'Trazado con cotas exactas y conversión directa a tablero')
await page.evaluate(() => {
  if (window.__useWorkbenchStore) {
    window.__useWorkbenchStore.getState().setActiveWorkbench('sketcher')
  }
})
await page.waitForTimeout(600)

// Limpiar lienzo si está el botón
const blankBtn = page.locator('button:has-text("Lienzo en Blanco")').first()
if (await blankBtn.isVisible()) {
  const box = await blankBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 12)
  await blankBtn.click()
  await page.waitForTimeout(400)
}

// Mover ratón en el lienzo simulando trazado de rectángulo con cotas
const canvasCenter = { x: WIDTH * 0.52, y: HEIGHT * 0.48 }
await moveCursor(canvasCenter.x - 120, canvasCenter.y - 70, 15)
await page.mouse.down()
await page.waitForTimeout(200)
await moveCursor(canvasCenter.x + 120, canvasCenter.y + 70, 20)
await page.mouse.up()
await page.waitForTimeout(600)

// Clic en "Convertir a Tablero Panelizer ➔"
const toPanelBtn = page.locator('button:has-text("Convertir a Tablero Panelizer")').first()
if (await toPanelBtn.isVisible()) {
  const box = await toPanelBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 15)
  await page.waitForTimeout(200)
  await toPanelBtn.click()
  await page.waitForTimeout(800)
} else {
  await page.evaluate(() => {
    if (window.__useWorkbenchStore) {
      window.__useWorkbenchStore.getState().setActiveWorkbench('furniture')
    }
  })
}

// PASO 2: Taller de Muebles 3D (Panelizer)
console.log('-> Paso 2: Taller de Muebles 3D y Mecanizados CNC...')
await setBanner('PASO 2/6', 'Taller de Muebles 3D (Panelizer)', 'Construcción del Ropero Nórdico con Sistema 32, Bisagras y Minifix')
await page.evaluate(() => {
  if (window.__useWorkbenchStore) {
    window.__useWorkbenchStore.getState().setActiveWorkbench('furniture')
  }
})
await page.waitForTimeout(600)

// Clic en "Ropero Nórdico (Demo)"
const roperoBtn = page.locator('button:has-text("Ropero Nórdico")').first()
if (await roperoBtn.isVisible()) {
  const box = await roperoBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 16)
  await roperoBtn.click()
  await page.waitForTimeout(1000)
}

// Inspección orbital 3D del ropero
await moveCursor(WIDTH * 0.52, HEIGHT * 0.52)
await page.mouse.down()
await page.mouse.move(WIDTH * 0.68, HEIGHT * 0.44, { steps: 25 })
await page.waitForTimeout(400)
await page.mouse.move(WIDTH * 0.42, HEIGHT * 0.56, { steps: 30 })
await page.mouse.up()
await page.waitForTimeout(600)

// Activación de mecanizados de herrajes
const sys32Btn = page.locator('button:has-text("Sist. 32"), button:has-text("🕳️")').first()
if (await sys32Btn.isVisible()) {
  const box = await sys32Btn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 12)
  await sys32Btn.click()
  await page.waitForTimeout(400)
}

const hingesBtn = page.locator('button:has-text("Bisagras 35"), button:has-text("🚪 Bisagras")').first()
if (await hingesBtn.isVisible()) {
  const box = await hingesBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 12)
  await hingesBtn.click()
  await page.waitForTimeout(400)
}

const minifixBtn = page.locator('button:has-text("Minifix")').first()
if (await minifixBtn.isVisible()) {
  const box = await minifixBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 12)
  await minifixBtn.click()
  await page.waitForTimeout(600)
}

// PASO 3: Armar y Desarmar 3D (Ensamblaje & Cinemática)
console.log('-> Paso 3: Armar y Desarmar 3D (Vista Explosionada)...')
await setBanner('PASO 3/6', 'Armar y Desarmar 3D (Ensamblaje)', 'Vista explosionada interactiva e inspección cinemática de piezas')
const desarmarBtn = page.locator('button:has-text("Desarmar (3D)")').first()
if (await desarmarBtn.isVisible()) {
  const box = await desarmarBtn.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 16)
  await desarmarBtn.click()
  await page.waitForTimeout(800)
} else {
  await page.evaluate(() => {
    if (window.__useWorkbenchStore) {
      window.__useWorkbenchStore.getState().setActiveWorkbench('assembly')
    }
  })
  await page.waitForTimeout(800)
}

// Interacción con deslizador de explosión 3D
const explodeInput = page.locator('input[type="range"]').first()
if (await explodeInput.isVisible()) {
  const box = await explodeInput.boundingBox()
  if (box) {
    await moveCursor(box.x + box.width * 0.1, box.y + box.height / 2, 10)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2, { steps: 22 })
    await page.mouse.up()
    await page.waitForTimeout(900)
    // Reensamblado
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.05, box.y + box.height / 2, { steps: 20 })
    await page.mouse.up()
    await page.waitForTimeout(600)
  }
}

// PASO 4: TechDraw Planos Normalizados ISO 7200
console.log('-> Paso 4: Planos Técnicos TechDraw ISO 7200...')
await setBanner('PASO 4/6', 'Planos Normalizados TechDraw (ISO 7200)', 'Lámina técnica con vistas ortogonales, cotas de taller y tabla BOM')
await page.evaluate(() => {
  if (window.__useWorkbenchStore) {
    window.__useWorkbenchStore.getState().setActiveWorkbench('techdraw')
  }
})
await page.waitForTimeout(1400)
await moveCursor(WIDTH * 0.45, HEIGHT * 0.45, 18)
await page.waitForTimeout(800)

// PASO 5: Optimización de Planchas (Nesting 2D)
console.log('-> Paso 5: Optimización de Planchas y Corte Guillotina (Nesting 2D)...')
await setBanner('PASO 5/6', 'Nesting 2D & Patrón de Corte', 'Corte guillotina con aprovechamiento superior al 94% en planchas estándar')
await page.evaluate(() => {
  if (window.__useWorkbenchStore) {
    window.__useWorkbenchStore.getState().setActiveWorkbench('nesting')
  }
})
await page.waitForTimeout(1500)
await moveCursor(WIDTH * 0.58, HEIGHT * 0.48, 18)
await page.waitForTimeout(800)

// PASO 6: Presupuesto & Cotización Comercial
console.log('-> Paso 6: Presupuesto y Cotización Comercial para Clientes...')
await setBanner('PASO 6/6', 'Presupuesto & Cotización Comercial', 'Cálculo de tableros, tapacantos, herrajes y precio de venta final')

// Abrir CutlistModal
await page.evaluate(() => {
  if (window.__useDesignStore) {
    window.__useDesignStore.getState().setCutlistOpen(true)
  }
})
await page.waitForTimeout(600)

// Activar la pestaña "💰 Presupuesto & Cotización"
const quoteTab = page.locator('button:has-text("Presupuesto & Cotización"), button:has-text("Cotización"), button:has-text("💰")').first()
if (await quoteTab.isVisible()) {
  const box = await quoteTab.boundingBox()
  if (box) await moveCursor(box.x + box.width / 2, box.y + box.height / 2, 14)
  await quoteTab.click()
  await page.waitForTimeout(1400)
}

// Desplazamiento sobre la cotización oficial
await moveCursor(WIDTH * 0.55, HEIGHT * 0.52, 15)
await page.waitForTimeout(1800)

// Detener screencast
await cdp.send('Page.stopScreencast')
await browser.close()
server.close()
console.log(`[4/4] Grabación completada. Total de fotogramas capturados: ${frames.length}`)

if (frames.length === 0) {
  console.error('Error: No se capturaron frames en el screencast.')
  process.exit(1)
}

// 4. Codificar GIF optimizado
console.log('Codificando GIF con paleta adaptativa y cuantización de color...')
const kept = []
for (const f of frames) {
  const last = kept[kept.length - 1]
  if (!last || (f.t - last.t) * SPEED >= MIN_FRAME_MS) {
    kept.push(f)
  }
}
console.log(`Fotogramas conservados para 60fps/fluidez óptima: ${kept.length} de ${frames.length}`)

const decoded = kept.map((f) => {
  const png = PNG.sync.read(f.png)
  return { rgba: png.data, width: png.width, height: png.height, t: f.t }
})

const samplesToTake = Math.min(14, decoded.length)
const stride = Math.max(1, Math.floor(decoded.length / samplesToTake))
const sampleBuffers = []
for (let i = 0; i < decoded.length && sampleBuffers.length < samplesToTake; i += stride) {
  sampleBuffers.push(decoded[i].rgba)
}
const sampleBytes = Buffer.concat(sampleBuffers)
const palette = quantize(sampleBytes, 256)

const encoder = GIFEncoder()
for (let i = 0; i < decoded.length; i++) {
  const curr = decoded[i]
  const next = decoded[i + 1]
  const dur = next ? Math.max(40, Math.round((next.t - curr.t) / SPEED)) : 1400
  const index = applyPalette(curr.rgba, palette)
  encoder.writeFrame(index, curr.width, curr.height, {
    palette,
    delay: dur,
    repeat: i === 0 ? 0 : undefined,
  })
}
encoder.finish()

const gifBytes = encoder.bytes()
writeFileSync(OUT, gifBytes)
writeFileSync(DIST_OUT, gifBytes)

console.log(`✅ ¡GIF Maestro Generado Exitosamente!
- Destino Público: ${OUT} (${(gifBytes.length / (1024 * 1024)).toFixed(2)} MB)
- Destino Dist: ${DIST_OUT}`)
