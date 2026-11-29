import { useState, useMemo, useRef } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import {
  computeNesting,
  detectMaterialGroups,
  convertWoodUnitsToMm,
  type NestingOptions,
  type PlacedPart,
  type CustomScrap,
} from '../../core/nestingEngine'
import { exportCutListExcel } from '../../core/cadExporters'
import { dxfCncExporter, getPanelMachiningFeatures } from '../../core/dxfCncExporter'

export function NestingCutMapModal() {
  const theme = useDocumentStore((s) => s.theme)
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const addLog = useDocumentStore((s) => s.addLog)

  const workshopStock = useDocumentStore((s) => s.workshopStock)
  const updateWorkshopStock = useDocumentStore((s) => s.updateWorkshopStock)
  const addWorkshopScrap = useDocumentStore((s) => s.addWorkshopScrap)
  const removeWorkshopScrap = useDocumentStore((s) => s.removeWorkshopScrap)

  const isLight = theme === 'light'

  // 1. Detección automática de grupos de materiales en el diseño 3D
  const materialGroups = useMemo(() => detectMaterialGroups(cabinets), [cabinets])
  const [selectedThickness, setSelectedThickness] = useState<number>(18)

  // Opciones de configuración de la Lámina / Tablero
  const [sheetFormat, setSheetFormat] = useState<string>('2440x1220')
  const [sheetWidth, setSheetWidth] = useState(2440)   // mm (Largo eje X)
  const [sheetHeight, setSheetHeight] = useState(1220) // mm (Ancho eje Y)
  const [kerf, setKerf] = useState(3.2) // Espesor de corte de sierra en mm
  const [margin, setMargin] = useState(10) // Margen de refilado perimetral en mm
  const [respectGrain, setRespectGrain] = useState(true) // Respetar veta longitudinal
  const [activeSheetIndex, setActiveSheetIndex] = useState(0) // Hoja activa (0..N-1)
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null)
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null)

  // Modal / Diálogo para agregar un retal de taller
  const [showAddScrapModal, setShowAddScrapModal] = useState(false)
  const [scrapNameInput, setScrapNameInput] = useState('Retal Taller')
  const [scrapWInput, setScrapWInput] = useState(1400)
  const [scrapHInput, setScrapHInput] = useState(700)

  // Conversor de unidades de carpintería tradicional de madera maciza
  const [showWoodConverter, setShowWoodConverter] = useState(false)
  const [woodVaras, setWoodVaras] = useState(4)     // varas de largo (ej: 4 varas = 3344mm)
  const [woodInchesW, setWoodInchesW] = useState(8) // pulgadas de ancho (ej: 8" = 203.2mm)
  const [woodInchesT, setWoodInchesT] = useState(1) // pulgadas de espesor (ej: 1" = 25.4mm)

  // Zoom del Canvas de la Mesa de Trabajo
  const [zoomLevel, setZoomLevel] = useState(1.0)
  // Visualizar taladros CNC y ranuras de trasera directamente sobre el plano
  const [showCncDrills, setShowCncDrills] = useState(true)
  const [showSidebar, setShowSidebar] = useState(true)
  const [sidebarTab, setSidebarTab] = useState<'sheet' | 'all' | 'scraps'>('sheet')

  const printRef = useRef<HTMLDivElement>(null)

  // Manejar cambio de pestaña de material
  const handleSelectMaterial = (thickness: number) => {
    setSelectedThickness(thickness)
    setActiveSheetIndex(0)
    if (thickness >= 25) {
      // Madera maciza
      setSheetFormat('2500x800')
      setSheetWidth(2500)
      setSheetHeight(800)
    } else {
      // Melamina o MDF
      setSheetFormat('2440x1220')
      setSheetWidth(2440)
      setSheetHeight(1220)
    }
  }

  // Stock disponible según el material activo
  const currentStockAvailable = useMemo(() => {
    if (selectedThickness === 18) return workshopStock.melamina18Stock
    if (selectedThickness === 6) return workshopStock.mdf6Stock
    if (selectedThickness >= 25) return workshopStock.maderaStock
    return 10
  }, [selectedThickness, workshopStock])

  // Modificar stock en almacén para el material activo
  const handleUpdateStock = (delta: number) => {
    const next = Math.max(0, currentStockAvailable + delta)
    if (selectedThickness === 18) {
      updateWorkshopStock({ melamina18Stock: next })
    } else if (selectedThickness === 6) {
      updateWorkshopStock({ mdf6Stock: next })
    } else if (selectedThickness >= 25) {
      updateWorkshopStock({ maderaStock: next })
    }
  }

  // Manejar cambio de preset comercial o de madera maciza
  const handleFormatChange = (preset: string) => {
    setSheetFormat(preset)
    if (preset === '2440x1220') {
      setSheetWidth(2440)
      setSheetHeight(1220)
    } else if (preset === '2800x2070') {
      setSheetWidth(2800)
      setSheetHeight(2070)
    } else if (preset === '2600x1830') {
      setSheetWidth(2600)
      setSheetHeight(1830)
    } else if (preset === '2500x800') {
      setSheetWidth(2500)
      setSheetHeight(800)
    } else if (preset === '2000x600') {
      setSheetWidth(2000)
      setSheetHeight(600)
    } else if (preset === '1800x450') {
      setSheetWidth(1800)
      setSheetHeight(450)
    }
  }

  // Cambio numérico directo de medidas
  const handleWidthChange = (val: number) => {
    const w = Math.max(200, Math.min(8000, val))
    setSheetWidth(w)
    setSheetFormat('custom')
  }

  const handleHeightChange = (val: number) => {
    const h = Math.max(100, Math.min(4000, val))
    setSheetHeight(h)
    setSheetFormat('custom')
  }

  // Ajustes por pasos rápidos (+100mm, -100mm, etc.)
  const stepWidth = (delta: number) => {
    handleWidthChange(sheetWidth + delta)
  }

  const stepHeight = (delta: number) => {
    handleHeightChange(sheetHeight + delta)
  }

  // Aplicar conversión de madera tradicional a mm
  const handleApplyWoodUnits = () => {
    const res = convertWoodUnitsToMm(woodVaras, woodInchesW, woodInchesT)
    setSheetWidth(res.lengthMm)
    setSheetHeight(res.widthMm)
    setSheetFormat('custom')
    setShowWoodConverter(false)
    addLog('info', `Panelizer: Dimensiones de madera fijadas a ${res.lengthMm}×${res.widthMm}mm (${woodVaras} varas × ${woodInchesW}" × ${woodInchesT}").`)
  }

  // Guardar un nuevo retal en el almacén de taller
  const handleSaveScrap = () => {
    if (scrapWInput <= 0 || scrapHInput <= 0) return
    addWorkshopScrap({
      name: scrapNameInput.trim() || 'Retal Sobrante',
      length: scrapWInput,
      width: scrapHInput,
      thickness: selectedThickness,
    })
    setShowAddScrapModal(false)
    setScrapNameInput('Retal Taller')
  }

  // Retales disponibles compatibles con el espesor activo
  const applicableScraps = useMemo(() => {
    return workshopStock.scraps
      .filter((s) => s.thickness === selectedThickness)
      .map((s) => ({
        id: s.id,
        name: s.name,
        length: s.length,
        width: s.width,
        thickness: s.thickness,
      }))
  }, [workshopStock.scraps, selectedThickness])

  // Cálculo del Nesting 2D en tiempo real con las medidas actuales y filtro de material
  const nestingResult = useMemo(() => {
    const opts: NestingOptions = {
      sheetWidth,
      sheetHeight,
      kerf,
      margin,
      respectGrain,
      thicknessFilter: selectedThickness,
      customScraps: applicableScraps,
      stockAvailable: currentStockAvailable,
    }
    return computeNesting(cabinets, opts)
  }, [cabinets, sheetWidth, sheetHeight, kerf, margin, respectGrain, selectedThickness, applicableScraps, currentStockAvailable])

  // Despiece total de todas las piezas con el número de lámina donde se ubicaron
  const allPartsWithSheet = useMemo(() => {
    const list: { part: PlacedPart; sheetIndex: number }[] = []
    nestingResult.sheets.forEach((s) => {
      s.placements.forEach((p) => {
        list.push({ part: p, sheetIndex: s.sheetIndex })
      })
    })
    return list
  }, [nestingResult])

  if (activeModal !== 'nesting_cut_map') return null

  // Hoja activa protegida por índice
  const currentSheet = nestingResult.sheets[activeSheetIndex] || nestingResult.sheets[0]

  // Paleta de colores temáticos para las piezas del plano
  const getPartColor = (part: PlacedPart, isSelected: boolean, isHovered: boolean) => {
    if (isSelected) return isLight ? '#93c5fd' : '#1e40af'
    if (isHovered) return isLight ? '#bfdbfe' : '#1e3a8a'

    if (part.partType === 'puerta') return isLight ? '#fde047' : '#854d0e'
    if (part.partType === 'cajon') return isLight ? '#fdba74' : '#9a3412'
    if (part.partType === 'lateral_izq' || part.partType === 'lateral_der' || part.partType === 'division_vertical')
      return isLight ? '#bfdbfe' : '#1e3a8a'
    if (part.partType === 'estante' || part.partType === 'suelo' || part.partType === 'techo')
      return isLight ? '#bbf7d0' : '#14532d'
    if (part.partType === 'trasera') return isLight ? '#e2e8f0' : '#334155'
    return isLight ? '#e5e7eb' : '#4b5563'
  }

  const getPartBorder = (part: PlacedPart, isSelected: boolean, isHovered: boolean) => {
    if (isSelected) return '#1d4ed8'
    if (isHovered) return '#2563eb'
    if (part.partType === 'puerta') return isLight ? '#ca8a04' : '#eab308'
    if (part.partType === 'cajon') return isLight ? '#ea580c' : '#f97316'
    if (part.partType === 'lateral_izq' || part.partType === 'lateral_der' || part.partType === 'division_vertical')
      return isLight ? '#2563eb' : '#60a5fa'
    if (part.partType === 'estante' || part.partType === 'suelo' || part.partType === 'techo')
      return isLight ? '#16a34a' : '#4ade80'
    return isLight ? '#64748b' : '#94a3b8'
  }

  // Imprimir plano de corte para taller
  const handlePrint = () => {
    window.print()
    addLog('info', 'Panelizer: Enviando plano de corte a la impresora.')
  }

  // Cálculo de espacio libre / retal del tablero actual
  const freeAreaM2 = currentSheet
    ? Math.max(0, Number((currentSheet.sheetAreaM2 - currentSheet.usedAreaM2).toFixed(2)))
    : 0

  // Dimensiones del canvas con márgenes generosos para cotas
  const activeW = currentSheet?.sheetWidth || sheetWidth
  const activeH = currentSheet?.sheetHeight || sheetHeight
  const padLeft = 240
  const padTop = 200
  const padRight = 160
  const padBottom = 160

  const viewBoxWidth = activeW + padLeft + padRight
  const viewBoxHeight = activeH + padTop + padBottom

  return (
    <div
      ref={printRef}
      className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
        isLight
          ? 'bg-white border-slate-300 text-slate-800'
          : 'bg-[#12141a] text-slate-200'
      } select-none animate-in fade-in duration-150`}
    >
      {/* ── 1. ENCABEZADO SUPERIOR PRINCIPAL & ACCIONES A PANTALLA COMPLETA ── */}
      <div className={`flex items-center justify-between px-6 py-2.5 border-b shrink-0 ${
        isLight ? 'bg-slate-50 border-slate-200 shadow-xs' : 'bg-[#181b24] border-slate-800'
      }`}>
        {/* Título, Botón Volver & Badges Globales */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={closeModal}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-600/10 hover:bg-amber-600 text-amber-400 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="Volver al espacio de trabajo 3D (Escape)"
          >
            <span className="text-sm">←</span>
            <span>Volver al Modelo 3D</span>
          </button>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex items-center gap-3">
            <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-lg shadow-xs border ${
              isLight ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-amber-900/50 border-amber-600/60 text-amber-300'
            }`}>
              📐
            </div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold tracking-wide">
                Optimizador de Corte 2D & Nesting CNC (Panelizer)
              </h2>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border font-mono ${
                nestingResult.overallEfficiencyPercent >= 80
                  ? isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-950/60 text-emerald-300 border-emerald-600'
                  : isLight ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-amber-950/60 text-amber-300 border-amber-600'
              }`}>
                Aprovechamiento: {nestingResult.overallEfficiencyPercent}%
              </span>
              <span className={`text-[11px] font-mono px-2 py-0.5 rounded-md border font-bold ${
                isLight ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-blue-950/40 text-blue-300 border-blue-800'
              }`}>
                {nestingResult.totalSheets} {nestingResult.totalSheets === 1 ? 'Lámina' : 'Láminas'} Requeridas
              </span>
            </div>
          </div>
        </div>

          {/* Botones de Acción */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSidebar(!showSidebar)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                showSidebar
                  ? isLight ? 'bg-slate-200 border-slate-300 text-slate-800' : 'bg-slate-700 border-slate-600 text-white'
                  : isLight ? 'bg-white border-slate-300 text-slate-600' : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
              title="Mostrar u Ocultar Panel Lateral de Piezas y Despiece"
            >
              <span>📋</span>
              <span>{showSidebar ? 'Ocultar Despiece' : 'Ver Despiece'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportCutListExcel(cabinets)
                addLog('success', 'Panelizer: Exportado archivo Excel (.xlsx) con lista de corte, BOM y stock.')
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors cursor-pointer"
              title="Descargar Lista de Corte y BOM en Excel (.xlsx)"
            >
              <span>📗</span>
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!currentSheet) return
                const dxf = dxfCncExporter.generateSheetDxf(currentSheet, cabinets)
                dxfCncExporter.downloadDxf(dxf, `KUBRION_Nesting_Lamina_${currentSheet.sheetIndex}.dxf`)
                addLog('success', `Nesting CNC: Exportado archivo DXF de Lámina #${currentSheet.sheetIndex} con capas de corte y mecanizados.`)
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-xs transition-colors cursor-pointer"
              title="Descargar archivo DXF de esta Lámina Completa para router CNC Nesting (AutoCAD, Biesse, Homag, Vectric)"
            >
              <span>📐</span>
              <span>DXF Lámina</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const dxf = dxfCncExporter.generateAllPanelsCatalogDxf(cabinets)
                dxfCncExporter.downloadDxf(dxf, `KUBRION_Despiece_Mecanizados_CNC.dxf`)
                addLog('success', 'Nesting CNC: Exportado catálogo DXF con todas las piezas y taladros de ensamble Sistema 32.')
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-colors cursor-pointer"
              title="Descargar archivo DXF con todas las piezas organizadas en 2D con mecanizados (Sistema 32, bisagras, ranuras)"
            >
              <span>📦</span>
              <span>DXF Piezas</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
              }`}
              title="Imprimir Plano Técnico para Taller"
            >
              <span>🖨️</span>
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={closeModal}
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer text-sm font-bold ${
                isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── 2. PESTAÑAS MULTI-MATERIAL DETECTADAS EN EL PROYECTO ── */}
        <div className={`flex items-center justify-between px-5 py-1.5 border-b text-xs shrink-0 ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#15171d] border-slate-800'
        }`}>
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            <span className="font-bold opacity-70 text-[11px] whitespace-nowrap">Material a Cortar:</span>
            {materialGroups.map((grp) => {
              const isSelected = selectedThickness === grp.thickness
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleSelectMaterial(grp.thickness)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                      : isLight
                        ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-200'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>{grp.icon}</span>
                  <span>{grp.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 font-bold'
                  }`}>
                    {grp.partCount} pzs
                  </span>
                </button>
              )
            })}
          </div>

          {/* Botones de Retal y Madera Tradicional */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddScrapModal(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 cursor-pointer"
              title="Añadir un retal de taller para aprovecharlo antes de abrir láminas nuevas"
            >
              <span>♻️</span>
              <span>+ Añadir Retal</span>
              {applicableScraps.length > 0 && (
                <span className="px-1.5 rounded-full bg-amber-500/30 text-[10px]">
                  {applicableScraps.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowWoodConverter(!showWoodConverter)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 cursor-pointer"
              title="Conversor de tablas de madera en varas y pulgadas a milímetros"
            >
              <span>🌲</span>
              <span>Varas & Pulgadas</span>
            </button>
          </div>
        </div>

        {/* ── 3. BARRA DE STOCK EN ALMACÉN & BALANCE (SOBRA / FALTA MATERIAL) ── */}
        <div className={`px-5 py-2 border-b flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 ${
          nestingResult.stockStatus === 'sufficient'
            ? isLight ? 'bg-emerald-50/70 border-emerald-200' : 'bg-emerald-950/20 border-emerald-900/50'
            : isLight ? 'bg-rose-50/80 border-rose-200' : 'bg-rose-950/30 border-rose-900/50'
        }`}>
          {/* Contador de Stock en Almacén */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-bold opacity-80">📦 En Almacén / Stock:</span>
              <button
                type="button"
                onClick={() => handleUpdateStock(-5)}
                className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px] cursor-pointer"
                title="Restar 5"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStock(-1)}
                className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px] cursor-pointer"
                title="Restar 1"
              >
                -1
              </button>
              <div className="font-mono font-bold text-sm px-2 py-0.5 rounded bg-white dark:bg-slate-900 border min-w-[36px] text-center shadow-2xs">
                {currentStockAvailable}
              </div>
              <button
                type="button"
                onClick={() => handleUpdateStock(1)}
                className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px] cursor-pointer"
                title="Sumar 1"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStock(5)}
                className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px] cursor-pointer"
                title="Sumar 5"
              >
                +5
              </button>
              <span className="text-[11px] opacity-75">láminas</span>
            </div>

            <div className="h-4 border-r opacity-30" />

            {/* Semáforo de Balance */}
            {nestingResult.stockStatus === 'sufficient' ? (
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold">
                <span className="text-sm">✓</span>
                <span>Stock suficiente: Ocupas {nestingResult.totalSheets} de las {currentStockAvailable} láminas disponibles.</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-mono text-[11px]">
                  Sobran {nestingResult.surplusCount} láminas en almacén
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-bold animate-pulse">
                <span className="text-sm">⚠️</span>
                <span>Material insuficiente: Se requieren {nestingResult.totalSheets} láminas y solo tienes {currentStockAvailable} en stock.</span>
                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-800 dark:text-rose-200 font-mono text-[11px]">
                  Faltan {nestingResult.shortageCount} láminas por comprar
                </span>
              </div>
            )}
          </div>

          {/* Ocupación de material actual */}
          <div className="flex items-center gap-3 text-[11px] font-mono">
            <span>Área neta piezas: <strong>{nestingResult.totalUsedAreaM2} m²</strong></span>
            <span>Retales usados: <strong>{nestingResult.sheets.filter((s) => s.isScrap).length}</strong></span>
          </div>
        </div>

        {/* ── VENTANA FLOTANTE: CONVERSOR DE MADERAS EN VARAS & PULGADAS ── */}
        {showWoodConverter && (
          <div className={`px-5 py-2.5 border-b flex flex-wrap items-center justify-between gap-4 text-xs animate-in slide-in-from-top-2 duration-150 ${
            isLight ? 'bg-amber-50/90 border-amber-200' : 'bg-[#1e1c17] border-amber-800/60'
          }`}>
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1">
                <span>🌲</span>
                <span>Configurar Tabla de Madera Aserrada:</span>
              </span>

              {/* Varas de Largo */}
              <div className="flex items-center gap-1.5">
                <span className="font-semibold opacity-80">Largo (Varas):</span>
                <input
                  type="number"
                  min="0.5"
                  max="12"
                  step="0.5"
                  value={woodVaras}
                  onChange={(e) => setWoodVaras(Number(e.target.value))}
                  className="w-14 px-1.5 py-0.5 rounded border bg-white dark:bg-slate-900 text-center font-bold"
                />
                <span className="text-[11px] opacity-70 font-mono">({Math.round(woodVaras * 836)} mm)</span>
              </div>

              {/* Pulgadas de Ancho */}
              <div className="flex items-center gap-1.5">
                <span className="font-semibold opacity-80">Ancho (Pulgadas):</span>
                <input
                  type="number"
                  min="1"
                  max="48"
                  step="1"
                  value={woodInchesW}
                  onChange={(e) => setWoodInchesW(Number(e.target.value))}
                  className="w-14 px-1.5 py-0.5 rounded border bg-white dark:bg-slate-900 text-center font-bold"
                />
                <span className="text-[11px] opacity-70 font-mono">({Math.round(woodInchesW * 25.4)} mm)</span>
              </div>

              {/* Pulgadas de Grosor */}
              <div className="flex items-center gap-1.5">
                <span className="font-semibold opacity-80">Grosor (Pulgadas):</span>
                <input
                  type="number"
                  min="0.5"
                  max="8"
                  step="0.5"
                  value={woodInchesT}
                  onChange={(e) => setWoodInchesT(Number(e.target.value))}
                  className="w-14 px-1.5 py-0.5 rounded border bg-white dark:bg-slate-900 text-center font-bold"
                />
                <span className="text-[11px] opacity-70 font-mono">({Math.round(woodInchesT * 25.4)} mm)</span>
              </div>

              <button
                type="button"
                onClick={handleApplyWoodUnits}
                className="px-3 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer shadow-xs"
              >
                Aplicar a Mesa de Corte
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowWoodConverter(false)}
              className="text-slate-400 hover:text-slate-600 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* ── 4. BARRA DE CONTROL DIMENSIONAL (LARGO X, ANCHO Y, KERF, VETA & ZOOM) ── */}
        <div className={`flex flex-wrap items-center justify-between px-5 py-2 gap-3 border-b text-xs shrink-0 ${
          isLight ? 'bg-slate-100/90 border-slate-200' : 'bg-[#14161c] border-slate-800'
        }`}>
          {/* Controles de Dimensiones */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Formato / Material */}
            <div className="flex items-center gap-1.5">
              <span className="font-bold opacity-80">Formato / Dimensión:</span>
              <select
                value={sheetFormat}
                onChange={(e) => handleFormatChange(e.target.value)}
                className={`px-2 py-1 rounded-md border text-xs font-medium outline-hidden cursor-pointer ${
                  isLight ? 'bg-white border-slate-300 text-slate-800 shadow-2xs' : 'bg-slate-800 border-slate-600 text-slate-200 shadow-2xs'
                }`}
              >
                <option value="2440x1220">🪵 Estándar 2440 × 1220 mm (8×4 ft)</option>
                <option value="2800x2070">🪵 Maxi Europeo 2800 × 2070 mm</option>
                <option value="2600x1830">🪵 Tablero 2600 × 1830 mm</option>
                <option value="2500x800">🌲 Tablón Madera 2500 × 800 mm</option>
                <option value="2000x600">🌲 Tablón Madera 2000 × 600 mm</option>
                <option value="1800x450">🌲 Listón Estrecho 1800 × 450 mm</option>
                <option value="custom">⚙️ Medida Personalizada</option>
              </select>
            </div>

            {/* Input Numérico con Pasos: LARGO (X) */}
            <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/40 px-2 py-1 rounded-lg border border-blue-200 dark:border-blue-800/60">
              <span className="font-bold text-blue-900 dark:text-blue-300">↔ Largo (X):</span>
              <button
                type="button"
                onClick={() => stepWidth(-100)}
                className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 text-blue-800 dark:text-blue-200 font-bold text-[10px] cursor-pointer"
                title="Restar 100mm"
              >
                -100
              </button>
              <div className="flex items-center gap-1 font-mono">
                <input
                  type="number"
                  min="200"
                  max="8000"
                  step="10"
                  value={sheetWidth}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className={`w-16 px-1.5 py-0.5 rounded border text-center text-xs font-bold outline-hidden ${
                    isLight ? 'bg-white border-blue-300 text-blue-900' : 'bg-slate-900 border-blue-500 text-blue-200'
                  }`}
                  title="Largo de lámina en milímetros"
                />
                <span className="text-[11px] font-bold text-blue-700 dark:text-blue-300">mm</span>
              </div>
              <button
                type="button"
                onClick={() => stepWidth(100)}
                className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 text-blue-800 dark:text-blue-200 font-bold text-[10px] cursor-pointer"
                title="Sumar 100mm"
              >
                +100
              </button>
            </div>

            {/* Input Numérico con Pasos: ANCHO (Y) */}
            <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800/60">
              <span className="font-bold text-emerald-900 dark:text-emerald-300">↕ Ancho (Y):</span>
              <button
                type="button"
                onClick={() => stepHeight(-100)}
                className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-200 font-bold text-[10px] cursor-pointer"
                title="Restar 100mm"
              >
                -100
              </button>
              <div className="flex items-center gap-1 font-mono">
                <input
                  type="number"
                  min="100"
                  max="4000"
                  step="10"
                  value={sheetHeight}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className={`w-16 px-1.5 py-0.5 rounded border text-center text-xs font-bold outline-hidden ${
                    isLight ? 'bg-white border-emerald-300 text-emerald-900' : 'bg-slate-900 border-emerald-500 text-emerald-200'
                  }`}
                  title="Ancho de lámina en milímetros"
                />
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">mm</span>
              </div>
              <button
                type="button"
                onClick={() => stepHeight(100)}
                className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-200 font-bold text-[10px] cursor-pointer"
                title="Sumar 100mm"
              >
                +100
              </button>
            </div>

            {/* Sierra & Veta */}
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1 font-mono">
                <span className="font-semibold opacity-70">Sierra:</span>
                <input
                  type="number"
                  min="1"
                  max="8"
                  step="0.1"
                  value={kerf}
                  onChange={(e) => setKerf(Number(e.target.value))}
                  className={`w-13 px-1 py-0.5 rounded border text-center text-xs outline-hidden ${
                    isLight ? 'bg-white border-slate-300' : 'bg-slate-800 border-slate-600'
                  }`}
                />
                <span className="text-[10px] opacity-70">mm</span>
              </div>

              <label className="flex items-center gap-1.5 cursor-pointer select-none pl-1">
                <input
                  type="checkbox"
                  checked={respectGrain}
                  onChange={(e) => setRespectGrain(e.target.checked)}
                  className="rounded accent-amber-600 h-4 w-4 cursor-pointer"
                />
                <span className="font-semibold">Veta Longitudinal</span>
              </label>
            </div>
          </div>

          {/* Zoom & Vista */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono opacity-70">Escala:</span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.15))}
              className={`px-2 py-0.5 rounded border text-xs font-bold transition-colors cursor-pointer ${
                isLight ? 'bg-white hover:bg-slate-100 border-slate-300' : 'bg-slate-800 hover:bg-slate-700 border-slate-600'
              }`}
              title="Alejar Vista (-)"
            >
              −
            </button>
            <span className="font-mono text-[11px] w-12 text-center font-bold">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.15))}
              className={`px-2 py-0.5 rounded border text-xs font-bold transition-colors cursor-pointer ${
                isLight ? 'bg-white hover:bg-slate-100 border-slate-300' : 'bg-slate-800 hover:bg-slate-700 border-slate-600'
              }`}
              title="Acercar Vista (+)"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(1.0)}
              className={`px-2.5 py-0.5 rounded border text-[11px] font-bold transition-colors cursor-pointer ${
                isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'
              }`}
              title="Ajustar a Pantalla (100%)"
            >
              ⊡ Ajustar
            </button>
            <button
              type="button"
              onClick={() => setShowCncDrills(!showCncDrills)}
              className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[11px] font-bold transition-colors cursor-pointer ${
                showCncDrills
                  ? 'bg-blue-600 border-blue-500 text-white shadow-xs'
                  : isLight
                    ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'
              }`}
              title="Alternar visualización de taladros Sistema 32, bisagras y ranuras CNC en el plano de corte"
            >
              <span>🔩</span>
              <span>{showCncDrills ? 'Mecanizados CNC: ON' : 'Mecanizados CNC: OFF'}</span>
            </button>
          </div>
        </div>

        {/* ── 5. PESTAÑAS DE LÁMINAS / RETALES DE LA CORRIDA ACTUAL ── */}
        <div className={`flex flex-wrap items-center justify-between px-5 py-1.5 border-b gap-3 shrink-0 ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#171a22] border-slate-800'
        }`}>
          {/* Pestañas de Láminas y Retales */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-[65%]">
            {nestingResult.sheets.map((s, idx) => {
              const isActive = activeSheetIndex === idx
              return (
                <button
                  key={s.sheetIndex}
                  type="button"
                  onClick={() => setActiveSheetIndex(idx)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                      : isLight
                        ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <span>{s.isScrap ? '♻️ Retal' : '🪵 Lámina'} {s.sheetIndex}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : s.efficiencyPercent >= 80
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                  }`}>
                    {s.efficiencyPercent}%
                  </span>
                  <span className="text-[10px] opacity-75 font-mono">
                    ({s.placements.length} pzs)
                  </span>
                </button>
              )
            })}
          </div>

          {/* Medidor de Ocupación de la Lámina Actual */}
          {currentSheet && (
            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="font-bold opacity-80 text-[11px] hidden sm:inline">
                {currentSheet.isScrap ? `Retal: ${currentSheet.scrapName || 'Sobrante'}` : `Lámina ${activeSheetIndex + 1}`} ({activeW} × {activeH} mm):
              </span>
              <div className="w-40 h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex shadow-inner">
                <div
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${currentSheet.efficiencyPercent}%` }}
                  title={`Ocupado: ${currentSheet.usedAreaM2} m² (${currentSheet.efficiencyPercent}%)`}
                />
                <div
                  className="bg-amber-400/90 h-full transition-all duration-300"
                  style={{ width: `${currentSheet.wastePercent}%` }}
                  title={`Retal Libre: ${freeAreaM2} m² (${currentSheet.wastePercent}%)`}
                />
              </div>

              <div className="flex items-center gap-2.5 font-mono text-[11px]">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  ✓ {currentSheet.usedAreaM2} m² ({currentSheet.efficiencyPercent}%)
                </span>
                <span className="text-amber-600 dark:text-amber-400 font-bold">
                  ◻ Retal: {freeAreaM2} m² ({currentSheet.wastePercent}%)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* ── 6. ÁREA DE TRABAJO (MESA DE CORTE + PANEL DE DESPIECE) ── */}
        <div className="flex-1 flex overflow-hidden min-h-0 relative">
          {/* MESA DE CORTE AMPLIA Y CENTRADA */}
          <div className={`flex-1 overflow-auto p-4 flex flex-col items-center justify-center transition-all min-h-0 relative ${
            isLight
              ? 'bg-[#f8fafc] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px]'
              : 'bg-[#0f1115] bg-[radial-gradient(#262a33_1px,transparent_1px)] [background-size:24px_24px]'
          }`}>
            {currentSheet ? (
              <div
                className="w-full h-full flex items-center justify-center min-h-0 transition-transform duration-100"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                {/* SVG TÉCNICO CAD DE LA LÁMINA SOBRE LA MESA */}
                <svg
                  viewBox={`-${padLeft} -${padTop} ${viewBoxWidth} ${viewBoxHeight}`}
                  preserveAspectRatio="xMidYMid meet"
                  width="100%"
                  height="100%"
                  className="max-h-[calc(96vh-240px)] max-w-full drop-shadow-2xl"
                  style={{
                    width: '100%',
                    height: '100%',
                    maxHeight: 'calc(96vh - 240px)',
                    maxWidth: '100%',
                    display: 'block',
                  }}
                >
                  <defs>
                    <pattern id="retal-hatch" width="40" height="40" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="0" x2="0" y2="40" stroke={isLight ? '#cbd5e1' : '#334155'} strokeWidth="1.5" strokeDasharray="3 3" />
                    </pattern>
                  </defs>

                  {/* ── COTA SUPERIOR: LARGO DE LA LÁMINA (X) ── */}
                  <g className="select-none font-mono">
                    <line
                      x1={0}
                      y1={-55}
                      x2={currentSheet.sheetWidth}
                      y2={-55}
                      stroke={isLight ? '#0284c7' : '#38bdf8'}
                      strokeWidth="4"
                    />
                    <line x1={0} y1={-75} x2={0} y2={-35} stroke={isLight ? '#0284c7' : '#38bdf8'} strokeWidth="4" />
                    <line x1={currentSheet.sheetWidth} y1={-75} x2={currentSheet.sheetWidth} y2={-35} stroke={isLight ? '#0284c7' : '#38bdf8'} strokeWidth="4" />
                    
                    {/* Flechas técnicas */}
                    <polygon
                      points={`0,-55 25,-63 25,-47`}
                      fill={isLight ? '#0284c7' : '#38bdf8'}
                    />
                    <polygon
                      points={`${currentSheet.sheetWidth},-55 ${currentSheet.sheetWidth - 25},-63 ${currentSheet.sheetWidth - 25},-47`}
                      fill={isLight ? '#0284c7' : '#38bdf8'}
                    />

                    {/* Badge Central de Medida Largo */}
                    <rect
                      x={currentSheet.sheetWidth / 2 - 270}
                      y={-95}
                      width={540}
                      height={50}
                      rx={10}
                      fill={isLight ? '#ffffff' : '#0f172a'}
                      stroke={isLight ? '#0284c7' : '#38bdf8'}
                      strokeWidth="2.5"
                    />
                    <text
                      x={currentSheet.sheetWidth / 2}
                      y={-62}
                      textAnchor="middle"
                      fill={isLight ? '#0284c7' : '#38bdf8'}
                      fontSize="32"
                      fontWeight="bold"
                    >
                      ↔ LARGO LÁMINA: {currentSheet.sheetWidth} mm
                    </text>
                  </g>

                  {/* ── COTA LATERAL IZQUIERDA: ANCHO DE LA LÁMINA (Y) ── */}
                  <g className="select-none font-mono">
                    <line
                      x1={-55}
                      y1={0}
                      x2={-55}
                      y2={currentSheet.sheetHeight}
                      stroke={isLight ? '#059669' : '#34d399'}
                      strokeWidth="4"
                    />
                    <line x1={-75} y1={0} x2={-35} y2={0} stroke={isLight ? '#059669' : '#34d399'} strokeWidth="4" />
                    <line x1={-75} y1={currentSheet.sheetHeight} x2={-35} y2={currentSheet.sheetHeight} stroke={isLight ? '#059669' : '#34d399'} strokeWidth="4" />

                    {/* Flechas técnicas */}
                    <polygon
                      points={`-55,0 -63,25 -47,25`}
                      fill={isLight ? '#059669' : '#34d399'}
                    />
                    <polygon
                      points={`-55,${currentSheet.sheetHeight} -63,${currentSheet.sheetHeight - 25} -47,${currentSheet.sheetHeight - 25}`}
                      fill={isLight ? '#059669' : '#34d399'}
                    />

                    {/* Badge Central de Medida Ancho */}
                    <g transform={`rotate(-90, -55, ${currentSheet.sheetHeight / 2})`}>
                      <rect
                        x={-55 - 270}
                        y={currentSheet.sheetHeight / 2 - 25}
                        width={540}
                        height={50}
                        rx={10}
                        fill={isLight ? '#ffffff' : '#0f172a'}
                        stroke={isLight ? '#059669' : '#34d399'}
                        strokeWidth="2.5"
                      />
                      <text
                        x={-55}
                        y={currentSheet.sheetHeight / 2 + 8}
                        textAnchor="middle"
                        fill={isLight ? '#059669' : '#34d399'}
                        fontSize="32"
                        fontWeight="bold"
                      >
                        ↕ ANCHO LÁMINA: {currentSheet.sheetHeight} mm
                      </text>
                    </g>
                  </g>

                  {/* ── CUERPO FÍSICO DE LA LÁMINA (TABLERO O RETAL) ── */}
                  <rect
                    x={0}
                    y={0}
                    width={currentSheet.sheetWidth}
                    height={currentSheet.sheetHeight}
                    fill={currentSheet.isScrap ? (isLight ? '#fef3c7' : '#292218') : (isLight ? '#fffbeb' : '#1a1815')}
                    stroke={currentSheet.isScrap ? (isLight ? '#d97706' : '#f59e0b') : (isLight ? '#d97706' : '#b45309')}
                    strokeWidth={currentSheet.isScrap ? 8 : 6}
                    strokeDasharray={currentSheet.isScrap ? '16 8' : undefined}
                    rx={8}
                  />

                  {/* Fondo sombreado de textura retal para áreas libres */}
                  <rect
                    x={margin}
                    y={margin}
                    width={currentSheet.sheetWidth - 2 * margin}
                    height={currentSheet.sheetHeight - 2 * margin}
                    fill="url(#retal-hatch)"
                  />

                  {/* Margen perimetral de refilado de limpieza */}
                  <rect
                    x={margin}
                    y={margin}
                    width={currentSheet.sheetWidth - 2 * margin}
                    height={currentSheet.sheetHeight - 2 * margin}
                    fill="none"
                    stroke={isLight ? '#94a3b8' : '#64748b'}
                    strokeWidth="2"
                    strokeDasharray="10 8"
                  />

                  {/* Rótulo de Retal / Zona Libre del Tablero */}
                  {freeAreaM2 > 0 && (
                    <g opacity="0.65" className="select-none font-mono">
                      <rect
                        x={currentSheet.sheetWidth - 440}
                        y={currentSheet.sheetHeight - 65}
                        width={420}
                        height={45}
                        rx={6}
                        fill={isLight ? '#ffffff' : '#1e293b'}
                        stroke={isLight ? '#cbd5e1' : '#475569'}
                        strokeWidth="1.5"
                      />
                      <text
                        x={currentSheet.sheetWidth - 230}
                        y={currentSheet.sheetHeight - 35}
                        textAnchor="middle"
                        fill={isLight ? '#64748b' : '#94a3b8'}
                        fontSize="22"
                        fontWeight="bold"
                      >
                        [ RETAL LIBRE: {freeAreaM2} m² ({currentSheet.wastePercent}%) ]
                      </text>
                    </g>
                  )}

                  {/* ── PIEZAS COLOCADAS CON TIPOGRAFÍA NÍTIDA Y VISIBILIDAD MÁXIMA ── */}
                  {currentSheet.placements.map((p) => {
                    const isHovered = hoveredPartId === p.panelId
                    const isSelected = selectedPartId === p.panelId
                    const fillColor = getPartColor(p, isSelected, isHovered)
                    const borderColor = getPartBorder(p, isSelected, isHovered)

                    // Escalado dinámico inteligente de tipografía según tamaño de la pieza
                    const titleFontSize = Math.min(54, Math.max(28, Math.min(p.w / 14, p.h / 7)))
                    const dimFontSize = Math.min(42, Math.max(24, Math.min(p.w / 16, p.h / 9)))

                    return (
                      <g
                        key={p.panelId}
                        onClick={() => setSelectedPartId(p.panelId === selectedPartId ? null : p.panelId)}
                        onMouseEnter={() => setHoveredPartId(p.panelId)}
                        onMouseLeave={() => setHoveredPartId(null)}
                        className="cursor-pointer transition-all"
                      >
                        {/* Cuerpo del panel de madera */}
                        <rect
                          x={p.x}
                          y={p.y}
                          width={p.w}
                          height={p.h}
                          fill={fillColor}
                          stroke={borderColor}
                          strokeWidth={isSelected ? 6 : isHovered ? 4 : 2}
                          rx={4}
                          className="transition-all"
                        />

                        {/* Mecanizados CNC (Taladros Sistema 32, Cazoletas de Bisagra y Ranuras de Trasera) */}
                        {showCncDrills && (() => {
                          const parentCab = cabinets.find((c) => c.name === p.cabinetName)
                          const feats = getPanelMachiningFeatures(p, parentCab)
                          return (
                            <g pointerEvents="none" opacity={0.85}>
                              {feats.map((f, fIdx) => {
                                let fx = f.x || 0
                                let fy = f.y || 0
                                if (p.rotated) {
                                  fx = f.y || 0
                                  fy = p.partLength - (f.x || 0)
                                }
                                const wx = p.x + fx
                                const wy = p.y + fy

                                if (f.type === 'circle' && f.radius) {
                                  const isHinge = f.layer.includes('35MM')
                                  const isBase = f.layer.includes('BASE')
                                  const isSys32 = f.layer.includes('SYSTEM_32')
                                  const isConn = f.layer.includes('CONNECTORS')
                                  const fillColor = isHinge
                                    ? '#ef4444'
                                    : isBase
                                      ? '#f97316'
                                      : isSys32
                                        ? '#10b981'
                                        : isConn
                                          ? '#06b6d4'
                                          : '#eab308'
                                  const drawRadius = Math.max(f.radius, 4)
                                  return (
                                    <circle
                                      key={fIdx}
                                      cx={wx}
                                      cy={wy}
                                      r={drawRadius}
                                      fill={fillColor}
                                      stroke="#0f172a"
                                      strokeWidth="1.2"
                                    />
                                  )
                                }
                                if (f.type === 'rect' && f.w && f.h) {
                                  const rw = p.rotated ? f.h : f.w
                                  const rh = p.rotated ? f.w : f.h
                                  return (
                                    <rect
                                      key={fIdx}
                                      x={wx}
                                      y={wy}
                                      width={rw}
                                      height={rh}
                                      fill="#3b82f6"
                                      fillOpacity={0.35}
                                      stroke="#1d4ed8"
                                      strokeWidth="1.5"
                                      strokeDasharray="6 3"
                                    />
                                  )
                                }
                                return null
                              })}
                            </g>
                          )
                        })()}

                        {/* Líneas de corte de sierra (kerf) en rojo técnico */}
                        <rect
                          x={p.x + p.w}
                          y={p.y}
                          width={kerf}
                          height={p.h}
                          fill={isLight ? '#f87171' : '#ef4444'}
                          opacity={0.8}
                        />
                        <rect
                          x={p.x}
                          y={p.y + p.h}
                          width={p.w + kerf}
                          height={kerf}
                          fill={isLight ? '#f87171' : '#ef4444'}
                          opacity={0.8}
                        />

                        {/* Rótulo de Nombre de Pieza y Medidas */}
                        {p.w >= 120 && p.h >= 70 && (
                          <g pointerEvents="none" className="select-none">
                            <rect
                              x={p.x + p.w / 2 - Math.min(p.w * 0.42, 280)}
                              y={p.y + p.h / 2 - (titleFontSize + dimFontSize) * 0.75}
                              width={Math.min(p.w * 0.84, 560)}
                              height={(titleFontSize + dimFontSize) * 1.5}
                              rx={6}
                              fill={isLight ? '#ffffff' : '#0f172a'}
                              opacity={0.9}
                              stroke={borderColor}
                              strokeWidth="1.5"
                            />

                            <text
                              x={p.x + p.w / 2}
                              y={p.y + p.h / 2 - titleFontSize * 0.35}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fontSize={titleFontSize}
                              fontWeight="bold"
                              fill={isLight ? '#0f172a' : '#f8fafc'}
                              className="font-sans"
                            >
                              {p.name.replace(/_/g, ' ').substring(0, 28)}
                            </text>

                            <text
                              x={p.x + p.w / 2}
                              y={p.y + p.h / 2 + dimFontSize * 0.75}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fontSize={dimFontSize}
                              fontFamily="monospace"
                              fontWeight="bold"
                              fill={isLight ? '#1e293b' : '#38bdf8'}
                            >
                              {p.w} × {p.h} mm
                            </text>

                            {p.rotated && (
                              <text
                                x={p.x + p.w / 2}
                                y={p.y + p.h / 2 + dimFontSize * 1.8}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={Math.max(18, dimFontSize * 0.65)}
                                fontFamily="monospace"
                                fill="#d97706"
                                fontWeight="bold"
                              >
                                (Rotada 90°)
                              </text>
                            )}
                          </g>
                        )}
                      </g>
                    )
                  })}
                </svg>
              </div>
            ) : (
              <div className="text-center opacity-60 text-sm my-auto">
                No hay paneles cargados para este material ({selectedThickness}mm).
              </div>
            )}
          </div>

          {/* ── 7. SIDEBAR LATERAL DERECHO: DESPIECE & GESTIÓN DE RETALES ── */}
          {showSidebar && (
            <div className={`w-88 border-l flex flex-col shrink-0 min-h-0 h-full animate-in slide-in-from-right-4 duration-150 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#1c1f26] border-slate-800'
            }`}>
              {/* Pestañas del Panel Lateral (Lámina / Despiece Total / Retales) */}
              <div className={`p-2 border-b flex gap-1 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#222630] border-slate-800'
              }`}>
                <button
                  type="button"
                  onClick={() => setSidebarTab('sheet')}
                  className={`flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    sidebarTab === 'sheet'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : isLight ? 'text-slate-600 hover:bg-slate-200' : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  Lámina ({currentSheet?.placements.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('all')}
                  className={`flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    sidebarTab === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : isLight ? 'text-slate-600 hover:bg-slate-200' : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  Total ({nestingResult.totalParts})
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('scraps')}
                  className={`flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    sidebarTab === 'scraps'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : isLight ? 'text-slate-600 hover:bg-slate-200' : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  Retales ({applicableScraps.length})
                </button>
              </div>

              {/* Lista Deslizable según Pestaña Activa */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2 min-h-0">
                {sidebarTab === 'sheet' && (
                  /* Piezas en la lámina activa */
                  currentSheet?.placements.map((p, idx) => {
                    const isHovered = hoveredPartId === p.panelId
                    const isSelected = selectedPartId === p.panelId

                    return (
                      <div
                        key={p.panelId}
                        onClick={() => setSelectedPartId(isSelected ? null : p.panelId)}
                        onMouseEnter={() => setHoveredPartId(p.panelId)}
                        onMouseLeave={() => setHoveredPartId(null)}
                        className={`p-2 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-blue-500 bg-blue-50/70 border-blue-400 dark:bg-blue-950/60'
                            : isHovered
                              ? 'bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700'
                              : isLight
                                ? 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                                : 'bg-slate-900/40 border-slate-800 hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-3 h-3 rounded-xs shrink-0 border"
                              style={{
                                backgroundColor: getPartColor(p, isSelected, isHovered),
                                borderColor: getPartBorder(p, isSelected, isHovered),
                              }}
                            />
                            <span className="text-xs font-bold truncate">
                              {idx + 1}. {p.name.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200/60 dark:bg-slate-800 font-bold shrink-0">
                            {p.partType}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-mono opacity-80 pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                          <span>Medida: <strong>{p.w} × {p.h} mm</strong></span>
                          <div className="flex items-center gap-1.5">
                            <span>{p.thickness}mm</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                const singleExp = new (dxfCncExporter.constructor as any)()
                                const singleDxf = singleExp.generateSheetDxf(
                                  {
                                    sheetIndex: 1,
                                    sheetWidth: p.w + 60,
                                    sheetHeight: p.h + 60,
                                    placements: [{ ...p, x: 30, y: 30 }],
                                    usedAreaM2: (p.w * p.h) / 1000000,
                                    sheetAreaM2: ((p.w + 60) * (p.h + 60)) / 1000000,
                                    efficiencyPercent: 100,
                                    wastePercent: 0,
                                    cutsLengthMeters: 0,
                                  },
                                  cabinets
                                )
                                singleExp.downloadDxf(singleDxf, `KUBRION_${p.name}.dxf`)
                                addLog('success', `DXF CNC: Descargada pieza ${p.name}.dxf con mecanizados.`)
                              }}
                              title="Descargar archivo DXF de esta pieza con sus taladros y ranuras CNC"
                              className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer shadow-xs"
                            >
                              DXF
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono opacity-60 mt-0.5">
                          <span>Pos: X={p.x}, Y={p.y}</span>
                          {p.rotated && <span className="text-amber-500 font-bold">Veta Girada</span>}
                        </div>
                      </div>
                    )
                  })
                )}

                {sidebarTab === 'all' && (
                  /* Despiece Total del Material */
                  allPartsWithSheet.map((item, idx) => {
                    const p = item.part
                    const isHovered = hoveredPartId === p.panelId
                    const isSelected = selectedPartId === p.panelId

                    return (
                      <div
                        key={p.panelId}
                        onClick={() => {
                          setActiveSheetIndex(item.sheetIndex - 1)
                          setSelectedPartId(p.panelId)
                        }}
                        onMouseEnter={() => setHoveredPartId(p.panelId)}
                        onMouseLeave={() => setHoveredPartId(null)}
                        className={`p-2 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-blue-500 bg-blue-50/70 border-blue-400 dark:bg-blue-950/60'
                            : isHovered
                              ? 'bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700'
                              : isLight
                                ? 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/70'
                                : 'bg-slate-900/40 border-slate-800 hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-3 h-3 rounded-xs shrink-0 border"
                              style={{
                                backgroundColor: getPartColor(p, isSelected, isHovered),
                                borderColor: getPartBorder(p, isSelected, isHovered),
                              }}
                            />
                            <span className="text-xs font-bold truncate">
                              {idx + 1}. {p.name.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 font-bold shrink-0">
                            Lámina {item.sheetIndex}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-mono opacity-80 pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                          <span>Medida: <strong>{p.w} × {p.h} mm</strong></span>
                          <div className="flex items-center gap-1.5">
                            <span>{p.thickness}mm</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                const singleExp = new (dxfCncExporter.constructor as any)()
                                const singleDxf = singleExp.generateSheetDxf(
                                  {
                                    sheetIndex: 1,
                                    sheetWidth: p.w + 60,
                                    sheetHeight: p.h + 60,
                                    placements: [{ ...p, x: 30, y: 30 }],
                                    usedAreaM2: (p.w * p.h) / 1000000,
                                    sheetAreaM2: ((p.w + 60) * (p.h + 60)) / 1000000,
                                    efficiencyPercent: 100,
                                    wastePercent: 0,
                                    cutsLengthMeters: 0,
                                  },
                                  cabinets
                                )
                                singleExp.downloadDxf(singleDxf, `KUBRION_${p.name}.dxf`)
                                addLog('success', `DXF CNC: Descargada pieza ${p.name}.dxf con mecanizados.`)
                              }}
                              title="Descargar archivo DXF de esta pieza con sus taladros y ranuras CNC"
                              className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer shadow-xs"
                            >
                              DXF
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}

                {sidebarTab === 'scraps' && (
                  /* Lista de Retales Disponibles en Taller */
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold pb-1 border-b">
                      <span>Retales para {selectedThickness}mm:</span>
                      <button
                        type="button"
                        onClick={() => setShowAddScrapModal(true)}
                        className="text-amber-600 hover:underline text-[11px] cursor-pointer"
                      >
                        + Nuevo Retal
                      </button>
                    </div>

                    {applicableScraps.length === 0 ? (
                      <div className="text-center py-6 text-xs opacity-60">
                        No hay retales guardados para {selectedThickness}mm.
                      </div>
                    ) : (
                      applicableScraps.map((s, idx) => (
                        <div
                          key={s.id}
                          className={`p-2 rounded-xl border flex items-center justify-between ${
                            isLight ? 'bg-amber-50/50 border-amber-200' : 'bg-amber-950/20 border-amber-800/40'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                              {idx + 1}. {s.name}
                            </div>
                            <div className="text-[11px] font-mono opacity-80">
                              {s.length} × {s.width} mm • {s.thickness}mm
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeWorkshopScrap(s.id)}
                            className="text-rose-500 hover:text-rose-700 text-xs px-2 py-1 cursor-pointer"
                            title="Eliminar retal"
                          >
                            ✕
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Resumen Financiero & Balance del Material */}
              {currentSheet && (
                <div className={`p-3 border-t text-xs font-mono space-y-1.5 shrink-0 ${
                  isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-[#15171d] border-slate-800 text-slate-300'
                }`}>
                  <div className="flex justify-between">
                    <span>Láminas Consumidas:</span>
                    <strong>{nestingResult.totalSheets} {nestingResult.totalSheets === 1 ? 'lámina' : 'láminas'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Stock Disponible:</span>
                    <strong className={nestingResult.stockStatus === 'sufficient' ? 'text-emerald-600' : 'text-rose-600'}>
                      {currentStockAvailable} láminas ({nestingResult.stockStatus === 'sufficient' ? `Sobran ${nestingResult.surplusCount}` : `Faltan ${nestingResult.shortageCount}`})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Área Útil Cortada:</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{nestingResult.totalUsedAreaM2} m²</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Corte Lineal Sierra:</span>
                    <strong>{currentSheet.cutsLengthMeters} metros</strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── 8. BARRA INFERIOR DE ESTADO & LEYENDA (COMPACTA) ── */}
        <div className={`flex flex-wrap items-center justify-between px-5 py-2 border-t text-xs shrink-0 ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#1b1e26] border-slate-800'
        }`}>
          {/* Leyenda de categorías */}
          <div className="flex flex-wrap items-center gap-3.5 text-[11px]">
            <span className="font-semibold opacity-70">Categorías:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-xs border" style={{ backgroundColor: isLight ? '#bfdbfe' : '#1e3a8a', borderColor: '#2563eb' }} />
              <span>Costados / Divisiones</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-xs border" style={{ backgroundColor: isLight ? '#bbf7d0' : '#14532d', borderColor: '#16a34a' }} />
              <span>Suelos / Baladas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-xs border" style={{ backgroundColor: isLight ? '#fde047' : '#854d0e', borderColor: '#ca8a04' }} />
              <span>Puertas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-xs border" style={{ backgroundColor: isLight ? '#fdba74' : '#9a3412', borderColor: '#ea580c' }} />
              <span>Cajones</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-xs border" style={{ backgroundColor: isLight ? '#e2e8f0' : '#334155', borderColor: '#64748b' }} />
              <span>Traseras</span>
            </div>
          </div>

          {/* Estadísticas Globales del Lote */}
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span>Material: <strong>{selectedThickness}mm</strong></span>
            <span>Piezas del Lote: <strong>{nestingResult.totalParts}</strong></span>
            <span>Aprovechamiento: <strong>{nestingResult.overallEfficiencyPercent}%</strong></span>
          </div>
        </div>

      {/* ── MODAL FLOTANTE: AÑADIR RETAL DE TALLER ── */}
      {showAddScrapModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4">
          <div className={`w-full max-w-md p-5 rounded-2xl shadow-2xl border space-y-4 ${
            isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-[#1e222b] border-slate-700 text-slate-200'
          }`}>
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span>♻️</span>
                <span>Añadir Retal / Sobrante de Taller</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddScrapModal(false)}
                className="text-slate-400 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs opacity-70">
              Registra un retal disponible en tu almacén. El optimizador colocará piezas en él antes de cortar láminas nuevas.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Nombre o Ubicación del Retal:</label>
                <input
                  type="text"
                  value={scrapNameInput}
                  onChange={(e) => setScrapNameInput(e.target.value)}
                  placeholder="ej. Sobrante Roble Estante"
                  className="w-full px-2.5 py-1.5 rounded border bg-transparent font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">↔ Largo (mm):</label>
                  <input
                    type="number"
                    min="100"
                    max="6000"
                    value={scrapWInput}
                    onChange={(e) => setScrapWInput(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded border bg-transparent font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">↕ Ancho (mm):</label>
                  <input
                    type="number"
                    min="100"
                    max="4000"
                    value={scrapHInput}
                    onChange={(e) => setScrapHInput(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded border bg-transparent font-mono font-bold"
                  />
                </div>
              </div>

              <div className="text-[11px] opacity-75 font-mono pt-1">
                Material asociado: <strong>{selectedThickness}mm</strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowAddScrapModal(false)}
                className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveScrap}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                Guardar en Almacén
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
