import fs from 'fs'
const svg = fs.readFileSync('public/logo-clean.svg', 'utf8')
const matches = [...svg.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/gi)]
console.log('Total paths found:', matches.length)
matches.forEach((m, idx) => {
  console.log(`Path ${idx}: length=${m[1].length}, snippet=${m[1].substring(0, 50)}`)
})

