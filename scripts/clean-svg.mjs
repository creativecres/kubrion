import fs from 'fs'
const svg = fs.readFileSync('public/logo.svg', 'utf8')
// Strip metadata
const cleanSvg = svg.replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
console.log('Clean SVG length:', cleanSvg.length)
// Check root attributes
const rootMatch = cleanSvg.match(/<svg\b([^>]*)>/i)
console.log('Root attributes:', rootMatch ? rootMatch[1] : 'none')
fs.writeFileSync('public/logo-clean.svg', cleanSvg)

