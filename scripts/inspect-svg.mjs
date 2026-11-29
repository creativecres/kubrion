import fs from 'fs'
const svg = fs.readFileSync('public/logo.svg', 'utf8')
const fills = new Set([...svg.matchAll(/fill="([^"]+)"/gi)].map(m => m[1]))
const strokes = new Set([...svg.matchAll(/stroke="([^"]+)"/gi)].map(m => m[1]))
console.log('Fills:', [...fills])
console.log('Strokes:', [...strokes])
console.log('Length:', svg.length)
// Check if there are paths without fill
const pathCount = (svg.match(/<path/gi) || []).length
console.log('Paths count:', pathCount)

