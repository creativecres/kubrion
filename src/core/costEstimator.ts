import type { CadCabinet, CabinetPanel } from '../types/cad'
import { COMMERCIAL_MELAMINE_CATALOG } from './pbrTextures'

export interface BoardMaterialItem {
  id: string
  name: string
  brand: string // 'Egger' | 'Finsa' | 'Estándar'
  thickness: number // mm
  totalAreaM2: number // m² netos
  sheetAreaM2: number // m² brutos tablero comercial (ej. 2800×2070 = 5.796 m²)
  usableAreaM2: number // m² aprovechables con 85% de rendimiento nesting
  sheetsNeeded: number // Unidades enteras a comprar
  pricePerSheet: number // € por tablero
  totalCost: number // €
  panelsCount: number
}

export interface EdgeBandingItem {
  id: string
  name: string
  thickness: string // '0.8mm' | '1.0mm' | '2.0mm'
  lengthMeters: number // metros lineales incluyendo 10% merma
  pricePerMeter: number // €/m
  totalCost: number
}

export interface HardwareItem {
  id: string
  name: string
  category: 'conector' | 'bisagra' | 'cajon' | 'tirador' | 'nivelador' | 'soporte' | 'barra'
  brandReference?: string
  quantity: number
  unit: 'uds' | 'pares' | 'm'
  unitPrice: number // €
  totalCost: number
}

export interface BudgetConfigRates {
  eggerSheetPrice: number
  finsaSheetPrice: number
  standardSheetPrice: number
  edgeBandingPricePerM: number
  minifixKitPrice: number
  dowelPrice: number
  softCloseHingePrice: number
  drawerRunnerPairPrice: number
  handlePrice: number
  levelerFootPrice: number
  shelfPinPrice: number
  wardrobeRodPricePerM: number
  laborRatePerCabinet: number // Mano de obra y mecanizado CNC por módulo
  markupPercent: number // Margen comercial (ej. 35%)
  taxPercent: number // IVA (ej. 21%)
  applyTax: boolean
}

export const DEFAULT_BUDGET_RATES: BudgetConfigRates = {
  eggerSheetPrice: 68.0,
  finsaSheetPrice: 54.0,
  standardSheetPrice: 38.0,
  edgeBandingPricePerM: 0.85,
  minifixKitPrice: 0.65,
  dowelPrice: 0.08,
  softCloseHingePrice: 3.4,
  drawerRunnerPairPrice: 14.5,
  handlePrice: 4.8,
  levelerFootPrice: 1.2,
  shelfPinPrice: 0.15,
  wardrobeRodPricePerM: 8.5,
  laborRatePerCabinet: 65.0,
  markupPercent: 35.0,
  taxPercent: 21.0,
  applyTax: true,
}

export interface ProjectBudgetReport {
  cabinetsCount: number
  panelsCount: number
  totalNetSurfaceM2: number
  totalLinearEdgeM: number
  boards: BoardMaterialItem[]
  edgeBandings: EdgeBandingItem[]
  hardware: HardwareItem[]

  // Resumen económico
  boardsCost: number
  edgeBandingCost: number
  hardwareCost: number
  totalMaterialsCost: number
  laborCost: number
  subtotalCost: number
  markupPercent: number
  profitAmount: number
  basePrice: number // Subtotal + Beneficio
  taxPercent: number
  taxAmount: number
  totalCustomerPrice: number // PVP Final con o sin impuestos
}

/**
 * Motor de cálculo de escandallo y costes para mobiliario a medida KUBRION
 */
export function calculateProjectBudget(
  cabinets: CadCabinet[],
  rates: BudgetConfigRates = DEFAULT_BUDGET_RATES
): ProjectBudgetReport {
  const boardsMap = new Map<string, BoardMaterialItem>()
  const edgesMap = new Map<string, EdgeBandingItem>()

  let totalPanelsCount = 0
  let totalNetSurfaceM2 = 0
  let totalLinearEdgeM = 0

  // Conteo de herrajes
  let minifixCount = 0
  let dowelsCount = 0
  let hingesCount = 0
  let drawerPairsCount = 0
  let handlesCount = 0
  let levelerFeetCount = 0
  let shelfPinsCount = 0
  let rodLengthMeters = 0

  // Dimensiones comerciales estándar del tablero (2800 × 2070 mm)
  const SHEET_W = 2.8
  const SHEET_H = 2.07
  const SHEET_AREA = SHEET_W * SHEET_H // 5.796 m²
  const NESTING_YIELD = 0.85 // 85% de aprovechamiento típico en sierra / nesting CNC
  const USABLE_SHEET_AREA = SHEET_AREA * NESTING_YIELD // ~4.92 m²

  cabinets.forEach((cab) => {
    // Patas niveladoras de zócalo (4 patas para <=1200mm, 6 patas para >1200mm)
    levelerFeetCount += cab.width > 1200 ? 6 : 4

    cab.panels.forEach((p) => {
      totalPanelsCount++
      const lengthM = p.length / 1000
      const widthM = p.width / 1000
      const panelArea = lengthM * widthM
      totalNetSurfaceM2 += panelArea

      // 1. Identificar material y marca
      let matName = p.materialConfig?.name || p.materialId || 'Melamina Blanca Estándar 18mm'
      // Buscar en catálogo de melaminas comerciales si coincide
      const commercial = COMMERCIAL_MELAMINE_CATALOG.find(
        (m) => m.name.toLowerCase() === matName.toLowerCase() || m.id === matName
      )
      if (commercial) {
        matName = `${commercial.brand} ${commercial.code} ${commercial.name}`
      }

      let brand = 'Estándar'
      let sheetPrice = rates.standardSheetPrice

      if (matName.includes('Egger') || matName.includes('H1180') || matName.includes('H3303') || matName.includes('W1000') || matName.includes('U999') || matName.includes('F186')) {
        brand = 'Egger'
        sheetPrice = rates.eggerSheetPrice
      } else if (matName.includes('Finsa') || matName.includes('77V') || matName.includes('81V') || matName.includes('06B') || matName.includes('271A') || matName.includes('282A')) {
        brand = 'Finsa'
        sheetPrice = rates.finsaSheetPrice
      }

      // Agrupar en mapa de tableros
      const boardKey = `${matName}_${p.thickness || 18}mm`
      if (!boardsMap.has(boardKey)) {
        boardsMap.set(boardKey, {
          id: boardKey,
          name: matName,
          brand,
          thickness: p.thickness || 18,
          totalAreaM2: 0,
          sheetAreaM2: Math.round(SHEET_AREA * 100) / 100,
          usableAreaM2: Math.round(USABLE_SHEET_AREA * 100) / 100,
          sheetsNeeded: 0,
          pricePerSheet: sheetPrice,
          totalCost: 0,
          panelsCount: 0,
        })
      }
      const bItem = boardsMap.get(boardKey)!
      bItem.totalAreaM2 += panelArea
      bItem.panelsCount++

      // 2. Metros lineales de canto PVC
      // Puertas y frentes de cajón van canteados a los 4 lados (2 * L + 2 * W)
      // Baldas, suelos, techos y divisiones van canteados al frente visible (L)
      let edgeLengthPanel = 0
      const isFront = p.partType === 'puerta' || p.partType === 'cajon' || p.name.toLowerCase().includes('puerta') || p.name.toLowerCase().includes('cajon')
      if (isFront) {
        edgeLengthPanel = 2 * (lengthM + widthM)
      } else {
        edgeLengthPanel = lengthM // Canto frontal visto
      }

      // Añadir 10% de merma de canteadora
      const edgeWithWaste = edgeLengthPanel * 1.1
      totalLinearEdgeM += edgeWithWaste

      const edgeKey = `Canto_${matName}`
      if (!edgesMap.has(edgeKey)) {
        edgesMap.set(edgeKey, {
          id: edgeKey,
          name: `Canto PVC 1.0mm - ${matName}`,
          thickness: '1.0mm',
          lengthMeters: 0,
          pricePerMeter: rates.edgeBandingPricePerM,
          totalCost: 0,
        })
      }
      edgesMap.get(edgeKey)!.lengthMeters += edgeWithWaste

      // 3. Reglas técnicas de herrajes según tipología de pieza
      if (p.partType === 'puerta' || p.name.toLowerCase().includes('puerta')) {
        handlesCount += 1
        // Bisagras según altura de puerta
        const doorH = Math.max(p.length, p.width)
        if (doorH < 1000) {
          hingesCount += 2
        } else if (doorH < 1600) {
          hingesCount += 3
        } else {
          hingesCount += 4
        }
      } else if (p.partType === 'cajon' || p.name.toLowerCase().includes('cajon')) {
        drawerPairsCount += 1
        handlesCount += 1
      } else if (p.partType === 'estante' || p.name.toLowerCase().includes('balda')) {
        shelfPinsCount += 4
      } else if (p.partType === 'suelo' || p.partType === 'techo' || p.partType === 'division_vertical') {
        minifixCount += 4
        dowelsCount += 4
      }
    })

    // Barra de colgar si tiene más de 1600 mm de altura
    if (cab.height >= 1600) {
      rodLengthMeters += (cab.width * 0.6) / 1000 // Tramo típico de módulo perchero
    }
  })

  // Finalizar cálculos de tableros (unidades enteras requeridas)
  let boardsCost = 0
  const boardsList: BoardMaterialItem[] = []
  boardsMap.forEach((b) => {
    b.totalAreaM2 = Math.round(b.totalAreaM2 * 100) / 100
    b.sheetsNeeded = Math.max(1, Math.ceil(b.totalAreaM2 / USABLE_SHEET_AREA))
    b.totalCost = Math.round(b.sheetsNeeded * b.pricePerSheet * 100) / 100
    boardsCost += b.totalCost
    boardsList.push(b)
  })

  // Finalizar cálculos de cantos
  let edgeBandingCost = 0
  const edgeList: EdgeBandingItem[] = []
  edgesMap.forEach((e) => {
    e.lengthMeters = Math.round(e.lengthMeters * 10) / 10
    e.totalCost = Math.round(e.lengthMeters * e.pricePerMeter * 100) / 100
    edgeBandingCost += e.totalCost
    edgeList.push(e)
  })

  // Lista consolidada de herrajes técnicos
  const hardwareList: HardwareItem[] = [
    {
      id: 'hw-minifix',
      name: 'Cajas Excéntricas Minifix / Rastex 15 + Pernos de Unión M6',
      category: 'conector',
      brandReference: 'Hettich Rastex 15 / Twister',
      quantity: minifixCount,
      unit: 'uds',
      unitPrice: rates.minifixKitPrice,
      totalCost: Math.round(minifixCount * rates.minifixKitPrice * 100) / 100,
    },
    {
      id: 'hw-dowels',
      name: 'Espigas / Tubillones de Madera Estriada Haya Ø8×30 mm',
      category: 'conector',
      brandReference: 'Norma DIN 68150',
      quantity: dowelsCount,
      unit: 'uds',
      unitPrice: rates.dowelPrice,
      totalCost: Math.round(dowelsCount * rates.dowelPrice * 100) / 100,
    },
    {
      id: 'hw-hinges',
      name: 'Bisagras de Cazoleta 110° con Amortiguación Integrada + Bases Clip',
      category: 'bisagra',
      brandReference: 'Hettich Sensys 8645i / Blum Clip Top BLUMOTION',
      quantity: hingesCount,
      unit: 'uds',
      unitPrice: rates.softCloseHingePrice,
      totalCost: Math.round(hingesCount * rates.softCloseHingePrice * 100) / 100,
    },
    {
      id: 'hw-runners',
      name: 'Guías Ocultas Extracción Total con Freno Cierre Silencioso (Juego)',
      category: 'cajon',
      brandReference: 'Hettich Quadro 4D V6 / Blum TANDEM plus',
      quantity: drawerPairsCount,
      unit: 'pares',
      unitPrice: rates.drawerRunnerPairPrice,
      totalCost: Math.round(drawerPairsCount * rates.drawerRunnerPairPrice * 100) / 100,
    },
    {
      id: 'hw-handles',
      name: 'Tiradores de Perfil Aluminio Anodizado Negro / Mate (160mm)',
      category: 'tirador',
      brandReference: 'Diseño Slimline Minimal',
      quantity: handlesCount,
      unit: 'uds',
      unitPrice: rates.handlePrice,
      totalCost: Math.round(handlesCount * rates.handlePrice * 100) / 100,
    },
    {
      id: 'hw-levelers',
      name: 'Pies Niveladores de Zócalo Regulables en Altura (80-120 mm)',
      category: 'nivelador',
      brandReference: 'Hettich Korrekt con Clip',
      quantity: levelerFeetCount,
      unit: 'uds',
      unitPrice: rates.levelerFootPrice,
      totalCost: Math.round(levelerFeetCount * rates.levelerFootPrice * 100) / 100,
    },
    {
      id: 'hw-pins',
      name: 'Soportes para Baldas Regulables con Perno Antivuelco Ø5 mm',
      category: 'soporte',
      brandReference: 'Hettich Sekura con Perno',
      quantity: shelfPinsCount,
      unit: 'uds',
      unitPrice: rates.shelfPinPrice,
      totalCost: Math.round(shelfPinsCount * rates.shelfPinPrice * 100) / 100,
    },
  ]

  if (rodLengthMeters > 0) {
    const rodPrice = Math.round(rodLengthMeters * rates.wardrobeRodPricePerM * 100) / 100
    hardwareList.push({
      id: 'hw-rod',
      name: 'Barra Tubular Cromada Ø25 mm con Soportes Laterales Reforzados',
      category: 'barra',
      brandReference: 'Tubo de acero cromado espesor 1.2 mm',
      quantity: Math.round(rodLengthMeters * 10) / 10,
      unit: 'm',
      unitPrice: rates.wardrobeRodPricePerM,
      totalCost: rodPrice,
    })
  }

  // Filtrar herrajes con cantidad > 0
  const activeHardware = hardwareList.filter((h) => h.quantity > 0)
  const hardwareCost = Math.round(
    activeHardware.reduce((sum, h) => sum + h.totalCost, 0) * 100
  ) / 100

  // 4. Totales y Márgenes
  const totalMaterialsCost = Math.round((boardsCost + edgeBandingCost + hardwareCost) * 100) / 100
  const laborCost = Math.round(cabinets.length * rates.laborRatePerCabinet * 100) / 100
  const subtotalCost = Math.round((totalMaterialsCost + laborCost) * 100) / 100

  const profitAmount = Math.round((subtotalCost * (rates.markupPercent / 100)) * 100) / 100
  const basePrice = Math.round((subtotalCost + profitAmount) * 100) / 100

  const taxAmount = rates.applyTax
    ? Math.round((basePrice * (rates.taxPercent / 100)) * 100) / 100
    : 0

  const totalCustomerPrice = Math.round((basePrice + taxAmount) * 100) / 100

  return {
    cabinetsCount: cabinets.length,
    panelsCount: totalPanelsCount,
    totalNetSurfaceM2: Math.round(totalNetSurfaceM2 * 100) / 100,
    totalLinearEdgeM: Math.round(totalLinearEdgeM * 10) / 10,
    boards: boardsList,
    edgeBandings: edgeList,
    hardware: activeHardware,
    boardsCost: Math.round(boardsCost * 100) / 100,
    edgeBandingCost: Math.round(edgeBandingCost * 100) / 100,
    hardwareCost,
    totalMaterialsCost,
    laborCost,
    subtotalCost,
    markupPercent: rates.markupPercent,
    profitAmount,
    basePrice,
    taxPercent: rates.taxPercent,
    taxAmount,
    totalCustomerPrice,
  }
}

/**
 * Genera el archivo CSV compatible con Excel, LibreOffice y ERPs de taller
 */
export function exportBudgetToCsv(report: ProjectBudgetReport): string {
  const lines: string[] = []

  lines.push('PRESUPUESTO Y ESCANDALLO DE PRODUCCIÓN - KUBRION CAD')
  lines.push(`Fecha:;${new Date().toLocaleDateString('es-ES')}`)
  lines.push(`Número de Módulos:;${report.cabinetsCount}`)
  lines.push(`Número Total de Piezas:;${report.panelsCount}`)
  lines.push(`Superficie Neta Melamina:;${report.totalNetSurfaceM2} m²`)
  lines.push(`Metros Lineales Canto PVC:;${report.totalLinearEdgeM} m`)
  lines.push('')

  // 1. Tableros
  lines.push('--- TABLEROS DE MELAMINA COMERCIAL ---')
  lines.push('Material / Acabado;Grosor (mm);Superficie Neta (m²);Tableros Necesarios (2800x2070);Precio / Tablero (€);Coste Total (€)')
  report.boards.forEach((b) => {
    lines.push(`"${b.name}";${b.thickness};${b.totalAreaM2};${b.sheetsNeeded};${b.pricePerSheet.toFixed(2)};${b.totalCost.toFixed(2)}`)
  })
  lines.push(`;TOTAL TABLEROS;;;;${report.boardsCost.toFixed(2)} €`)
  lines.push('')

  // 2. Cantos
  lines.push('--- CANTOS PVC ---')
  lines.push('Tipo de Canto;Espesor;Metros Lineales (con merma);Precio / Metro (€);Coste Total (€)')
  report.edgeBandings.forEach((e) => {
    lines.push(`"${e.name}";${e.thickness};${e.lengthMeters};${e.pricePerMeter.toFixed(2)};${e.totalCost.toFixed(2)}`)
  })
  lines.push(`;TOTAL CANTOS;;;${report.edgeBandingCost.toFixed(2)} €`)
  lines.push('')

  // 3. Herrajes
  lines.push('--- HERRAJES TÉCNICOS Y ENSAMBLE ---')
  lines.push('Descripción;Referencia / Marca;Cantidad;Unidad;Precio Unitario (€);Coste Total (€)')
  report.hardware.forEach((h) => {
    lines.push(`"${h.name}";"${h.brandReference || ''}";${h.quantity};${h.unit};${h.unitPrice.toFixed(2)};${h.totalCost.toFixed(2)}`)
  })
  lines.push(`;TOTAL HERRAJES;;;;${report.hardwareCost.toFixed(2)} €`)
  lines.push('')

  // 4. Resumen
  lines.push('--- RESUMEN ECONÓMICO ---')
  lines.push(`Total Materiales (Tableros + Cantos + Herrajes):;${report.totalMaterialsCost.toFixed(2)} €`)
  lines.push(`Mano de Obra y Mecanizado CNC:;${report.laborCost.toFixed(2)} €`)
  lines.push(`Coste de Fabricación (Subtotal):;${report.subtotalCost.toFixed(2)} €`)
  lines.push(`Margen Comercial (${report.markupPercent}%):;${report.profitAmount.toFixed(2)} €`)
  lines.push(`Base Imponible (PVP sin IVA):;${report.basePrice.toFixed(2)} €`)
  lines.push(`IVA (${report.taxPercent}%):;${report.taxAmount.toFixed(2)} €`)
  lines.push(`PVP FINAL CLIENTE:;${report.totalCustomerPrice.toFixed(2)} €`)

  return lines.join('\n')
}

