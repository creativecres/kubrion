import fs from 'fs'
const svg = fs.readFileSync('public/logo-clean.svg', 'utf8')
const matches = [...svg.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/gi)]

matches.forEach((m, idx) => {
  const d = m[1]
  const nums = d.match(/-?[\d.]+/g).map(Number)
  const xs = []
  const ys = []
  for (let i = 0; i < nums.length - 1; i += 2) {
    xs.push(nums[i])
    ys.push(nums[i+1])
  }
  const minX = Math.min(...xs), maxX = Math.max(...xs)
  const minY = Math.min(...ys), maxY = Math.max(...ys)
  console.log(`Path ${idx}: X=[${minX.toFixed(0)}, ${maxX.toFixed(0)}] (${(maxX-minX).toFixed(0)}), Y=[${minY.toFixed(0)}, ${maxY.toFixed(0)}] (${(maxY-minY).toFixed(0)})`)
})

