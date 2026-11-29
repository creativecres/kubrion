import type { CadCabinet, CabinetPanel } from '../types/cad'

export interface PlacedPart {
  panelId: string
  name: string
  cabinetName: string
  partType: string
  x: number
  y: number
  w: number
  h: number
  partLength: number
  partWidth: number
  thickness: number
  color: string
  rotated: boolean
}

export interface NestingSheet {
  sheetIndex: number
  sheetWidth: number
  sheetHeight: number
  placements: PlacedPart[]
  usedAreaM2: number
  sheetAreaM2: number
  efficiencyPercent: number
  wastePercent: number
  cutsLengthMeters: number
  isScrap?: boolean
  scrapName?: string
}

export interface CustomScrap {
  id: string
  name: string
  length: number // mm
  width: number  // mm
  thickness?: number // mm
}

export interface NestingOptions {
  sheetWidth?: number    // mm (ej: 2440)
  sheetHeight?: number   // mm (ej: 1220)
  kerf?: number          // mm (espesor disco de corte, ej: 3.2)
  margin?: number        // mm (margen perimetral de limpieza, ej: 10)
  respectGrain?: boolean // respetar veta de madera
  thicknessFilter?: number // filtrar por grosor (ej. 18 o 6)
  customScraps?: CustomScrap[] // retales que se deben aprovechar primero
  stockAvailable?: number // láminas en stock disponibles
}

export interface NestingResult {
  sheets: NestingSheet[]
  totalSheets: number
  totalParts: number
  totalUsedAreaM2: number
  totalSheetAreaM2: number
  overallEfficiencyPercent: number
  unplacedParts: { name: string; reason: string }[]
  // Control de Stock
  stockAvailable: number
  stockBalance: number // stockAvailable - láminas nuevas consumidas
  stockStatus: 'sufficient' | 'shortage'
  shortageCount: number
  surplusCount: number
}

interface FreeRect {
  x: number
  y: number
  w: number
  h: number
}

interface PartToPack {
  panelId: string
  name: string
  cabinetName: string
  partType: string
  length: number // mm
  width: number  // mm
  thickness: number
  color: string
}

export interface ProjectMaterialGroup {
  id: string
  name: string
  thickness: number
  partCount: number
  icon: string
}

/**
 * Detecta y agrupa automáticamente los materiales / grosores de los muebles en el diseño.
 */
export function detectMaterialGroups(cabinets: CadCabinet[]): ProjectMaterialGroup[] {
  const map = new Map<number, { count: number; name: string }>()
  cabinets.forEach((cab) => {
    cab.panels.forEach((p) => {
      if (p.partType === 'barra_perchero' || p.partType === 'herraje') return
      const t = p.thickness || 18
      const existing = map.get(t) || {
        count: 0,
        name:
          t === 6
            ? 'MDF Traseras (6mm)'
            : t === 18
              ? 'Melamina / Tablero (18mm)'
              : t >= 25
                ? `Madera Maciza (${t}mm)`
                : `Tablero (${t}mm)`,
      }
      existing.count++
      map.set(t, existing)
    })
  })

  // Si no hay piezas, retornar por defecto Melamina 18mm y MDF 6mm
  if (map.size === 0) {
    return [
      { id: 'mat_18mm', name: 'Melamina / Tablero (18mm)', thickness: 18, partCount: 0, icon: '🪵' },
      { id: 'mat_6mm', name: 'MDF Traseras (6mm)', thickness: 6, partCount: 0, icon: '📄' },
    ]
  }

  return Array.from(map.entries())
    .map(([t, info]) => ({
      id: `mat_${t}mm`,
      thickness: t,
      name: info.name,
      partCount: info.count,
      icon: t <= 6 ? '📄' : t >= 25 ? '🌲' : '🪵',
    }))
    .sort((a, b) => b.thickness - a.thickness)
}

/**
 * Conversor de medidas de carpintería tradicional de madera maciza a milímetros.
 * - 1 vara = 836 mm (estándar carpintería en Centroamérica y Latinoamérica)
 * - 1 pie = 304.8 mm
 * - 1 pulgada = 25.4 mm
 */
export function convertWoodUnitsToMm(lengthVaras: number, widthInches: number, thicknessInches: number) {
  return {
    lengthMm: Math.round(lengthVaras * 836),
    widthMm: Math.round(widthInches * 25.4 * 10) / 10,
    thicknessMm: Math.round(thicknessInches * 25.4 * 10) / 10,
  }
}

/**
 * Conversor de pies a milímetros.
 */
export function convertFeetToMm(feet: number): number {
  return Math.round(feet * 304.8)
}

/**
 * Motor de Optimización de Corte 2D (Guillotine Nesting Engine con Gestión de Stock)
 * Diseñado para sierras escuadradoras, seccionadoras y fresado CNC.
 * Genera planos de corte limpios respetando el corte de disco continuo (Guillotina)
 * y aprovecha retales antes de cortar láminas completas de stock.
 */
export function computeNesting(
  cabinets: CadCabinet[],
  options: NestingOptions = {}
): NestingResult {
  const sheetW = options.sheetWidth || 2440
  const sheetH = options.sheetHeight || 1220
  const kerf = options.kerf ?? 3.2
  const margin = options.margin ?? 10
  const respectGrain = options.respectGrain ?? true
  const thicknessFilter = options.thicknessFilter
  const stockAvailable = options.stockAvailable ?? 20

  // 1. Recolectar todas las piezas de madera cortables (filtradas opcionalmente por espesor)
  const parts: PartToPack[] = []
  cabinets.forEach((cab) => {
    cab.panels.forEach((p) => {
      if (p.partType === 'barra_perchero' || p.partType === 'herraje') return
      if (thicknessFilter !== undefined && p.thickness !== thicknessFilter) return

      // Normalizar dimensiones (length >= width)
      const l = Math.max(p.length, p.width)
      const w = Math.min(p.length, p.width)
      parts.push({
        panelId: p.id,
        name: p.name,
        cabinetName: cab.name || 'Gabinete',
        partType: p.partType,
        length: l,
        width: w,
        thickness: p.thickness,
        color: p.color || '#c89666',
      })
    })

    if (cab.hasCountertop) {
      if (thicknessFilter === undefined || thicknessFilter === 30) {
        const cL = Math.max(cab.width + 20, cab.depth + cab.countertopOverhang)
        const cW = Math.min(cab.width + 20, cab.depth + cab.countertopOverhang)
        parts.push({
          panelId: `encimera_${cab.id}`,
          name: `Encimera_${cab.name}`,
          cabinetName: cab.name,
          partType: 'encimera',
          length: cL,
          width: cW,
          thickness: 30,
          color: '#78716c',
        })
      }
    }
  })

  // 2. Ordenar piezas por superficie descendente (First Fit Decreasing)
  parts.sort((a, b) => {
    const areaA = a.length * a.width
    const areaB = b.length * b.width
    if (areaB !== areaA) return areaB - areaA
    return b.length - a.length
  })

  const usableW = sheetW - 2 * margin
  const usableH = sheetH - 2 * margin

  const sheets: NestingSheet[] = []
  const unplacedParts: { name: string; reason: string }[] = []

  // Estructura interna de una hoja en empaquetado
  interface InternalSheet {
    sheetW: number
    sheetH: number
    isScrap: boolean
    scrapName?: string
    freeRects: FreeRect[]
    placements: PlacedPart[]
    cutsLength: number
  }

  const internalSheets: InternalSheet[] = []

  // 2b. Si el usuario ingresó Retales de Taller (Scraps), abrirlos primero
  if (options.customScraps && options.customScraps.length > 0) {
    options.customScraps.forEach((scrap) => {
      // Si el retal tiene filtro de espesor y no coincide, ignorar
      if (thicknessFilter !== undefined && scrap.thickness !== undefined && scrap.thickness !== thicknessFilter) return

      const sW = scrap.length
      const sH = scrap.width
      const uW = Math.max(50, sW - 2 * margin)
      const uH = Math.max(50, sH - 2 * margin)

      internalSheets.push({
        sheetW: sW,
        sheetH: sH,
        isScrap: true,
        scrapName: scrap.name || 'Retal Taller',
        freeRects: [{ x: margin, y: margin, w: uW, h: uH }],
        placements: [],
        cutsLength: 0,
      })
    })
  }

  function openNewSheet(): InternalSheet {
    const sheet: InternalSheet = {
      sheetW,
      sheetH,
      isScrap: false,
      freeRects: [{ x: margin, y: margin, w: usableW, h: usableH }],
      placements: [],
      cutsLength: 0,
    }
    internalSheets.push(sheet)
    return sheet
  }

  // 3. Algoritmo Guillotine Best-Short-Side-Fit (BSSF)
  for (const part of parts) {
    // Si la pieza excede la hoja completa incluso rotada, no cabe
    if (
      (part.length > usableW || part.width > usableH) &&
      (part.width > usableW || part.length > usableH)
    ) {
      unplacedParts.push({
        name: part.name,
        reason: `Dimensiones (${part.length}×${part.width} mm) exceden el área útil (${usableW}×${usableH} mm)`,
      })
      continue
    }

    let placed = false

    // Intentar ubicar en las hojas abiertas (incluyendo retales primero)
    for (const sheet of internalSheets) {
      let bestRectIdx = -1
      let bestShortSide = Infinity
      let bestRotated = false

      sheet.freeRects.forEach((rect, idx) => {
        // Opción 1: Sin rotar (veta longitudinal)
        if (part.length <= rect.w && part.width <= rect.h) {
          const leftoverW = rect.w - part.length
          const leftoverH = rect.h - part.width
          const shortSide = Math.min(leftoverW, leftoverH)
          if (shortSide < bestShortSide) {
            bestShortSide = shortSide
            bestRectIdx = idx
            bestRotated = false
          }
        }

        // Opción 2: Rotada 90° (solo si no se fuerza veta estricta)
        if (!respectGrain) {
          if (part.width <= rect.w && part.length <= rect.h) {
            const leftoverW = rect.w - part.width
            const leftoverH = rect.h - part.length
            const shortSide = Math.min(leftoverW, leftoverH)
            if (shortSide < bestShortSide) {
              bestShortSide = shortSide
              bestRectIdx = idx
              bestRotated = true
            }
          }
        }
      })

      if (bestRectIdx >= 0) {
        const targetRect = sheet.freeRects.splice(bestRectIdx, 1)[0]
        const pw = bestRotated ? part.width : part.length
        const ph = bestRotated ? part.length : part.width

        sheet.placements.push({
          panelId: part.panelId,
          name: part.name,
          cabinetName: part.cabinetName,
          partType: part.partType,
          x: targetRect.x,
          y: targetRect.y,
          w: pw,
          h: ph,
          partLength: part.length,
          partWidth: part.width,
          thickness: part.thickness,
          color: part.color,
          rotated: bestRotated,
        })

        sheet.cutsLength += (pw + ph) / 1000

        // División Guillotina en 2 rectángulos libres
        const wRem = targetRect.w - pw - kerf
        const hRem = targetRect.h - ph - kerf

        if (wRem > 0 && ph > 0) {
          sheet.freeRects.push({
            x: targetRect.x + pw + kerf,
            y: targetRect.y,
            w: wRem,
            h: ph,
          })
        }
        if (targetRect.w > 0 && hRem > 0) {
          sheet.freeRects.push({
            x: targetRect.x,
            y: targetRect.y + ph + kerf,
            w: targetRect.w,
            h: hRem,
          })
        }

        placed = true
        break
      }
    }

    // Si no cupo en ninguna hoja existente ni en los retales, abrir una lámina nueva de stock
    if (!placed) {
      const newSheet = openNewSheet()
      const targetRect = newSheet.freeRects.splice(0, 1)[0]

      const pw = part.length
      const ph = part.width

      newSheet.placements.push({
        panelId: part.panelId,
        name: part.name,
        cabinetName: part.cabinetName,
        partType: part.partType,
        x: targetRect.x,
        y: targetRect.y,
        w: pw,
        h: ph,
        partLength: part.length,
        partWidth: part.width,
        thickness: part.thickness,
        color: part.color,
        rotated: false,
      })

      newSheet.cutsLength += (pw + ph) / 1000

      const wRem = targetRect.w - pw - kerf
      const hRem = targetRect.h - ph - kerf

      if (wRem > 0 && ph > 0) {
        newSheet.freeRects.push({
          x: targetRect.x + pw + kerf,
          y: targetRect.y,
          w: wRem,
          h: ph,
        })
      }
      if (targetRect.w > 0 && hRem > 0) {
        newSheet.freeRects.push({
          x: targetRect.x,
          y: targetRect.y + ph + kerf,
          w: targetRect.w,
          h: hRem,
        })
      }
    }
  }

  // Filtrar retales que se hayan quedado vacíos sin usar
  const usedInternalSheets = internalSheets.filter((s) => s.placements.length > 0)

  // 4. Formatear y calcular métricas de cada hoja
  let totalUsedAreaM2 = 0
  let totalSheetAreaM2 = 0
  let regularSheetsConsumed = 0

  usedInternalSheets.forEach((s, idx) => {
    const curAreaM2 = (s.sheetW * s.sheetH) / 1000000
    totalSheetAreaM2 += curAreaM2

    let sheetUsedArea = 0
    s.placements.forEach((p) => {
      sheetUsedArea += (p.w * p.h) / 1000000
    })
    totalUsedAreaM2 += sheetUsedArea

    if (!s.isScrap) {
      regularSheetsConsumed++
    }

    const eff = Math.min(100, Number(((sheetUsedArea / curAreaM2) * 100).toFixed(1)))
    const waste = Number((100 - eff).toFixed(1))

    sheets.push({
      sheetIndex: idx + 1,
      sheetWidth: s.sheetW,
      sheetHeight: s.sheetH,
      placements: s.placements,
      usedAreaM2: Number(sheetUsedArea.toFixed(3)),
      sheetAreaM2: Number(curAreaM2.toFixed(3)),
      efficiencyPercent: eff,
      wastePercent: waste,
      cutsLengthMeters: Number(s.cutsLength.toFixed(1)),
      isScrap: s.isScrap,
      scrapName: s.scrapName,
    })
  })

  const overallEfficiency = totalSheetAreaM2 > 0
    ? Number(((totalUsedAreaM2 / totalSheetAreaM2) * 100).toFixed(1))
    : 0

  // 5. Cálculo del Balance de Stock (Láminas completas requeridas vs Láminas disponibles en almacén)
  const stockBalance = stockAvailable - regularSheetsConsumed
  const stockStatus: 'sufficient' | 'shortage' = stockBalance >= 0 ? 'sufficient' : 'shortage'
  const shortageCount = Math.max(0, regularSheetsConsumed - stockAvailable)
  const surplusCount = Math.max(0, stockAvailable - regularSheetsConsumed)

  return {
    sheets,
    totalSheets: sheets.length,
    totalParts: parts.length - unplacedParts.length,
    totalUsedAreaM2: Number(totalUsedAreaM2.toFixed(2)),
    totalSheetAreaM2: Number(totalSheetAreaM2.toFixed(2)),
    overallEfficiencyPercent: overallEfficiency,
    unplacedParts,
    stockAvailable,
    stockBalance,
    stockStatus,
    shortageCount,
    surplusCount,
  }
}
