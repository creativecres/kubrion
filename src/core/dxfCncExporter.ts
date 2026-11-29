import type { CadCabinet, CabinetPanel } from '../types/cad'
import type { NestingSheet, PlacedPart } from './nestingEngine'

export interface CncMachiningFeature {
  type: 'circle' | 'line' | 'rect' | 'text'
  layer: string
  color: number // AutoCAD Color Index (ACI): 1=Red, 2=Yellow, 3=Green, 4=Cyan, 5=Blue, 6=Magenta, 7=White
  // Coordenadas relativas a la pieza en milímetros (origen en esquina inferior izquierda de la pieza)
  x?: number
  y?: number
  radius?: number
  x1?: number
  y1?: number
  x2?: number
  y2?: number
  w?: number
  h?: number
  text?: string
  height?: number
}

/**
 * Calcula los mecanizados técnicos de carpintería CNC para un panel según su tipo y dimensiones.
 */
export function getPanelMachiningFeatures(
  panel: CabinetPanel | PlacedPart,
  cabinet?: CadCabinet
): CncMachiningFeature[] {
  const features: CncMachiningFeature[] = []
  const L = 'length' in panel ? panel.length : panel.partLength
  const W = 'width' in panel ? panel.width : panel.partWidth
  const T = panel.thickness || 18
  const pType = panel.partType || ''
  const name = panel.name.toLowerCase()

  const isLateral =
    pType === 'lateral_izq' ||
    pType === 'lateral_der' ||
    pType === 'division_vertical' ||
    name.includes('lateral') ||
    name.includes('costado')

  const isFloorCeil =
    pType === 'suelo' ||
    pType === 'techo' ||
    pType === 'estante' ||
    name.includes('suelo') ||
    name.includes('techo') ||
    name.includes('estante') ||
    name.includes('balda')

  const isDoor = pType === 'puerta' || name.includes('puerta')
  const isDrawer = pType === 'cajon' || name.includes('cajon')

  // 1. LATERALES / COSTADOS (Mecanizado completo Sistema 32 + Ranura Trasera + Conexiones)
  if (isLateral) {
    // A. Ranura de Trasera (6 mm de ancho, a 20 mm del borde posterior)
    features.push({
      type: 'rect',
      layer: 'GROOVE_BACK_PANEL',
      color: 5, // Azul
      x: 20,
      y: 0,
      w: 6,
      h: L,
    })

    // B. Líneas de Taladros Sistema 32 para baldas regulables (Ø5 mm, paso 32 mm)
    // Fila frontal a 37 mm del borde frontal (W - 37)
    const frontColX = Math.max(37, W - 37)
    // Fila trasera a 50 mm (delante de la ranura de trasera)
    const rearColX = 50

    const startY = 128
    const endY = L - 128
    for (let py = startY; py <= endY; py += 32) {
      // Taladro frontal
      features.push({
        type: 'circle',
        layer: 'DRILL_SYSTEM_32',
        color: 3, // Verde
        x: frontColX,
        y: py,
        radius: 2.5, // Ø5 mm
      })
      // Taladro trasero
      features.push({
        type: 'circle',
        layer: 'DRILL_SYSTEM_32',
        color: 3,
        x: rearColX,
        y: py,
        radius: 2.5, // Ø5 mm
      })
    }

    // C. Conectores de Ensamble con Suelo y Techo (Minifix Ø15 mm + Tubillones Ø8 mm)
    // Ensamble Inferior (Suelo)
    const floorY = T / 2 + 80 // Sobre el zócalo
    features.push(
      { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: 50, y: floorY, radius: 4 }, // Tubillón Ø8
      { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: frontColX, y: floorY, radius: 4 },
      { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: W / 2, y: floorY, radius: 7.5 } // Minifix Ø15
    )

    // Ensamble Superior (Techo)
    const ceilY = L - T / 2
    features.push(
      { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: 50, y: ceilY, radius: 4 },
      { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: frontColX, y: ceilY, radius: 4 },
      { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: W / 2, y: ceilY, radius: 7.5 }
    )

    // D. Bases de Bisagras (para laterales donde se montan puertas)
    if (pType.includes('izq') || pType.includes('der')) {
      const hingePositionsY = [100, L - 100]
      if (L > 1200) hingePositionsY.push(L / 2) // Bisagra central en armarios altos

      hingePositionsY.forEach((hy) => {
        // Base clip Hettich/Blum: 2 taladros Ø5 a 37 mm del borde, separados 32 mm
        features.push(
          { type: 'circle', layer: 'DRILL_HINGE_BASE', color: 1, x: W - 37, y: hy - 16, radius: 2.5 },
          { type: 'circle', layer: 'DRILL_HINGE_BASE', color: 1, x: W - 37, y: hy + 16, radius: 2.5 }
        )
      })
    }

    // E. Taladros para Guías de Cajón si hay cajones en el mueble
    if (cabinet && (cabinet.drawersCount || 0) > 0) {
      const drawerY1 = 180
      const drawerY2 = 360
      ;[drawerY1, drawerY2].forEach((dy) => {
        features.push(
          { type: 'circle', layer: 'DRILL_SLIDES_DRAWER', color: 6, x: W - 37, y: dy, radius: 2.5 },
          { type: 'circle', layer: 'DRILL_SLIDES_DRAWER', color: 6, x: W - 37 - 192, y: dy, radius: 2.5 },
          { type: 'circle', layer: 'DRILL_SLIDES_DRAWER', color: 6, x: W - 37 - 352, y: dy, radius: 2.5 }
        )
      })
    }
  }

  // 2. PUERTAS (Cazoletas de Bisagra Ø35 mm + Taladros de Fijación)
  if (isDoor) {
    const hingePositionsY = [100, W - 100]
    if (W > 1200) hingePositionsY.push(W / 2)

    // Cazoletas a 21.5 mm del borde bisagra
    const hingeDistFromEdge = 21.5
    hingePositionsY.forEach((hy) => {
      // Cazoleta principal Ø35 mm (profundidad 12 mm en CNC)
      features.push({
        type: 'circle',
        layer: 'DRILL_HINGE_35MM',
        color: 1, // Rojo
        x: hingeDistFromEdge,
        y: hy,
        radius: 17.5, // Ø35 mm
      })
      // Taladros auxiliares para tornillos de fijación (patrón 45/9.5)
      features.push(
        { type: 'circle', layer: 'DRILL_HINGE_35MM', color: 1, x: hingeDistFromEdge + 9.5, y: hy - 22.5, radius: 1.5 },
        { type: 'circle', layer: 'DRILL_HINGE_35MM', color: 1, x: hingeDistFromEdge + 9.5, y: hy + 22.5, radius: 1.5 }
      )
    })
  }

  // 3. SUELOS, TECHOS Y ESTANTES
  if (isFloorCeil) {
    // Ranura de trasera si es suelo o techo
    if (pType === 'suelo' || pType === 'techo') {
      features.push({
        type: 'rect',
        layer: 'GROOVE_BACK_PANEL',
        color: 5,
        x: 0,
        y: 20,
        w: L,
        h: 6,
      })
    }

    // Taladros de espiga y perno Minifix en ambos extremos laterales
    ;[T / 2, L - T / 2].forEach((endX) => {
      features.push(
        { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: endX, y: 50, radius: 4 },
        { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: endX, y: W - 50, radius: 4 },
        { type: 'circle', layer: 'DRILL_CONNECTORS', color: 4, x: endX, y: W / 2, radius: 7.5 }
      )
    })
  }

  // 4. FRENTES DE CAJÓN
  if (isDrawer) {
    // Taladros para tornillos de jaladera / tirador (espaciado estándar 96 mm o 128 mm al centro)
    const handleSpacing = 128
    const midX = L / 2
    const midY = W / 2
    features.push(
      { type: 'circle', layer: 'DRILL_HANDLE', color: 2, x: midX - handleSpacing / 2, y: midY, radius: 2.2 },
      { type: 'circle', layer: 'DRILL_HANDLE', color: 2, x: midX + handleSpacing / 2, y: midY, radius: 2.2 }
    )
  }

  return features
}

/**
 * Generador Universal de Código ASCII DXF R12 / R14 (AC1009)
 */
export class DxfCncExporter {
  private lines: string[] = []

  private add(code: number | string, val: number | string) {
    this.lines.push(String(code), String(val))
  }

  private writeHeader() {
    this.add(0, 'SECTION')
    this.add(2, 'HEADER')
    this.add(9, '$ACADVER')
    this.add(1, 'AC1009') // AutoCAD R12 ASCII (Máxima compatibilidad CNC)
    this.add(9, '$INSUNITS')
    this.add(70, 4) // 4 = Milímetros
    this.add(0, 'ENDSEC')
  }

  private writeTables() {
    this.add(0, 'SECTION')
    this.add(2, 'TABLES')

    // Tabla de Capas CNC
    this.add(0, 'TABLE')
    this.add(2, 'LAYER')
    this.add(70, 8)

    const layers = [
      { name: 'PANEL_CONTOUR', color: 7 },      // Blanco/Negro (Corte Perimetral)
      { name: 'DRILL_HINGE_35MM', color: 1 },   // Rojo (Cazoletas de bisagra 35mm)
      { name: 'DRILL_HINGE_BASE', color: 1 },   // Rojo (Bases de bisagra)
      { name: 'DRILL_SYSTEM_32', color: 3 },    // Verde (Paso 32 estantes)
      { name: 'DRILL_CONNECTORS', color: 4 },   // Cyan (Minifix 15mm y tubillones 8mm)
      { name: 'GROOVE_BACK_PANEL', color: 5 },  // Azul (Ranura trasera 6mm)
      { name: 'DRILL_SLIDES_DRAWER', color: 6 },// Magenta (Guías cajón)
      { name: 'DRILL_HANDLE', color: 2 },       // Amarillo (Jaladeras)
      { name: 'PART_LABEL', color: 7 },         // Texto
      { name: 'SHEET_BORDER', color: 8 },       // Gris (Borde tablero)
    ]

    layers.forEach((l) => {
      this.add(0, 'LAYER')
      this.add(2, l.name)
      this.add(70, 0)
      this.add(62, l.color)
      this.add(6, 'CONTINUOUS')
    })

    this.add(0, 'ENDTAB')
    this.add(0, 'ENDSEC')
  }

  private writeBlocks() {
    this.add(0, 'SECTION')
    this.add(2, 'BLOCKS')
    this.add(0, 'ENDSEC')
  }

  /**
   * Dibuja un rectángulo cerrado (Polilínea / 4 líneas)
   */
  public drawRect(x: number, y: number, w: number, h: number, layer: string) {
    const pts = [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ]
    for (let i = 0; i < 4; i++) {
      const p1 = pts[i]
      const p2 = pts[(i + 1) % 4]
      this.drawLine(p1[0], p1[1], p2[0], p2[1], layer)
    }
  }

  /**
   * Dibuja una línea en el archivo DXF
   */
  public drawLine(x1: number, y1: number, x2: number, y2: number, layer: string) {
    this.add(0, 'LINE')
    this.add(8, layer)
    this.add(10, x1.toFixed(3))
    this.add(20, y1.toFixed(3))
    this.add(30, '0.0')
    this.add(11, x2.toFixed(3))
    this.add(21, y2.toFixed(3))
    this.add(31, '0.0')
  }

  /**
   * Dibuja un círculo de mecanizado
   */
  public drawCircle(cx: number, cy: number, r: number, layer: string) {
    this.add(0, 'CIRCLE')
    this.add(8, layer)
    this.add(10, cx.toFixed(3))
    this.add(20, cy.toFixed(3))
    this.add(30, '0.0')
    this.add(40, r.toFixed(3))
  }

  /**
   * Dibuja un texto de rotulación
   */
  public drawText(text: string, x: number, y: number, height: number = 16, layer: string = 'PART_LABEL') {
    this.add(0, 'TEXT')
    this.add(8, layer)
    this.add(10, x.toFixed(3))
    this.add(20, y.toFixed(3))
    this.add(30, '0.0')
    this.add(40, height.toFixed(1))
    this.add(1, text)
  }

  /**
   * Renderiza una pieza con su contorno y todos sus mecanizados internos en una posición (originX, originY).
   */
  public renderPanelAt(
    part: PlacedPart | CabinetPanel,
    originX: number,
    originY: number,
    isRotated: boolean = false,
    cabinet?: CadCabinet
  ) {
    const origW = 'length' in part ? part.length : part.partLength
    const origH = 'width' in part ? part.width : part.partWidth
    const w = isRotated ? origH : origW
    const h = isRotated ? origW : origH

    // 1. Contorno cerrado de la pieza
    this.drawRect(originX, originY, w, h, 'PANEL_CONTOUR')

    // 2. Etiqueta identificativa de la pieza
    const labelY = originY + h / 2
    const labelX = originX + Math.max(15, w / 2 - 120)
    const textDesc = `${part.name} [${origW}x${origH}x${part.thickness || 18}mm]`
    this.drawText(textDesc, labelX, labelY, 18, 'PART_LABEL')

    // 3. Mecanizados CNC
    const features = getPanelMachiningFeatures(part, cabinet)
    features.forEach((f) => {
      // Transformar coordenadas si la pieza está rotada en el nesting
      let fx = f.x || 0
      let fy = f.y || 0
      if (isRotated) {
        fx = f.y || 0
        fy = origW - (f.x || 0)
      }

      const worldX = originX + fx
      const worldY = originY + fy

      if (f.type === 'circle' && f.radius) {
        this.drawCircle(worldX, worldY, f.radius, f.layer)
      } else if (f.type === 'rect' && f.w && f.h) {
        const rw = isRotated ? f.h : f.w
        const rh = isRotated ? f.w : f.h
        this.drawRect(worldX, worldY, rw, rh, f.layer)
      }
    })
  }

  /**
   * Genera el contenido DXF de una Lámina Completa de Nesting con todas sus piezas y mecanizados
   */
  public generateSheetDxf(sheet: NestingSheet, cabinets: CadCabinet[]): string {
    this.lines = []
    this.writeHeader()
    this.writeTables()
    this.writeBlocks()

    this.add(0, 'SECTION')
    this.add(2, 'ENTITIES')

    // 1. Borde perimetral del tablero bruto
    this.drawRect(0, 0, sheet.sheetWidth, sheet.sheetHeight, 'SHEET_BORDER')

    // Rótulo del tablero
    const sheetLabel = `TABLERO #${sheet.sheetIndex} - ${sheet.sheetWidth}x${sheet.sheetHeight}mm | Eficiencia: ${sheet.efficiencyPercent}%`
    this.drawText(sheetLabel, 30, sheet.sheetHeight + 40, 28, 'SHEET_BORDER')

    // 2. Colocar cada pieza posicionada por el Nesting
    sheet.placements.forEach((p) => {
      const parentCab = cabinets.find((c) => c.name === p.cabinetName)
      this.renderPanelAt(p, p.x, p.y, p.rotated, parentCab)
    })

    this.add(0, 'ENDSEC')
    this.add(0, 'EOF')

    return this.lines.join('\n')
  }

  /**
   * Genera el contenido DXF con todas las piezas del mueble alineadas en catálogo 2D
   */
  public generateAllPanelsCatalogDxf(cabinets: CadCabinet[]): string {
    this.lines = []
    this.writeHeader()
    this.writeTables()
    this.writeBlocks()

    this.add(0, 'SECTION')
    this.add(2, 'ENTITIES')

    let currentX = 0
    let currentY = 0
    let maxHeightInRow = 0
    const margin = 80 // Separación entre piezas

    cabinets.forEach((cab) => {
      this.drawText(`=== MÓDULO: ${cab.name.toUpperCase()} (${cab.width}x${cab.height}x${cab.depth}mm) ===`, currentX, currentY + 120, 36, 'SHEET_BORDER')
      currentY += 180

      cab.panels.forEach((pan) => {
        if (currentX + pan.length > 5000) {
          // Saltar de fila
          currentX = 0
          currentY += maxHeightInRow + margin + 120
          maxHeightInRow = 0
        }

        this.renderPanelAt(pan, currentX, currentY, false, cab)

        if (pan.width > maxHeightInRow) {
          maxHeightInRow = pan.width
        }
        currentX += pan.length + margin
      })

      currentX = 0
      currentY += maxHeightInRow + margin + 250
      maxHeightInRow = 0
    })

    this.add(0, 'ENDSEC')
    this.add(0, 'EOF')

    return this.lines.join('\n')
  }

  /**
   * Descarga un archivo DXF en el navegador
   */
  public downloadDxf(dxfContent: string, fileName: string) {
    if (typeof document === 'undefined') return
    const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName.endsWith('.dxf') ? fileName : `${fileName}.dxf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }
}

export const dxfCncExporter = new DxfCncExporter()

