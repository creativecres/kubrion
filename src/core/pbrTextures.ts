import * as THREE from 'three'
import type { PbrMaterialConfig } from '../types/cad'

// Caché de texturas Three.js para evitar recrear texturas en cada render
const textureCache = new Map<string, THREE.Texture>()

/**
 * Generador procedural de vetas de madera orgánica de alta resolución (512x512)
 * Crea anillos de crecimiento, nudos suaves y micro-fibras realistas estilo Poliigon
 */
export function generateProceduralWoodTexture(
  primaryColor: string,
  secondaryColor: string,
  grainDensity = 1.0
): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // 1. Capa base de fondo
  ctx.fillStyle = primaryColor
  ctx.fillRect(0, 0, 512, 512)

  // 2. Fibras continuas longitudinales con curvatura natural
  ctx.fillStyle = secondaryColor
  for (let y = 0; y < 512; y += 2) {
    const freq = 0.025 * grainDensity
    const offset = Math.sin(y * freq) * 12 + Math.cos(y * freq * 0.5) * 8
    const alpha = 0.08 + Math.sin(y * 0.1) * 0.05
    ctx.globalAlpha = Math.max(0.03, alpha)
    ctx.fillRect(0, (y + offset + 512) % 512, 512, 1.8)
  }

  // 3. Anillos de crecimiento y vetas marcadas
  ctx.globalAlpha = 0.15
  for (let i = 0; i < 24; i++) {
    const yCenter = (i * 22) % 512
    ctx.beginPath()
    ctx.moveTo(0, yCenter)
    for (let x = 0; x <= 512; x += 16) {
      const dy = Math.sin(x * 0.02 + i) * 6 + Math.cos(x * 0.008 + i * 2) * 14
      ctx.lineTo(x, yCenter + dy)
    }
    ctx.lineWidth = 1.5 + (i % 3) * 0.8
    ctx.strokeStyle = secondaryColor
    ctx.stroke()
  }

  // 4. Nudos suaves y variaciones de densidad
  ctx.globalAlpha = 0.12
  for (let k = 0; k < 4; k++) {
    const kx = 80 + (k * 130) % 400
    const ky = 60 + (k * 150) % 420
    const grad = ctx.createRadialGradient(kx, ky, 2, kx, ky, 35)
    grad.addColorStop(0, secondaryColor)
    grad.addColorStop(0.6, primaryColor)
    grad.addColorStop(1, 'transparent')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.ellipse(kx, ky, 35, 18, Math.PI / 12, 0, Math.PI * 2)
    ctx.fill()
  }

  return canvas.toDataURL('image/png')
}

/**
 * Generador procedural de aluminio / metal cepillado industrial (direccional)
 */
export function generateBrushedMetalTexture(baseColor = '#cbd5e1', scratchColor = '#475569'): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 512, 512)

  // Estrías finas continuas de mecanizado CNC
  ctx.fillStyle = scratchColor
  for (let x = 0; x < 512; x += 1.2) {
    const alpha = 0.03 + (Math.sin(x * 2.5) * 0.5 + 0.5) * 0.12
    ctx.globalAlpha = alpha
    ctx.fillRect(x, 0, 1, 512)
  }

  // Reflejos longitudinales sutiles
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 8; i++) {
    ctx.globalAlpha = 0.06
    const xPos = 40 + i * 60
    ctx.fillRect(xPos, 0, 15, 512)
  }

  return canvas.toDataURL('image/png')
}

/**
 * Generador procedural de fibra de carbono 3K (patrón 2x2 Twill)
 */
export function generateCarbonFiberTexture(): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = '#111315'
  ctx.fillRect(0, 0, 128, 128)

  // Bloques del trenzado 2x2
  const blockSize = 32
  for (let bx = 0; bx < 128; bx += blockSize) {
    for (let by = 0; by < 128; by += blockSize) {
      const isHoriz = ((bx / blockSize) + (by / blockSize)) % 2 === 0
      ctx.fillStyle = isHoriz ? '#1e2226' : '#272c32'
      ctx.fillRect(bx, by, blockSize, blockSize)

      // Microfibras individuales dentro del haz
      ctx.fillStyle = '#3a4149'
      ctx.globalAlpha = 0.35
      if (isHoriz) {
        for (let y = by + 2; y < by + blockSize; y += 4) {
          ctx.fillRect(bx, y, blockSize, 1.5)
        }
      } else {
        for (let x = bx + 2; x < bx + blockSize; x += 4) {
          ctx.fillRect(x, by, 1.5, blockSize)
        }
      }
      ctx.globalAlpha = 1.0
    }
  }

  return canvas.toDataURL('image/png')
}

/**
 * Generador procedural de mármol blanco Carrara con vetas grises
 */
export function generateMarbleTexture(): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Base blanco perla
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, 512, 512)

  // Vetas sinuosas de mármol
  const veinColors = ['#cbd5e1', '#94a3b8', '#64748b']
  veinColors.forEach((color, vIdx) => {
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.25 - vIdx * 0.06
    ctx.lineWidth = 3 - vIdx * 0.8
    ctx.beginPath()

    let curY = 40 + vIdx * 140
    ctx.moveTo(0, curY)
    for (let x = 0; x <= 512; x += 20) {
      curY += Math.sin(x * 0.03 + vIdx) * 15 + (Math.random() - 0.5) * 8
      ctx.lineTo(x, curY)
    }
    ctx.stroke()
  })

  return canvas.toDataURL('image/png')
}

/**
 * Generador de Normal Map de relieve suave (madera/metal)
 */
export function generateGenericNormalMap(type: 'wood' | 'metal' | 'fine'): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Fondo neutro tangent-space normal (R=128, G=128, B=255) -> #8080ff
  ctx.fillStyle = '#8080ff'
  ctx.fillRect(0, 0, 256, 256)

  if (type === 'wood') {
    // Vetas horizontales con gradientes de normales
    for (let y = 0; y < 256; y += 3) {
      const isBump = Math.sin(y * 0.15) > 0.3
      if (isBump) {
        ctx.fillStyle = '#8578fa' // Leve desviación normal X/Y
        ctx.fillRect(0, y, 256, 1.5)
      }
    }
  } else if (type === 'metal') {
    // Rayas verticales finas de cepillado
    for (let x = 0; x < 256; x += 2) {
      if (Math.sin(x * 0.8) > 0.4) {
        ctx.fillStyle = '#7a85fa'
        ctx.fillRect(x, 0, 1, 256)
      }
    }
  }

  return canvas.toDataURL('image/png')
}

// Inicialización diferida de texturas preinstaladas para arranque ultrarrápido
let cachedWoodOak: string | null = null
let cachedWoodWalnut: string | null = null
let cachedWoodPine: string | null = null
let cachedBrushedAlum: string | null = null
let cachedCarbonFiber: string | null = null
let cachedMarble: string | null = null
let cachedWoodNormal: string | null = null
let cachedMetalNormal: string | null = null

// Catálogo Comercial: Egger & Finsa
let cachedHalifaxNatural: string | null = null
let cachedHalifaxTobacco: string | null = null
let cachedHalifaxWhite: string | null = null
let cachedHamiltonOak: string | null = null
let cachedLinoCancun: string | null = null
let cachedChicagoConcrete: string | null = null
let cachedSuperMattWhite: string | null = null
let cachedSuperMattBlack: string | null = null
let cachedSuperMattAnthracite: string | null = null
let cachedSuperMattSage: string | null = null
let cachedFinsaAurora: string | null = null
let cachedFinsaOlmo: string | null = null

/**
 * Generador procedural de Roble Halifax ST37 Feelwood (Egger)
 * Reproduce grietas profundas características, nudos rústicos y poros sincronizados
 */
export function generateHalifaxOakTexture(tone: 'natural' | 'tobacco' | 'white' = 'natural'): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  let base = '#d7b894'
  let grain = '#8f6239'
  let crack = '#3b2210'

  if (tone === 'tobacco') {
    base = '#4a3325'
    grain = '#2b1b11'
    crack = '#150c07'
  } else if (tone === 'white') {
    base = '#ebe5dc'
    grain = '#beb4a3'
    crack = '#706456'
  }

  // 1. Capa base
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)

  // 2. Vetas longitudinales pronunciadas ST37
  ctx.fillStyle = grain
  for (let y = 0; y < 512; y += 2) {
    const freq = 0.03
    const offset = Math.sin(y * freq) * 14 + Math.cos(y * freq * 0.4) * 10
    ctx.globalAlpha = 0.12 + Math.sin(y * 0.15) * 0.08
    ctx.fillRect(0, (y + offset + 512) % 512, 512, 2.2)
  }

  // 3. Grietas profundas del Roble Halifax ST37
  ctx.strokeStyle = crack
  ctx.fillStyle = crack
  ctx.globalAlpha = 0.82
  const fissures = [
    { startX: 60, startY: 80, length: 110, angle: 0.08 },
    { startX: 320, startY: 280, length: 140, angle: -0.05 },
    { startX: 180, startY: 420, length: 70, angle: 0.1 },
  ]
  fissures.forEach((f) => {
    ctx.beginPath()
    ctx.lineWidth = 2.4
    let x = f.startX
    let y = f.startY
    ctx.moveTo(x, y)
    for (let l = 0; l < f.length; l += 8) {
      x += 8 + (Math.random() - 0.5) * 2
      y += 8 * f.angle + (Math.random() - 0.5) * 3
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  })

  // 4. Nudos oscuros de poro rústico
  ctx.globalAlpha = 0.65
  for (const n of [{ x: 140, y: 190 }, { x: 380, y: 390 }]) {
    const rad = ctx.createRadialGradient(n.x, n.y, 2, n.x, n.y, 22)
    rad.addColorStop(0, crack)
    rad.addColorStop(0.5, grain)
    rad.addColorStop(1, 'transparent')
    ctx.fillStyle = rad
    ctx.beginPath()
    ctx.ellipse(n.x, n.y, 24, 12, Math.PI / 16, 0, Math.PI * 2)
    ctx.fill()
  }

  return canvas.toDataURL('image/png')
}

/**
 * Generador procedural de Lino Cancún (Finsa) / Textura Textil
 * Trama ortogonal cruzada para interiores de armarios y cajoneras
 */
export function generateLinoCancunTexture(baseColor = '#d9d3cb', threadColor = '#b5aba0'): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, 256, 256)

  ctx.fillStyle = threadColor
  for (let x = 0; x < 256; x += 3) {
    ctx.globalAlpha = 0.18 + (x % 6 === 0 ? 0.12 : 0)
    ctx.fillRect(x, 0, 1.2, 256)
  }
  for (let y = 0; y < 256; y += 3) {
    ctx.globalAlpha = 0.18 + (y % 6 === 0 ? 0.12 : 0)
    ctx.fillRect(0, y, 256, 1.2)
  }

  return canvas.toDataURL('image/png')
}

/**
 * Generador procedural de Hormigón Chicago ST9 (Egger F186)
 */
export function generateChicagoConcreteTexture(): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = '#b8bcc2'
  ctx.fillRect(0, 0, 512, 512)

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const s = Math.random() * 2.5 + 0.8
    ctx.fillStyle = Math.random() > 0.5 ? '#8f949c' : '#d2d6dc'
    ctx.globalAlpha = Math.random() * 0.25 + 0.05
    ctx.fillRect(x, y, s, s)
  }

  ctx.fillStyle = '#7a7f88'
  ctx.globalAlpha = 0.08
  for (let i = 0; i < 4; i++) {
    const yPos = 80 + i * 120
    ctx.fillRect(0, yPos, 512, 45)
  }

  return canvas.toDataURL('image/png')
}

/**
 * Generador procedural de Supermate Seda Anti-Huellas (Egger PerfectSense / Finsa Studio)
 */
export function generateSuperMattSilkTexture(baseHex: string): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 256)

  ctx.fillStyle = '#ffffff'
  ctx.globalAlpha = 0.035
  for (let i = 0; i < 1000; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    ctx.fillRect(x, y, 1, 1)
  }

  ctx.fillStyle = '#000000'
  ctx.globalAlpha = 0.035
  for (let i = 0; i < 1000; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    ctx.fillRect(x, y, 1, 1)
  }

  return canvas.toDataURL('image/png')
}

// Helpers de caché diferidos
function getHalifaxNaturalTexture(): string {
  if (!cachedHalifaxNatural) cachedHalifaxNatural = generateHalifaxOakTexture('natural')
  return cachedHalifaxNatural
}

function getHalifaxTobaccoTexture(): string {
  if (!cachedHalifaxTobacco) cachedHalifaxTobacco = generateHalifaxOakTexture('tobacco')
  return cachedHalifaxTobacco
}

function getHamiltonOakTexture(): string {
  if (!cachedHamiltonOak) cachedHamiltonOak = generateProceduralWoodTexture('#cf9d69', '#8a5c2d', 1.2)
  return cachedHamiltonOak
}

function getLinoCancunTex(): string {
  if (!cachedLinoCancun) cachedLinoCancun = generateLinoCancunTexture()
  return cachedLinoCancun
}

function getChicagoConcreteTex(): string {
  if (!cachedChicagoConcrete) cachedChicagoConcrete = generateChicagoConcreteTexture()
  return cachedChicagoConcrete
}

function getSuperMattWhiteTex(): string {
  if (!cachedSuperMattWhite) cachedSuperMattWhite = generateSuperMattSilkTexture('#f8fafc')
  return cachedSuperMattWhite
}

function getSuperMattBlackTex(): string {
  if (!cachedSuperMattBlack) cachedSuperMattBlack = generateSuperMattSilkTexture('#0f172a')
  return cachedSuperMattBlack
}

function getSuperMattAnthraciteTex(): string {
  if (!cachedSuperMattAnthracite) cachedSuperMattAnthracite = generateSuperMattSilkTexture('#272b34')
  return cachedSuperMattAnthracite
}

function getSuperMattSageTex(): string {
  if (!cachedSuperMattSage) cachedSuperMattSage = generateSuperMattSilkTexture('#63786d')
  return cachedSuperMattSage
}

function getFinsaAuroraTex(): string {
  if (!cachedFinsaAurora) cachedFinsaAurora = generateProceduralWoodTexture('#ddc7a3', '#a78b66', 1.0)
  return cachedFinsaAurora
}

function getFinsaOlmoTex(): string {
  if (!cachedFinsaOlmo) cachedFinsaOlmo = generateProceduralWoodTexture('#c9b99f', '#7e6c56', 0.8)
  return cachedFinsaOlmo
}

export interface CommercialMelamineItem {
  id: string
  brand: 'Egger' | 'Finsa' | 'Kronospan'
  code: string
  name: string
  category: 'maderas' | 'unicolores' | 'piedras' | 'textiles'
  finish: string
  color: string
  roughness: number
  metalness: number
  tileX: number
  tileY: number
  description: string
  getTexture: () => string
  getNormal?: () => string
}

/**
 * Catálogo Oficial de Melaminas Comerciales Reales (Egger & Finsa)
 */
export const COMMERCIAL_MELAMINE_CATALOG: CommercialMelamineItem[] = [
  // ─── EGGER ───
  {
    id: 'egger_h1180_st37',
    brand: 'Egger',
    code: 'H1180 ST37',
    name: 'Roble Halifax Natural',
    category: 'maderas',
    finish: 'Feelwood Rift Poro Sincronizado',
    color: '#d4b38d',
    roughness: 0.58,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    description: 'Roble rústico auténtico con nudos y grietas marcadas de poro sincronizado. El decor estrella de Egger.',
    getTexture: getHalifaxNaturalTexture,
    getNormal: getWoodNormal,
  },
  {
    id: 'egger_h1181_st37',
    brand: 'Egger',
    code: 'H1181 ST37',
    name: 'Roble Halifax Tabaco',
    category: 'maderas',
    finish: 'Feelwood Rift Oscuro',
    color: '#4a3325',
    roughness: 0.55,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    description: 'Roble tostado oscuro de alta gama para cocinas modernas y frentes sofisticados.',
    getTexture: getHalifaxTobaccoTexture,
    getNormal: getWoodNormal,
  },
  {
    id: 'egger_h3303_st10',
    brand: 'Egger',
    code: 'H3303 ST10',
    name: 'Roble Hamilton Natural',
    category: 'maderas',
    finish: 'Omnipore Natural',
    color: '#cfa270',
    roughness: 0.52,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    description: 'Roble clásico cálido atemporal de veta uniforme y equilibrada.',
    getTexture: getHamiltonOakTexture,
    getNormal: getWoodNormal,
  },
  {
    id: 'egger_h3734_st9',
    brand: 'Egger',
    code: 'H3734 ST9',
    name: 'Nogal Dijon Natural',
    category: 'maderas',
    finish: 'Smoothtouch Matt',
    color: '#5c3a21',
    roughness: 0.48,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    description: 'Nogal italiano elegante con vetas sinuosas y tono cálido refinado.',
    getTexture: getWalnutTexture,
    getNormal: getWoodNormal,
  },
  {
    id: 'egger_w1000_st9',
    brand: 'Egger',
    code: 'W1000 ST9',
    name: 'Blanco Polar Premium',
    category: 'unicolores',
    finish: 'Smoothtouch Anti-Huellas',
    color: '#f8fafc',
    roughness: 0.78,
    metalness: 0.01,
    tileX: 1,
    tileY: 1,
    description: 'Blanco puro sedoso de opacidad absoluta para cascos e interiores limpios.',
    getTexture: getSuperMattWhiteTex,
  },
  {
    id: 'egger_u999_st9',
    brand: 'Egger',
    code: 'U999 ST9',
    name: 'Negro Profundo Sombra',
    category: 'unicolores',
    finish: 'Smoothtouch Mate',
    color: '#0f172a',
    roughness: 0.80,
    metalness: 0.02,
    tileX: 1,
    tileY: 1,
    description: 'Negro carbón mate profundo que resalta contrastes y golas integradas.',
    getTexture: getSuperMattBlackTex,
  },
  {
    id: 'egger_u708_st9',
    brand: 'Egger',
    code: 'U708 ST9',
    name: 'Gris Claro Escandinavo',
    category: 'unicolores',
    finish: 'Smoothtouch Seda',
    color: '#cbd5e1',
    roughness: 0.76,
    metalness: 0.01,
    tileX: 1,
    tileY: 1,
    description: 'Gris neutro suave ideal para combinar con maderas claras.',
    getTexture: getSuperMattWhiteTex,
  },
  {
    id: 'egger_u963_st9',
    brand: 'Egger',
    code: 'U963 ST9',
    name: 'Gris Antracita Diamante',
    category: 'unicolores',
    finish: 'Smoothtouch Matt',
    color: '#272b34',
    roughness: 0.74,
    metalness: 0.02,
    tileX: 1,
    tileY: 1,
    description: 'Gris antracita elegante muy demandado en frentes de cocina e islas.',
    getTexture: getSuperMattAnthraciteTex,
  },
  {
    id: 'egger_f186_st9',
    brand: 'Egger',
    code: 'F186 ST9',
    name: 'Hormigón Chicago Gris Claro',
    category: 'piedras',
    finish: 'Smoothtouch Mineral',
    color: '#b8bcc2',
    roughness: 0.82,
    metalness: 0.04,
    tileX: 2,
    tileY: 2,
    description: 'Superficie mineral de microcemento industrial para encimeras y frontales.',
    getTexture: getChicagoConcreteTex,
  },

  // ─── FINSA ───
  {
    id: 'finsa_77v_aurora',
    brand: 'Finsa',
    code: 'Finsa 77V',
    name: 'Roble Aurora (Gama Studio)',
    category: 'maderas',
    finish: 'Studio Poro Madera',
    color: '#ddc7a3',
    roughness: 0.56,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    description: 'Madera nórdica clara con matices arena y poro natural de gran calidez.',
    getTexture: getFinsaAuroraTex,
    getNormal: getWoodNormal,
  },
  {
    id: 'finsa_81v_olmo_sabi',
    brand: 'Finsa',
    code: 'Finsa 81V',
    name: 'Olmo Sabi (Gama Studio)',
    category: 'maderas',
    finish: 'Studio Veta Sutil',
    color: '#c9b99f',
    roughness: 0.50,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    description: 'Inspiración oriental zen con veta fluida y tonalidad gris-tostada.',
    getTexture: getFinsaOlmoTex,
    getNormal: getWoodNormal,
  },
  {
    id: 'finsa_06b_lino_cancun',
    brand: 'Finsa',
    code: 'Finsa 06B',
    name: 'Lino Cancún (Interior Armario)',
    category: 'textiles',
    finish: 'Textil Tramado Bidireccional',
    color: '#d9d3cb',
    roughness: 0.85,
    metalness: 0.01,
    tileX: 4,
    tileY: 4,
    description: 'Textura textil de lino tramado imprescindible para interiores de ropero y cajones.',
    getTexture: getLinoCancunTex,
  },
  {
    id: 'finsa_271a_gris_gu',
    brand: 'Finsa',
    code: 'Finsa 271A',
    name: 'Gris Gu (Gama Duo)',
    category: 'unicolores',
    finish: 'Supermate Soft',
    color: '#94a3b8',
    roughness: 0.82,
    metalness: 0.01,
    tileX: 1,
    tileY: 1,
    description: 'Gris mineral contemporáneo de tacto sedoso y cero reflejos.',
    getTexture: getSuperMattWhiteTex,
  },
  {
    id: 'finsa_282a_verde_salvia',
    brand: 'Finsa',
    code: 'Finsa 282A',
    name: 'Verde Salvia Botánico',
    category: 'unicolores',
    finish: 'Supermate Soft',
    color: '#63786d',
    roughness: 0.82,
    metalness: 0.01,
    tileX: 1,
    tileY: 1,
    description: 'Verde salvia tendencia para cocinas de autor y ambientes mediterráneos.',
    getTexture: getSuperMattSageTex,
  },
]

/**
 * Convierte un elemento de melamina comercial en una configuración PbrMaterialConfig lista para aplicar
 */
export function commercialToPbrConfig(item: CommercialMelamineItem): PbrMaterialConfig {
  return {
    id: item.id,
    name: `${item.brand} ${item.code} ${item.name}`,
    color: item.color,
    roughness: item.roughness,
    metalness: item.metalness,
    tileX: item.tileX,
    tileY: item.tileY,
    mapUrl: typeof window !== 'undefined' ? item.getTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' && item.getNormal ? item.getNormal() : undefined,
  }
}

function getOakTexture(): string {
  if (!cachedWoodOak) cachedWoodOak = generateProceduralWoodTexture('#d4a373', '#8b5a2b', 1.1)
  return cachedWoodOak
}

function getWalnutTexture(): string {
  if (!cachedWoodWalnut) cachedWoodWalnut = generateProceduralWoodTexture('#5c3a21', '#2d180a', 0.9)
  return cachedWoodWalnut
}

function getPineTexture(): string {
  if (!cachedWoodPine) cachedWoodPine = generateProceduralWoodTexture('#f0cf9e', '#b88950', 1.4)
  return cachedWoodPine
}

function getAlumTexture(): string {
  if (!cachedBrushedAlum) cachedBrushedAlum = generateBrushedMetalTexture('#cbd5e1', '#64748b')
  return cachedBrushedAlum
}

function getCarbonTexture(): string {
  if (!cachedCarbonFiber) cachedCarbonFiber = generateCarbonFiberTexture()
  return cachedCarbonFiber
}

function getMarbleTexture(): string {
  if (!cachedMarble) cachedMarble = generateMarbleTexture()
  return cachedMarble
}

function getWoodNormal(): string {
  if (!cachedWoodNormal) cachedWoodNormal = generateGenericNormalMap('wood')
  return cachedWoodNormal
}

function getMetalNormal(): string {
  if (!cachedMetalNormal) cachedMetalNormal = generateGenericNormalMap('metal')
  return cachedMetalNormal
}

/**
 * Catálogo canónico de Presets PBR de Kubrion (con mapas reales de textura y normales)
 */
export const PBR_MATERIAL_PRESETS: PbrMaterialConfig[] = [
  ...COMMERCIAL_MELAMINE_CATALOG.map((m) => commercialToPbrConfig(m)),
  {
    name: 'Roble Natural (Poliigon)',
    color: '#ffffff',
    roughness: 0.6,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    mapUrl: typeof window !== 'undefined' ? getOakTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' ? getWoodNormal() : undefined,
  },
  {
    name: 'Nogal Americano Oscuro',
    color: '#ffffff',
    roughness: 0.52,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    mapUrl: typeof window !== 'undefined' ? getWalnutTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' ? getWoodNormal() : undefined,
  },
  {
    name: 'Pino Nórdico Claro',
    color: '#ffffff',
    roughness: 0.65,
    metalness: 0.02,
    tileX: 3,
    tileY: 3,
    mapUrl: typeof window !== 'undefined' ? getPineTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' ? getWoodNormal() : undefined,
  },
  {
    name: 'Aluminio Cepillado (Motor/CNC)',
    color: '#ffffff',
    roughness: 0.28,
    metalness: 0.92,
    tileX: 4,
    tileY: 4,
    mapUrl: typeof window !== 'undefined' ? getAlumTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' ? getMetalNormal() : undefined,
  },
  {
    name: 'Acero Inoxidable Pulido',
    color: '#ffffff',
    roughness: 0.12,
    metalness: 0.96,
    tileX: 2,
    tileY: 2,
    mapUrl: typeof window !== 'undefined' ? getAlumTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' ? getMetalNormal() : undefined,
  },
  {
    name: 'Fibra de Carbono 3K (Cuadro Bici)',
    color: '#ffffff',
    roughness: 0.35,
    metalness: 0.45,
    tileX: 8,
    tileY: 8,
    mapUrl: typeof window !== 'undefined' ? getCarbonTexture() : undefined,
  },
  {
    name: 'Mármol Blanco Carrara',
    color: '#ffffff',
    roughness: 0.16,
    metalness: 0.05,
    tileX: 2,
    tileY: 2,
    mapUrl: typeof window !== 'undefined' ? getMarbleTexture() : undefined,
  },
  {
    name: 'Cobre Pulido (Brida/Tubería)',
    color: '#c2785c',
    roughness: 0.22,
    metalness: 0.9,
    tileX: 2,
    tileY: 2,
    mapUrl: typeof window !== 'undefined' ? getAlumTexture() : undefined,
    normalMapUrl: typeof window !== 'undefined' ? getMetalNormal() : undefined,
  },
  {
    name: 'Melamina Grafito Mate',
    color: '#1e293b',
    roughness: 0.72,
    metalness: 0.05,
    tileX: 1,
    tileY: 1,
  },
]

/**
 * Obtiene o crea una textura Three.js a partir de una URL o DataURL
 * Configura correctamente RepeatWrapping y filtros mipmap para alta definición
 */
export function getOrCreateThreeTexture(mapUrl: string, tileX = 1, tileY = 1): THREE.Texture | null {
  if (!mapUrl) return null
  const cacheKey = `${mapUrl.slice(0, 60)}_${tileX}_${tileY}`
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!
  }

  const loader = new THREE.TextureLoader()
  const texture = loader.load(
    mapUrl,
    (tex) => {
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(tileX, tileY)
      tex.needsUpdate = true
    },
    undefined,
    (err) => {
      console.warn('Three.js TextureLoader:', err)
    }
  )

  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(tileX, tileY)
  textureCache.set(cacheKey, texture)
  return texture
}
