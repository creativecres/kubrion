import { chromium } from 'playwright-core'

async function run() {
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  const browser = await chromium.launch({ executablePath: chromePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' })
  await page.waitForTimeout(2000)
  
  // Hero screenshot
  await page.screenshot({ path: 'scripts/landing-hero.png' })
  console.log('Saved landing-hero.png')

  // Full page screenshot
  await page.screenshot({ path: 'scripts/landing-full.png', fullPage: true })
  console.log('Saved landing-full.png')

  await browser.close()
}

run().catch(console.error)

