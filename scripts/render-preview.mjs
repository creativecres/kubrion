import { chromium } from 'playwright-core'
import fs from 'fs'

async function run() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const browser = await chromium.launch({ executablePath: chromePath, headless: true })
  const svg = fs.readFileSync('public/logo-clean.svg', 'utf8')
  
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } })
  await page.setContent(`<!DOCTYPE html><html><body style="margin:0;background:#f3f4f6;display:flex;align-items:center;justify-content:center;height:100vh;">
    <div style="width:400px;height:400px;">${svg}</div>
  </body></html>`)
  await page.screenshot({ path: 'scripts/preview-light.png' })

  await browser.close()
  console.log('Saved preview-light.png')
}
run().catch(console.error)

