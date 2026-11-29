import { describe, it, expect } from 'vitest'
import {
  computeNesting,
  detectMaterialGroups,
  convertWoodUnitsToMm,
  convertFeetToMm,
} from './nestingEngine'
import { createInitialWardrobe } from './documentStore'

describe('Nesting Engine (Guillotine 2D Packing)', () => {
  it('handles empty cabinets without error', () => {
    const res = computeNesting([])
    expect(res.totalSheets).toBe(0)
    expect(res.totalParts).toBe(0)
    expect(res.overallEfficiencyPercent).toBe(0)
  })

  it('packs initial wardrobe panels onto 2440x1220 mm sheets', () => {
    const wardrobe = createInitialWardrobe()
    const res = computeNesting([wardrobe], {
      sheetWidth: 2440,
      sheetHeight: 1220,
      kerf: 3.2,
      margin: 10,
      respectGrain: true,
    })

    expect(res.totalSheets).toBeGreaterThan(0)
    expect(res.totalParts).toBeGreaterThan(0)
    expect(res.overallEfficiencyPercent).toBeGreaterThan(50)
    expect(res.unplacedParts.length).toBe(0)

    // Verificar que ninguna pieza sobrepase los límites de la hoja
    res.sheets.forEach((sheet) => {
      sheet.placements.forEach((p) => {
        expect(p.x + p.w).toBeLessThanOrEqual(sheet.sheetWidth)
        expect(p.y + p.h).toBeLessThanOrEqual(sheet.sheetHeight)
        expect(p.x).toBeGreaterThanOrEqual(10)
        expect(p.y).toBeGreaterThanOrEqual(10)
      })
    })
  })

  it('allows 90 degree rotation when respectGrain is false', () => {
    const wardrobe = createInitialWardrobe()
    const res = computeNesting([wardrobe], {
      respectGrain: false,
    })
    expect(res.sheets.length).toBeGreaterThan(0)
  })

  it('detects material groups (Melamina 18mm and MDF 6mm) in project', () => {
    const wardrobe = createInitialWardrobe()
    const groups = detectMaterialGroups([wardrobe])
    expect(groups.length).toBeGreaterThanOrEqual(2)

    const mat18 = groups.find((g) => g.thickness === 18)
    const mat6 = groups.find((g) => g.thickness === 6)
    expect(mat18).toBeDefined()
    expect(mat6).toBeDefined()
    expect(mat18!.partCount).toBeGreaterThan(15)
    expect(mat6!.partCount).toBe(2)
  })

  it('calculates stock balance correctly (sufficient vs shortage)', () => {
    const wardrobe = createInitialWardrobe()
    // Caso 1: Stock suficiente (ej. 20 láminas disponibles)
    const resSufficient = computeNesting([wardrobe], {
      sheetWidth: 2440,
      sheetHeight: 1220,
      stockAvailable: 20,
    })
    expect(resSufficient.stockStatus).toBe('sufficient')
    expect(resSufficient.stockBalance).toBeGreaterThanOrEqual(0)
    expect(resSufficient.surplusCount).toBeGreaterThan(0)
    expect(resSufficient.shortageCount).toBe(0)

    // Caso 2: Stock insuficiente (ej. solo 1 lámina disponible)
    const resShortage = computeNesting([wardrobe], {
      sheetWidth: 2440,
      sheetHeight: 1220,
      stockAvailable: 1,
    })
    expect(resShortage.stockStatus).toBe('shortage')
    expect(resShortage.stockBalance).toBeLessThan(0)
    expect(resShortage.shortageCount).toBeGreaterThan(0)
  })

  it('packs into custom workshop scraps first', () => {
    const wardrobe = createInitialWardrobe()
    const scraps = [
      { id: 's1', name: 'Retal Grande', length: 1500, width: 800, thickness: 18 },
    ]
    const res = computeNesting([wardrobe], {
      sheetWidth: 2440,
      sheetHeight: 1220,
      customScraps: scraps,
    })
    const scrapSheets = res.sheets.filter((s) => s.isScrap)
    expect(scrapSheets.length).toBeGreaterThan(0)
    expect(scrapSheets[0].scrapName).toBe('Retal Grande')
    expect(scrapSheets[0].placements.length).toBeGreaterThan(0)
  })

  it('converts traditional carpentry units (varas and inches) to millimeters', () => {
    // 4 varas a 8 pulgadas de ancho por 1 pulgada de espesor
    const mm = convertWoodUnitsToMm(4, 8, 1)
    expect(mm.lengthMm).toBe(3344) // 4 * 836 mm
    expect(mm.widthMm).toBe(203.2) // 8 * 25.4 mm
    expect(mm.thicknessMm).toBe(25.4) // 1 * 25.4 mm

    const feetMm = convertFeetToMm(8)
    expect(feetMm).toBe(2438) // 8 * 304.8 mm redondeado
  })
})
