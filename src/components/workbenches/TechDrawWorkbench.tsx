import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { useDocumentStore } from '../../core/documentStore'

export interface TechDrawCustomDimension {
  id: string
  x1: number // Coordenadas en hoja SVG (0..842 / 0..595)
  y1: number
  x2: number
  y2: number
  offset: number // Distancia perpendicular de la línea de cota
  orientation: 'horizontal' | 'vertical' | 'aligned'
  nominalMm: number // Valor nominal en milímetros reales
  customLabel?: string // Etiqueta descriptiva opcional
  color?: string
}

type DimTool = 'select' | 'dim_horiz' | 'dim_vert' | 'dim_aligned'

export function TechDrawWorkbench() {
  const bodies = useDocumentStore((s) => s.bodies)
  const primitives = useDocumentStore((s) => s.primitives)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const addLog = useDocumentStore((s) => s.addLog)
  const theme = useDocumentStore((s) => s.theme)
  const showLeftSidebar = useDocumentStore((s) => s.showLeftSidebar)

  const [sheetScale, setSheetScale] = useState('1:15')
  const [sheetFormat, setSheetFormat] = useState<'A4' | 'A3'>('A4')
  const [showDimensions, setShowDimensions] = useState(true)
  const [viewMode, setViewMode] = useState<'interior' | 'doors'>('interior')
  const [zoomLevel, setZoomLevel] = useState(0.85)
  const [isPanning, setIsPanning] = useState(false)

  // ── ESTADO PARA ACOTACIÓN MANUAL PERSONALIZADA ──
  const [activeTool, setActiveTool] = useState<DimTool>('select')
  const [firstPoint, setFirstPoint] = useState<{ x: number; y: number } | null>(null)
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number; snapped: boolean; label?: string } | null>(null)
  const [selectedDimId, setSelectedDimId] = useState<string | null>(null)

  const printRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })

  // Dimensiones en px de la lámina según formato ISO
  const sheetW = sheetFormat === 'A3' ? 1120 : 842
  const sheetH = sheetFormat === 'A3' ? 792 : 595

  // Ajuste inteligente del zoom para que la lámina ISO quepa 100% visible
  const fitToScreen = useCallback(() => {
    if (!containerRef.current) return
    const availW = containerRef.current.clientWidth - 40
    const availH = containerRef.current.clientHeight - 40
    if (availW <= 100 || availH <= 100) return
    const fitZoom = Math.max(0.25, Math.min(availW / sheetW, availH / sheetH, 1.15))
    setZoomLevel(Math.round(fitZoom * 100) / 100)
    setPan({ x: 0, y: 0 })
  }, [sheetW, sheetH])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    fitToScreen()
    const timer = setTimeout(fitToScreen, 100)

    const observer = new ResizeObserver(() => {
      fitToScreen()
    })
    observer.observe(container)

    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [fitToScreen, showLeftSidebar, sheetFormat])

  // Zoom fluido con rueda de ratón
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.08 : 0.92
      setZoomLevel((prev) => {
        const next = Math.max(0.2, Math.min(3.5, prev * factor))
        return Math.round(next * 100) / 100
      })
    }

    container.addEventListener('wheel', handleWheel, { passive: false })
    return () => container.removeEventListener('wheel', handleWheel)
  }, [])

  // Desplazamiento panorámico (Pan) con Botón Derecho o Central
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || e.button === 2) {
      e.preventDefault()
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {}
      setIsPanning(true)
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      }
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return
    const dx = e.clientX - panStartRef.current.x
    const dy = e.clientY - panStartRef.current.y
    setPan({
      x: panStartRef.current.panX + dx,
      y: panStartRef.current.panY + dy,
    })
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanning) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {}
      setIsPanning(false)
    }
  }

  // Modelo activo prioritario
  const activeCab = cabinets[0]
  const activeBody = bodies[0]
  const activePrim = primitives[0]

  const padFeature = activeBody?.features.find((f) => f.type === 'pad')

  // Dimensiones del modelo en mm
  const modelW = activeCab ? activeCab.width : padFeature?.parameters.width || activePrim?.dimensions.length || 1800
  const modelH = activeCab ? activeCab.height : padFeature?.parameters.height || activePrim?.dimensions.height || 2200
  const modelD = activeCab ? activeCab.depth : padFeature?.parameters.length || activePrim?.dimensions.width || 600

  // Datos específicos de carpintería
  const plinthH = activeCab?.plinthHeight || 80
  const thickness = activeCab?.thickness || 18
  const leftModW = activeCab ? Math.round((modelW * 1100) / 1800) : 1100
  const rightModW = modelW - leftModW

  // Factor de escala visual para la lámina ISO A4 (842 × 595 pt)
  const scale = useMemo(() => {
    if (sheetScale === '1:10') return 0.095
    if (sheetScale === '1:15') return 0.075
    if (sheetScale === '1:20') return 0.06
    if (sheetScale === '1:25') return 0.048
    return 0.075
  }, [sheetScale])

  // Ancho y alto escalados
  const dw = modelW * scale
  const dh = modelH * scale
  const dd = modelD * scale
  const dPlinth = plinthH * scale
  const dThick = Math.max(1.8, thickness * scale)
  const dLeftMod = leftModW * scale
  const dRightMod = rightModW * scale

  // Puntos magnéticos (Snap points) de alta precisión para acotación
  const snapPoints = useMemo(() => {
    const pts: { x: number; y: number; label?: string }[] = []

    // 1. Vista Frontal (105, 65)
    const fx = 105
    const fy = 65

    pts.push({ x: fx, y: fy, label: 'Esquina Sup-Izq' })
    pts.push({ x: fx + dw, y: fy, label: 'Esquina Sup-Der' })
    pts.push({ x: fx, y: fy + dh, label: 'Base Izq' })
    pts.push({ x: fx + dw, y: fy + dh, label: 'Base Der' })

    pts.push({ x: fx, y: fy + dh - dPlinth, label: 'Zócalo Izq' })
    pts.push({ x: fx + dw, y: fy + dh - dPlinth, label: 'Zócalo Der' })

    pts.push({ x: fx + dThick, y: fy, label: 'Costado Izq Interior' })
    pts.push({ x: fx + dw - dThick, y: fy, label: 'Costado Der Interior' })
    pts.push({ x: fx + dThick, y: fy + dh - dPlinth - dThick, label: 'Suelo Izq Interior' })
    pts.push({ x: fx + dw - dThick, y: fy + dh - dPlinth - dThick, label: 'Suelo Der Interior' })

    pts.push({ x: fx + dLeftMod, y: fy, label: 'Montante Central Sup' })
    pts.push({ x: fx + dLeftMod, y: fy + dh - dPlinth - dThick, label: 'Montante Central Inf' })

    if (activeCab && viewMode === 'interior') {
      const altilloY = fy + dThick + 350 * scale
      pts.push({ x: fx + dThick, y: altilloY, label: 'Altillo Izq' })
      pts.push({ x: fx + dLeftMod - dThick / 2, y: altilloY, label: 'Altillo Der' })

      const cajoneraTopY = fy + dh - dPlinth - dThick - 380 * scale
      pts.push({ x: fx + dThick, y: cajoneraTopY, label: 'Tapa Cajonera Izq' })
      pts.push({ x: fx + dLeftMod - dThick / 2, y: cajoneraTopY, label: 'Tapa Cajonera Der' })

      for (let i = 1; i <= 4; i++) {
        const shelfY = fy + dThick + i * 360 * scale
        pts.push({ x: fx + dLeftMod + dThick / 2, y: shelfY, label: `Balda ${i} Izq` })
        pts.push({ x: fx + dw - dThick, y: shelfY, label: `Balda ${i} Der` })
      }
    }

    // 2. Vista Superior (105, 65 + dh + 52)
    const tx = 105
    const ty = 65 + dh + 52
    pts.push({ x: tx, y: ty, label: 'Planta Sup-Izq' })
    pts.push({ x: tx + dw, y: ty, label: 'Planta Sup-Der' })
    pts.push({ x: tx, y: ty + dd, label: 'Planta Inf-Izq' })
    pts.push({ x: tx + dw, y: ty + dd, label: 'Planta Inf-Der' })
    pts.push({ x: tx + dLeftMod, y: ty, label: 'Planta Montante Sup' })
    pts.push({ x: tx + dLeftMod, y: ty + dd, label: 'Planta Montante Inf' })

    // 3. Vista Perfil Derecho (105 + dw + 50, 65)
    const rx = 105 + dw + 50
    const ry = 65
    pts.push({ x: rx, y: ry, label: 'Perfil Sup-Izq' })
    pts.push({ x: rx + dd, y: ry, label: 'Perfil Sup-Der' })
    pts.push({ x: rx, y: ry + dh, label: 'Perfil Base-Izq' })
    pts.push({ x: rx + dd, y: ry + dh, label: 'Perfil Base-Der' })
    pts.push({ x: rx, y: ry + dh - dPlinth, label: 'Perfil Zócalo Frente' })
    pts.push({ x: rx + dd - 30 * scale, y: ry + dh - dPlinth, label: 'Perfil Zócalo Retranqueo' })

    return pts
  }, [dw, dh, dd, dPlinth, dThick, dLeftMod, scale, activeCab, viewMode])

  // Cotas personalizadas del usuario
  const [customDimensions, setCustomDimensions] = useState<TechDrawCustomDimension[]>([
    {
      id: 'dim-init-altillo',
      x1: 105 + Math.max(1.8, (activeCab?.thickness || 18) * 0.075),
      y1: 65 + Math.max(1.8, (activeCab?.thickness || 18) * 0.075),
      x2: 105 + Math.max(1.8, (activeCab?.thickness || 18) * 0.075),
      y2: 65 + Math.max(1.8, (activeCab?.thickness || 18) * 0.075) + 350 * 0.075,
      offset: -22,
      orientation: 'vertical',
      nominalMm: 350,
      customLabel: 'Luz Altillo',
      color: '#0284c7',
    },
  ])

  // Transformar coordenadas de pantalla a SVG viewBox
  const getSvgPoint = useCallback((e: React.MouseEvent<SVGSVGElement>): { x: number; y: number } | null => {
    const svgEl = document.getElementById('techdraw-iso-sheet') as SVGSVGElement | null
    if (!svgEl) return null
    const pt = svgEl.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const ctm = svgEl.getScreenCTM()
    if (!ctm) return null
    const transformed = pt.matrixTransform(ctm.inverse())
    return {
      x: Math.round(transformed.x * 10) / 10,
      y: Math.round(transformed.y * 10) / 10,
    }
  }, [])

  // Buscar punto magnético más cercano
  const findNearestSnap = useCallback(
    (rawPt: { x: number; y: number }, threshold = 14) => {
      let closest = rawPt
      let minDist = threshold
      let snapped = false
      let snapLabel: string | undefined

      for (const sp of snapPoints) {
        const dist = Math.hypot(sp.x - rawPt.x, sp.y - rawPt.y)
        if (dist < minDist) {
          minDist = dist
          closest = { x: sp.x, y: sp.y }
          snapped = true
          snapLabel = sp.label
        }
      }

      return { x: closest.x, y: closest.y, snapped, label: snapLabel }
    },
    [snapPoints]
  )

  // Movimiento del cursor sobre el SVG
  const handleSvgMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (activeTool === 'select') {
        if (hoverPoint) setHoverPoint(null)
        return
      }
      const raw = getSvgPoint(e)
      if (!raw) return
      const snap = findNearestSnap(raw)
      setHoverPoint({ x: snap.x, y: snap.y, snapped: snap.snapped, label: snap.label })
    },
    [activeTool, hoverPoint, getSvgPoint, findNearestSnap]
  )

  // Clic izquierdo para trazar cotas
  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (e.button !== 0) return
      if (activeTool === 'select') {
        setSelectedDimId(null)
        return
      }

      const raw = getSvgPoint(e)
      if (!raw) return
      const snap = findNearestSnap(raw)
      const clickedPt = { x: snap.x, y: snap.y }

      if (!firstPoint) {
        setFirstPoint(clickedPt)
        addLog('info', `TechDraw: Primer punto fijado. Haz clic en el 2º punto para colocar la cota.`)
      } else {
        let dist = 0
        let nominalMm = 0
        if (activeTool === 'dim_horiz') {
          dist = Math.abs(clickedPt.x - firstPoint.x)
          nominalMm = Math.round(dist / scale)
        } else if (activeTool === 'dim_vert') {
          dist = Math.abs(clickedPt.y - firstPoint.y)
          nominalMm = Math.round(dist / scale)
        } else {
          dist = Math.hypot(clickedPt.x - firstPoint.x, clickedPt.y - firstPoint.y)
          nominalMm = Math.round(dist / scale)
        }

        if (dist > 3) {
          const newDim: TechDrawCustomDimension = {
            id: `dim-${Date.now()}`,
            x1: firstPoint.x,
            y1: firstPoint.y,
            x2: clickedPt.x,
            y2: clickedPt.y,
            offset: -20,
            orientation:
              activeTool === 'dim_horiz'
                ? 'horizontal'
                : activeTool === 'dim_vert'
                ? 'vertical'
                : 'aligned',
            nominalMm,
            color: '#dc2626',
          }
          setCustomDimensions((prev) => [...prev, newDim])
          setSelectedDimId(newDim.id)
          addLog('success', `TechDraw: Cota ${newDim.orientation} de ${nominalMm} mm generada.`)
        }
        setFirstPoint(null)
      }
    },
    [activeTool, firstPoint, getSvgPoint, findNearestSnap, scale, addLog]
  )

  // Atajos de teclado para acotación rápida
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      if (e.key === 'Escape') {
        if (firstPoint) {
          setFirstPoint(null)
          addLog('info', 'TechDraw: Acotación cancelada.')
        } else {
          setActiveTool('select')
          setSelectedDimId(null)
        }
      } else if (e.key === 'h' || e.key === 'H') {
        setActiveTool('dim_horiz')
        setFirstPoint(null)
      } else if (e.key === 'v' || e.key === 'V') {
        setActiveTool('dim_vert')
        setFirstPoint(null)
      } else if (e.key === 'd' || e.key === 'D') {
        setActiveTool('dim_aligned')
        setFirstPoint(null)
      } else if (e.key === 's' || e.key === 'S') {
        setActiveTool('select')
        setFirstPoint(null)
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDimId) {
        setCustomDimensions((prev) => prev.filter((d) => d.id !== selectedDimId))
        setSelectedDimId(null)
        addLog('info', 'TechDraw: Cota eliminada.')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [firstPoint, selectedDimId, addLog])

  // Modificar etiqueta o posición de cota seleccionada
  const updateDimLabel = (id: string, label: string) => {
    setCustomDimensions((prev) =>
      prev.map((d) => (d.id === id ? { ...d, customLabel: label } : d))
    )
  }

  const adjustDimOffset = (id: string, delta: number) => {
    setCustomDimensions((prev) =>
      prev.map((d) => (d.id === id ? { ...d, offset: d.offset + delta } : d))
    )
  }

  const deleteDimension = (id: string) => {
    setCustomDimensions((prev) => prev.filter((d) => d.id !== id))
    if (selectedDimId === id) setSelectedDimId(null)
    addLog('info', 'TechDraw: Cota eliminada.')
  }

  const clearAllDimensions = () => {
    if (window.confirm('¿Deseas eliminar todas las cotas personalizadas?')) {
      setCustomDimensions([])
      setSelectedDimId(null)
      addLog('info', 'TechDraw: Todas las cotas personalizadas fueron eliminadas.')
    }
  }

  const selectedDim = customDimensions.find((d) => d.id === selectedDimId)

  const handleExportSvg = () => {
    const svgElement = document.getElementById('techdraw-iso-sheet')
    if (!svgElement) return
    const svgData = new XMLSerializer().serializeToString(svgElement)
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Plano_Tecnico_ISO7200_${activeCab?.name || activeBody?.name || 'Kubrion'}.svg`
    link.click()
    URL.revokeObjectURL(url)
    addLog('success', 'TechDraw: Plano técnico ISO-7200 exportado en formato SVG vectorial.')
  }

  const handlePrint = () => {
    window.print()
    addLog('info', 'TechDraw: Enviando plano técnico a impresora / PDF.')
  }

  const isLight = theme === 'light'

  return (
    <div className={`flex flex-col w-full h-full select-none overflow-hidden font-sans transition-colors ${
      isLight ? 'bg-slate-200 text-slate-800' : 'bg-[#16181f] text-slate-200'
    }`}>
      {/* ── BARRA SUPERIOR DE HERRAMIENTAS TECHDRAW CON ACOTACIÓN PROFESIONAL ── */}
      <div className={`flex flex-wrap min-h-11 items-center justify-between px-3 py-1.5 border-b text-xs shrink-0 gap-2 select-none transition-colors ${
        isLight ? 'bg-white border-slate-300 text-slate-900 shadow-xs' : 'bg-[#1b1e26] border-slate-800 text-slate-200'
      }`}>
        {/* Grupo Izquierdo: Formato, Escala, Modos y ACOTACIÓN MANUAL */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 font-bold text-sky-700 dark:text-sky-400 shrink-0 whitespace-nowrap">
            <span className="text-base">📑</span>
            <span className="text-xs tracking-tight font-extrabold">Plano ISO 7200</span>
          </div>

          <div className={`w-px h-5 mx-0.5 shrink-0 ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} />

          {/* Formato */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`text-[11px] font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Formato:</span>
            <select
              value={sheetFormat}
              onChange={(e) => setSheetFormat(e.target.value as 'A4' | 'A3')}
              className={`border rounded px-2 py-0.5 text-xs cursor-pointer font-bold outline-hidden transition-colors ${
                isLight
                  ? 'bg-slate-50 hover:bg-white border-slate-300 text-slate-900 shadow-xs'
                  : 'bg-[#242833] border-slate-700 text-white hover:bg-[#2c313e]'
              }`}
            >
              <option value="A4">A4 (297×210 mm)</option>
              <option value="A3">A3 (420×297 mm)</option>
            </select>
          </div>

          {/* Escala */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`text-[11px] font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Escala:</span>
            <select
              value={sheetScale}
              onChange={(e) => setSheetScale(e.target.value)}
              className={`border rounded px-2 py-0.5 text-xs cursor-pointer font-bold font-mono outline-hidden transition-colors ${
                isLight
                  ? 'bg-slate-50 hover:bg-white border-slate-300 text-slate-900 shadow-xs'
                  : 'bg-[#242833] border-slate-700 text-white hover:bg-[#2c313e]'
              }`}
            >
              <option value="1:10">1:10</option>
              <option value="1:15">1:15</option>
              <option value="1:20">1:20</option>
              <option value="1:25">1:25</option>
            </select>
          </div>

          {/* Modo de Vista: Sección Interior vs Alzado Exterior */}
          {activeCab && (
            <div className={`flex items-center p-0.5 rounded border shrink-0 gap-0.5 ${
              isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#242833] border-slate-700'
            }`}>
              <button
                type="button"
                onClick={() => setViewMode('interior')}
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                  viewMode === 'interior'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-700 hover:text-slate-950 hover:bg-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <span>🗄️</span>
                <span>Interior</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('doors')}
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                  viewMode === 'doors'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-700 hover:text-slate-950 hover:bg-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <span>🚪</span>
                <span>Puertas</span>
              </button>
            </div>
          )}

          {/* Cotas Automáticas */}
          <label className={`flex items-center gap-1 cursor-pointer font-bold text-[11px] select-none shrink-0 px-2 py-0.5 rounded border transition-colors ${
            isLight
              ? 'bg-slate-50 hover:bg-white border-slate-300 text-slate-800'
              : 'bg-[#242833] hover:bg-[#2c313e] border-slate-700 text-slate-200'
          }`}>
            <input
              type="checkbox"
              checked={showDimensions}
              onChange={(e) => setShowDimensions(e.target.checked)}
              className="rounded accent-blue-600 cursor-pointer w-3.5 h-3.5"
            />
            <span>Cotas Auto</span>
          </label>

          <div className={`w-px h-5 mx-0.5 shrink-0 ${isLight ? 'bg-slate-300' : 'bg-slate-700'}`} />

          {/* ── GRUPO DE ACOTACIÓN MANUAL PERSONALIZADA ── */}
          <div className={`flex items-center p-0.5 rounded border shrink-0 gap-0.5 ${
            isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#242833] border-slate-700'
          }`}>
            <button
              type="button"
              onClick={() => {
                setActiveTool('select')
                setFirstPoint(null)
              }}
              title="Seleccionar y ajustar cotas existentes (Tecla S)"
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                activeTool === 'select'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : isLight
                  ? 'text-slate-700 hover:text-slate-950 hover:bg-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <span>✋</span>
              <span>Selec</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTool('dim_horiz')
                setFirstPoint(null)
              }}
              title="Añadir Cota Horizontal interactiva entre dos puntos (Tecla H)"
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                activeTool === 'dim_horiz'
                  ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-400/50'
                  : isLight
                  ? 'text-slate-700 hover:text-slate-950 hover:bg-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <span>↔</span>
              <span>Horiz</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTool('dim_vert')
                setFirstPoint(null)
              }}
              title="Añadir Cota Vertical interactiva entre dos puntos (Tecla V)"
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                activeTool === 'dim_vert'
                  ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-400/50'
                  : isLight
                  ? 'text-slate-700 hover:text-slate-950 hover:bg-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <span>↕</span>
              <span>Vert</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTool('dim_aligned')
                setFirstPoint(null)
              }}
              title="Añadir Cota Alineada interactiva entre dos puntos (Tecla D)"
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1 ${
                activeTool === 'dim_aligned'
                  ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-400/50'
                  : isLight
                  ? 'text-slate-700 hover:text-slate-950 hover:bg-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <span>📐</span>
              <span>Alineada</span>
            </button>
          </div>

          {/* Estado de acotación en vivo */}
          {activeTool !== 'select' && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-amber-500/50 bg-amber-500/10 text-[11px] font-bold text-amber-600 dark:text-amber-400 animate-pulse">
              <span>🎯</span>
              <span>{firstPoint ? 'Clic en el 2º punto' : 'Clic en el 1er punto'}</span>
              <button
                type="button"
                onClick={() => {
                  setFirstPoint(null)
                  setActiveTool('select')
                }}
                className="ml-1 text-[10px] underline hover:text-amber-700 dark:hover:text-amber-300 cursor-pointer"
              >
                (Esc)
              </button>
            </div>
          )}

          {/* Inspector de Cota Seleccionada */}
          {selectedDim && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-blue-500/60 bg-blue-500/10 text-xs shrink-0">
              <span className="font-extrabold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                📏 {selectedDim.nominalMm} mm
              </span>
              <input
                type="text"
                placeholder="Etiqueta..."
                value={selectedDim.customLabel || ''}
                onChange={(e) => updateDimLabel(selectedDim.id, e.target.value)}
                className="border rounded px-1.5 py-0.5 text-[11px] w-24 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600 outline-hidden"
                title="Nombre o descripción para la cota"
              />
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => adjustDimOffset(selectedDim.id, -6)}
                  className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-[10px] font-bold cursor-pointer"
                  title="Mover línea hacia arriba / afuera (-6)"
                >
                  ⬆️
                </button>
                <button
                  type="button"
                  onClick={() => adjustDimOffset(selectedDim.id, 6)}
                  className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-[10px] font-bold cursor-pointer"
                  title="Mover línea hacia abajo / adentro (+6)"
                >
                  ⬇️
                </button>
              </div>
              <button
                type="button"
                onClick={() => deleteDimension(selectedDim.id)}
                className="px-1.5 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold cursor-pointer"
                title="Borrar cota seleccionada (Delete)"
              >
                🗑️
              </button>
            </div>
          )}

          {customDimensions.length > 0 && !selectedDim && activeTool === 'select' && (
            <button
              type="button"
              onClick={clearAllDimensions}
              className="text-[11px] text-slate-500 hover:text-red-500 underline cursor-pointer shrink-0 ml-1"
              title="Borrar todas las cotas manuales añadidas"
            >
              Borrar cotas ({customDimensions.length})
            </button>
          )}
        </div>

        {/* Grupo Derecho: Zoom, Ajustar y Exportar */}
        <div className="flex items-center gap-2 shrink-0">
          <div className={`flex items-center gap-1 p-0.5 rounded border ${
            isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#242833] border-slate-700'
          }`}>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.3, Math.round((z - 0.1) * 100) / 100))}
              title="Reducir zoom"
              className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold cursor-pointer transition-colors ${
                isLight ? 'bg-white hover:bg-slate-200 text-slate-900 border border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              −
            </button>
            <span className={`w-11 text-center font-mono font-bold text-xs ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(2.5, Math.round((z + 0.1) * 100) / 100))}
              title="Aumentar zoom"
              className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold cursor-pointer transition-colors ${
                isLight ? 'bg-white hover:bg-slate-200 text-slate-900 border border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(1.0)}
              title="Escala real 100%"
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                isLight ? 'bg-white hover:bg-slate-200 text-slate-900 border border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              100%
            </button>
            <button
              type="button"
              onClick={fitToScreen}
              title="Ajustar plano completo a la pantalla"
              className={`px-2 py-0.5 rounded text-[11px] font-extrabold cursor-pointer transition-colors flex items-center gap-1 ${
                isLight
                  ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 shadow-xs'
                  : 'bg-blue-900/40 hover:bg-blue-900/60 text-blue-300 border border-blue-600/50'
              }`}
            >
              <span>⛶</span>
              <span>Ajustar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportSvg}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold cursor-pointer border shadow-xs transition-colors ${
              isLight
                ? 'bg-white hover:bg-slate-100 text-slate-900 border-slate-300'
                : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
            }`}
            title="Exportar plano en SVG vectorial escalable"
          >
            <span>💾</span>
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1 px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
            title="Imprimir plano en PDF o papel de taller"
          >
            <span>🖨️</span>
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* ── VISOR DE LA HOJA DE DIBUJO NORMALIZADA ISO ── */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className={`flex-1 w-full h-full relative overflow-hidden flex items-center justify-center transition-colors select-none ${
          isPanning
            ? 'cursor-grabbing'
            : activeTool !== 'select'
            ? 'cursor-crosshair'
            : 'cursor-default'
        } ${isLight ? 'bg-slate-300/80' : 'bg-[#0d0f14]'}`}
      >
        <div
          ref={printRef}
          className="select-none transition-transform duration-75"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomLevel})`,
            transformOrigin: 'center center',
          }}
        >
          {/* LÁMINA BLANCA DE INGENIERÍA (Proporción exacta ISO 842×595 pt) */}
          <div
            style={{ width: `${sheetW}px`, height: `${sheetH}px` }}
            className="bg-white text-slate-900 shadow-2xl rounded-xs border border-slate-400 p-2 relative flex flex-col justify-between"
          >
            <svg
              id="techdraw-iso-sheet"
              viewBox="0 0 842 595"
              onClick={handleSvgClick}
              onMouseMove={handleSvgMouseMove}
              onMouseLeave={() => setHoverPoint(null)}
              className="w-full h-full"
              style={{ fontFamily: 'monospace' }}
            >
              {/* Marco exterior e interior normalizado ISO */}
              <rect x="15" y="15" width="812" height="565" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
              <rect x="25" y="25" width="792" height="545" fill="none" stroke="#0f172a" strokeWidth="1" />

              {/* Coordenadas de cuadrícula de referencia (A, B, C, D / 1, 2, 3, 4) */}
              <g fontSize="9" fill="#64748b" textAnchor="middle" fontWeight="bold">
                <text x="20" y="110">A</text>
                <text x="20" y="240">B</text>
                <text x="20" y="370">C</text>
                <text x="20" y="500">D</text>
                <text x="180" y="22">1</text>
                <text x="360" y="22">2</text>
                <text x="540" y="22">3</text>
                <text x="720" y="22">4</text>
              </g>

              {/* ═════════════════════════════════════════════════════════ */}
              {/* ── 1. VISTA FRONTAL (ALZADO / SECCIÓN INTERIOR) ── */}
              {/* ═════════════════════════════════════════════════════════ */}
              <g transform="translate(105, 65)">
                <text x={dw / 2} y="-20" fontSize="10.5" fontWeight="bold" fill="#0f172a" textAnchor="middle">
                  {viewMode === 'interior' ? 'VISTA FRONTAL (SECCIÓN INTERIOR)' : 'VISTA FRONTAL (ALZADO EXTERIOR)'}
                </text>

                {/* ── A) MUEBLE O ARMARIO COMPLETO ── */}
                {activeCab ? (
                  <g>
                    {/* Zócalo inferior */}
                    <rect
                      x="0"
                      y={dh - dPlinth}
                      width={dw}
                      height={dPlinth}
                      fill="#e2e8f0"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />

                    {/* Costado Izquierdo */}
                    <rect
                      x="0"
                      y="0"
                      width={dThick}
                      height={dh - dPlinth}
                      fill="#cbd5e1"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />

                    {/* Costado Derecho */}
                    <rect
                      x={dw - dThick}
                      y="0"
                      width={dThick}
                      height={dh - dPlinth}
                      fill="#cbd5e1"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />

                    {/* Techo Superior */}
                    <rect
                      x={dThick}
                      y="0"
                      width={dw - 2 * dThick}
                      height={dThick}
                      fill="#e2e8f0"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />

                    {/* Suelo Inferior */}
                    <rect
                      x={dThick}
                      y={dh - dPlinth - dThick}
                      width={dw - 2 * dThick}
                      height={dThick}
                      fill="#e2e8f0"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />

                    {/* Montante Divisor Central */}
                    <rect
                      x={dLeftMod - dThick / 2}
                      y={dThick}
                      width={dThick}
                      height={dh - dPlinth - 2 * dThick}
                      fill="#cbd5e1"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />

                    {viewMode === 'interior' ? (
                      /* ── ESTRUCTURA INTERIOR DEL ROPERO ── */
                      <g>
                        {/* 1. Altillo izquierdo (despeje 350mm) */}
                        <rect
                          x={dThick}
                          y={dThick + 350 * scale}
                          width={dLeftMod - 1.5 * dThick}
                          height={dThick}
                          fill="#f1f5f9"
                          stroke="#0f172a"
                          strokeWidth="1.2"
                        />
                        <text
                          x={dLeftMod / 2}
                          y={dThick + (350 * scale) / 2 + 2.5}
                          fontSize="7.5"
                          fill="#334155"
                          textAnchor="middle"
                          fontWeight="bold"
                        >
                          Altillo (350mm)
                        </text>

                        {/* 2. Barra Perchero Cromada Ø25mm */}
                        <g transform={`translate(0, ${dThick + 350 * scale + 38})`}>
                          <line
                            x1={dThick + 4}
                            y1="0"
                            x2={dLeftMod - 0.5 * dThick - 4}
                            y2="0"
                            stroke="#0284c7"
                            strokeWidth="2.5"
                          />
                          <rect
                            x={dLeftMod / 2 - 42}
                            y="-14"
                            width="84"
                            height="11"
                            rx="2"
                            fill="#f0f9ff"
                            stroke="#bae6fd"
                            strokeWidth="0.8"
                          />
                          <text
                            x={dLeftMod / 2}
                            y="-6"
                            fontSize="6.8"
                            fill="#0369a1"
                            textAnchor="middle"
                            fontWeight="bold"
                          >
                            Barra Ø25 (Cromada)
                          </text>
                        </g>

                        {/* 3. Bloque de 2 Cajones Inferiores */}
                        <g transform={`translate(${dThick}, ${dh - dPlinth - dThick - 380 * scale})`}>
                          <rect x="0" y="0" width={dLeftMod - 1.5 * dThick} height={dThick} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />

                          <g transform={`translate(2, ${dThick + 3})`}>
                            <rect x="0" y="0" width={dLeftMod - 1.5 * dThick - 4} height={175 * scale} fill="#fed7aa" stroke="#0f172a" strokeWidth="1.2" />
                            <rect x={(dLeftMod - 1.5 * dThick - 4 - 24) / 2} y="2" width="24" height="2.5" rx="0.5" fill="#475569" />
                            <text
                              x={(dLeftMod - 1.5 * dThick - 4) / 2}
                              y={(175 * scale) / 2 + 3}
                              fontSize="6.5"
                              fill="#9a3412"
                              textAnchor="middle"
                              fontWeight="bold"
                            >
                              Cajón 1 (180mm)
                            </text>
                          </g>

                          <g transform={`translate(2, ${dThick + 5 + 175 * scale})`}>
                            <rect x="0" y="0" width={dLeftMod - 1.5 * dThick - 4} height={175 * scale} fill="#fed7aa" stroke="#0f172a" strokeWidth="1.2" />
                            <rect x={(dLeftMod - 1.5 * dThick - 4 - 24) / 2} y="2" width="24" height="2.5" rx="0.5" fill="#475569" />
                            <text
                              x={(dLeftMod - 1.5 * dThick - 4) / 2}
                              y={(175 * scale) / 2 + 3}
                              fontSize="6.5"
                              fill="#9a3412"
                              textAnchor="middle"
                              fontWeight="bold"
                            >
                              Cajón 2 (180mm)
                            </text>
                          </g>
                        </g>

                        {/* 4. Baldas derechas regulables (4 baldas) */}
                        {[1, 2, 3, 4].map((i) => {
                          const shelfY = dThick + i * 360 * scale
                          return (
                            <g key={i}>
                              <rect
                                x={dLeftMod + dThick / 2}
                                y={shelfY}
                                width={dRightMod - 1.5 * dThick}
                                height={dThick}
                                fill="#f1f5f9"
                                stroke="#0f172a"
                                strokeWidth="1.2"
                              />
                              <text
                                x={dLeftMod + dRightMod / 2}
                                y={shelfY - 3}
                                fontSize="6.8"
                                fill="#64748b"
                                textAnchor="middle"
                                fontWeight="bold"
                              >
                                Balda {i}
                              </text>
                            </g>
                          )
                        })}
                      </g>
                    ) : (
                      /* ── ALZADO EXTERIOR: PUERTAS CERRADAS ── */
                      <g>
                        <rect x="2" y="2" width={dLeftMod / 2 - 3} height={dh - dPlinth - 4} fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
                        <rect x={dLeftMod / 2 - 12} y={dh / 2 - 15} width="3" height="30" rx="1" fill="#0f172a" />
                        <text x={dLeftMod / 4} y={dh / 2 + 3} fontSize="7.5" fontWeight="bold" fill="#854d0e" textAnchor="middle">
                          Puerta 1 (Izq)
                        </text>

                        <rect x={dLeftMod / 2 + 1} y="2" width={dLeftMod / 2 - 3} height={dh - dPlinth - 4} fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
                        <rect x={dLeftMod / 2 + 9} y={dh / 2 - 15} width="3" height="30" rx="1" fill="#0f172a" />
                        <text x={(dLeftMod * 3) / 4} y={dh / 2 + 3} fontSize="7.5" fontWeight="bold" fill="#854d0e" textAnchor="middle">
                          Puerta 2 (Der)
                        </text>

                        <rect x={dLeftMod + 2} y="2" width={dRightMod - 4} height={dh - dPlinth - 4} fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
                        <rect x={dw - 12} y={dh / 2 - 15} width="3" height="30" rx="1" fill="#0f172a" />
                        <text x={dLeftMod + dRightMod / 2} y={dh / 2 + 3} fontSize="7.5" fontWeight="bold" fill="#854d0e" textAnchor="middle">
                          Puerta 3 (700mm)
                        </text>
                      </g>
                    )}
                  </g>
                ) : (
                  <rect x="0" y="0" width={dw} height={dh} fill="#f1f5f9" stroke="#0f172a" strokeWidth="2" />
                )}

                {/* ── COTAS NORMALIZADAS ALZADO AUTOMÁTICAS ── */}
                {showDimensions && (
                  <g className="font-mono text-[9px] select-none">
                    <line x1="0" y1={dh + 28} x2={dw} y2={dh + 28} stroke="#dc2626" strokeWidth="1" />
                    <line x1="0" y1={dh + 18} x2="0" y2={dh + 35} stroke="#dc2626" strokeWidth="1" />
                    <line x1={dw} y1={dh + 18} x2={dw} y2={dh + 35} stroke="#dc2626" strokeWidth="1" />
                    <text x={dw / 2} y={dh + 40} fontSize="9.5" fontWeight="bold" fill="#dc2626" textAnchor="middle">
                      ↔ ANCHO TOTAL: {modelW} mm
                    </text>

                    <line x1="0" y1={dh + 12} x2={dLeftMod} y2={dh + 12} stroke="#2563eb" strokeWidth="0.8" />
                    <line x1={dLeftMod} y1={dh + 12} x2={dw} y2={dh + 12} stroke="#2563eb" strokeWidth="0.8" />
                    <line x1={dLeftMod} y1={dh + 6} x2={dLeftMod} y2={dh + 18} stroke="#2563eb" strokeWidth="0.8" />
                    <text x={dLeftMod / 2} y={dh + 10} fontSize="7.5" fontWeight="bold" fill="#2563eb" textAnchor="middle">
                      Módulo {leftModW}
                    </text>
                    <text x={dLeftMod + dRightMod / 2} y={dh + 10} fontSize="7.5" fontWeight="bold" fill="#2563eb" textAnchor="middle">
                      Módulo {rightModW}
                    </text>

                    <line x1="-22" y1="0" x2="-22" y2={dh} stroke="#dc2626" strokeWidth="1" />
                    <line x1="-28" y1="0" x2="-16" y2="0" stroke="#dc2626" strokeWidth="1" />
                    <line x1="-28" y1={dh} x2="-16" y2={dh} stroke="#dc2626" strokeWidth="1" />
                    <text
                      x="-26"
                      y={dh / 2}
                      fontSize="9.5"
                      fontWeight="bold"
                      fill="#dc2626"
                      textAnchor="middle"
                      transform={`rotate(-90 -26 ${dh / 2})`}
                    >
                      ↕ ALTO TOTAL: {modelH} mm
                    </text>

                    <line x1="-8" y1={dh - dPlinth} x2="-8" y2={dh} stroke="#059669" strokeWidth="0.8" />
                    <text x="-11" y={dh - dPlinth / 2 + 2.5} fontSize="7.2" fontWeight="bold" fill="#059669" textAnchor="end">
                      Zócalo {plinthH}
                    </text>
                  </g>
                )}
              </g>

              {/* ═════════════════════════════════════════════════════════ */}
              {/* ── 2. VISTA SUPERIOR (PLANTA DE TECHO Y APERTURA) ── */}
              {/* ═════════════════════════════════════════════════════════ */}
              <g transform={`translate(105, ${65 + dh + 52})`}>
                <text x={dw / 2} y="-12" fontSize="9.5" fontWeight="bold" fill="#0f172a" textAnchor="middle">
                  VISTA SUPERIOR (PLANTA DE TECHO Y APERTURA)
                </text>

                <rect x="0" y="0" width={dw} height={dd} fill="#f1f5f9" stroke="#0f172a" strokeWidth="1.5" />
                <line x1={dLeftMod} y1="0" x2={dLeftMod} y2={dd} stroke="#0f172a" strokeWidth="1" strokeDasharray="3 3" />

                {activeCab && (
                  <g opacity="0.6">
                    <path
                      d={`M 0,${dd} A ${dLeftMod / 2} ${dLeftMod / 2} 0 0,0 -${dLeftMod / 2},${dd}`}
                      fill="none"
                      stroke="#ca8a04"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                    <path
                      d={`M ${dLeftMod / 2},${dd} A ${dLeftMod / 2} ${dLeftMod / 2} 0 0,1 ${dLeftMod},${dd}`}
                      fill="none"
                      stroke="#ca8a04"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                    <path
                      d={`M ${dw},${dd} A ${dRightMod} ${dRightMod} 0 0,0 ${dw + dRightMod},${dd}`}
                      fill="none"
                      stroke="#ca8a04"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                  </g>
                )}

                {showDimensions && (
                  <g className="font-mono text-[9px] select-none">
                    <line x1={dw + 12} y1="0" x2={dw + 12} y2={dd} stroke="#dc2626" strokeWidth="1" />
                    <line x1={dw + 6} y1="0" x2={dw + 18} y2="0" stroke="#dc2626" strokeWidth="1" />
                    <line x1={dw + 6} y1={dd} x2={dw + 18} y2={dd} stroke="#dc2626" strokeWidth="1" />
                    <text x={dw + 22} y={dd / 2 + 3} fontSize="8" fontWeight="bold" fill="#dc2626" textAnchor="start">
                      Prof: {modelD} mm
                    </text>
                  </g>
                )}
              </g>

              {/* ═════════════════════════════════════════════════════════ */}
              {/* ── 3. VISTA LATERAL (PERFIL DERECHO) ── */}
              {/* ═════════════════════════════════════════════════════════ */}
              <g transform={`translate(${105 + dw + 50}, 65)`}>
                <text x={dd / 2} y="-20" fontSize="10.5" fontWeight="bold" fill="#0f172a" textAnchor="middle">
                  PERFIL DERECHO
                </text>

                <rect x="0" y="0" width={dd} height={dh - dPlinth} fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.5" />

                <rect
                  x="0"
                  y={dh - dPlinth}
                  width={dd - 30 * scale}
                  height={dPlinth}
                  fill="#94a3b8"
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />

                {[1, 2, 3, 4].map((i) => (
                  <line
                    key={i}
                    x1="2"
                    y1={dThick + i * 360 * scale}
                    x2={dd - 20 * scale}
                    y2={dThick + i * 360 * scale}
                    stroke="#475569"
                    strokeWidth="1"
                    strokeDasharray="3 2"
                  />
                ))}

                {showDimensions && (
                  <g className="font-mono text-[9px] select-none">
                    <line x1="0" y1={dh + 15} x2={dd} y2={dh + 15} stroke="#dc2626" strokeWidth="0.8" />
                    <text x={dd / 2} y={dh + 26} fontSize="7.5" fontWeight="bold" fill="#dc2626" textAnchor="middle">
                      {modelD} mm
                    </text>
                  </g>
                )}
              </g>

              {/* ═════════════════════════════════════════════════════════ */}
              {/* ── 4. PROYECCIÓN AXONOMÉTRICA ISOMÉTRICA (3D REAL) ── */}
              {/* ═════════════════════════════════════════════════════════ */}
              <g transform="translate(610, 150)">
                <text x="0" y="-30" fontSize="10.5" fontWeight="bold" fill="#0f172a" textAnchor="middle">
                  PERSPECTIVA ISOMÉTRICA 3D
                </text>

                <g transform="scale(0.85)">
                  <polygon
                    points="-60,10 25,45 25,185 -60,150"
                    fill="#fed7aa"
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />
                  <line x1="-8" y1="31" x2="-8" y2="171" stroke="#ea580c" strokeWidth="1.2" />
                  <line x1="-60" y1="142" x2="25" y2="177" stroke="#0f172a" strokeWidth="1" strokeDasharray="3 2" />

                  <polygon
                    points="-60,10 0,-15 85,20 25,45"
                    fill="#fef08a"
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />

                  <polygon
                    points="25,45 85,20 85,160 25,185"
                    fill="#fdba74"
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />
                </g>

                <text x="0" y="160" fontSize="8" fill="#64748b" textAnchor="middle" fontWeight="bold">
                  {activeCab ? `${activeCab.name} ${modelW}×${modelH}×${modelD}` : `Pieza ${modelW}×${modelH}×${modelD}`}
                </text>
              </g>

              {/* ═════════════════════════════════════════════════════════ */}
              {/* ── 5. COTAS MANUALES PERSONALIZADAS (INTERACTIVAS) ── */}
              {/* ═════════════════════════════════════════════════════════ */}
              <g id="custom-dimensions-layer">
                {customDimensions.map((dim) => {
                  const isSelected = dim.id === selectedDimId
                  const dimColor = isSelected ? '#2563eb' : (dim.color || '#dc2626')
                  const strokeW = isSelected ? 1.8 : 1.2

                  if (dim.orientation === 'horizontal') {
                    const minX = Math.min(dim.x1, dim.x2)
                    const maxX = Math.max(dim.x1, dim.x2)
                    const refY = Math.min(dim.y1, dim.y2)
                    const dimY = refY + dim.offset
                    const overshoot = dim.offset < 0 ? -4 : 4

                    return (
                      <g
                        key={dim.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedDimId(dim.id)
                          setActiveTool('select')
                        }}
                        className="cursor-pointer group select-none font-mono"
                      >
                        <line x1={minX} y1={dimY} x2={maxX} y2={dimY} stroke="transparent" strokeWidth="14" />
                        <line
                          x1={dim.x1}
                          y1={dim.y1}
                          x2={dim.x1}
                          y2={dimY + overshoot}
                          stroke={dimColor}
                          strokeWidth="0.8"
                          strokeDasharray={isSelected ? '2 2' : 'none'}
                          opacity="0.85"
                        />
                        <line
                          x1={dim.x2}
                          y1={dim.y2}
                          x2={dim.x2}
                          y2={dimY + overshoot}
                          stroke={dimColor}
                          strokeWidth="0.8"
                          strokeDasharray={isSelected ? '2 2' : 'none'}
                          opacity="0.85"
                        />
                        <line x1={minX} y1={dimY} x2={maxX} y2={dimY} stroke={dimColor} strokeWidth={strokeW} />
                        <line x1={minX - 3.5} y1={dimY + 3.5} x2={minX + 3.5} y2={dimY - 3.5} stroke={dimColor} strokeWidth={strokeW + 0.3} />
                        <line x1={maxX - 3.5} y1={dimY + 3.5} x2={maxX + 3.5} y2={dimY - 3.5} stroke={dimColor} strokeWidth={strokeW + 0.3} />

                        <g transform={`translate(${(minX + maxX) / 2}, ${dimY})`}>
                          <rect
                            x="-32"
                            y="-7.5"
                            width="64"
                            height="15"
                            rx="3"
                            fill={isSelected ? '#eff6ff' : '#ffffff'}
                            stroke={dimColor}
                            strokeWidth={isSelected ? '1.5' : '0.9'}
                          />
                          <text
                            x="0"
                            y="3.5"
                            fontSize="8"
                            fontWeight="bold"
                            fill={dimColor}
                            textAnchor="middle"
                          >
                            {dim.customLabel ? `${dim.customLabel}: ${dim.nominalMm}` : `${dim.nominalMm} mm`}
                          </text>
                        </g>
                      </g>
                    )
                  }

                  if (dim.orientation === 'vertical') {
                    const minY = Math.min(dim.y1, dim.y2)
                    const maxY = Math.max(dim.y1, dim.y2)
                    const refX = Math.min(dim.x1, dim.x2)
                    const dimX = refX + dim.offset
                    const overshoot = dim.offset < 0 ? -4 : 4

                    return (
                      <g
                        key={dim.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedDimId(dim.id)
                          setActiveTool('select')
                        }}
                        className="cursor-pointer group select-none font-mono"
                      >
                        <line x1={dimX} y1={minY} x2={dimX} y2={maxY} stroke="transparent" strokeWidth="14" />
                        <line
                          x1={dim.x1}
                          y1={dim.y1}
                          x2={dimX + overshoot}
                          y2={dim.y1}
                          stroke={dimColor}
                          strokeWidth="0.8"
                          strokeDasharray={isSelected ? '2 2' : 'none'}
                          opacity="0.85"
                        />
                        <line
                          x1={dim.x2}
                          y1={dim.y2}
                          x2={dimX + overshoot}
                          y2={dim.y2}
                          stroke={dimColor}
                          strokeWidth="0.8"
                          strokeDasharray={isSelected ? '2 2' : 'none'}
                          opacity="0.85"
                        />
                        <line x1={dimX} y1={minY} x2={dimX} y2={maxY} stroke={dimColor} strokeWidth={strokeW} />
                        <line x1={dimX - 3.5} y1={minY + 3.5} x2={dimX + 3.5} y2={minY - 3.5} stroke={dimColor} strokeWidth={strokeW + 0.3} />
                        <line x1={dimX - 3.5} y1={maxY + 3.5} x2={dimX + 3.5} y2={maxY - 3.5} stroke={dimColor} strokeWidth={strokeW + 0.3} />

                        <g transform={`translate(${dimX}, ${(minY + maxY) / 2}) rotate(-90)`}>
                          <rect
                            x="-32"
                            y="-7.5"
                            width="64"
                            height="15"
                            rx="3"
                            fill={isSelected ? '#eff6ff' : '#ffffff'}
                            stroke={dimColor}
                            strokeWidth={isSelected ? '1.5' : '0.9'}
                          />
                          <text
                            x="0"
                            y="3.5"
                            fontSize="8"
                            fontWeight="bold"
                            fill={dimColor}
                            textAnchor="middle"
                          >
                            {dim.customLabel ? `${dim.customLabel}: ${dim.nominalMm}` : `${dim.nominalMm} mm`}
                          </text>
                        </g>
                      </g>
                    )
                  }

                  // Aligned
                  const dx = dim.x2 - dim.x1
                  const dy = dim.y2 - dim.y1
                  const len = Math.hypot(dx, dy) || 1
                  const nx = -dy / len
                  const ny = dx / len
                  const p1x = dim.x1 + nx * dim.offset
                  const p1y = dim.y1 + ny * dim.offset
                  const p2x = dim.x2 + nx * dim.offset
                  const p2y = dim.y2 + ny * dim.offset
                  const midX = (p1x + p2x) / 2
                  const midY = (p1y + p2y) / 2
                  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI
                  const normAngle = angleDeg > 90 || angleDeg < -90 ? angleDeg + 180 : angleDeg

                  return (
                    <g
                      key={dim.id}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedDimId(dim.id)
                        setActiveTool('select')
                      }}
                      className="cursor-pointer group select-none font-mono"
                    >
                      <line x1={p1x} y1={p1y} x2={p2x} y2={p2y} stroke="transparent" strokeWidth="14" />
                      <line
                        x1={dim.x1}
                        y1={dim.y1}
                        x2={p1x + nx * (dim.offset < 0 ? -4 : 4)}
                        y2={p1y + ny * (dim.offset < 0 ? -4 : 4)}
                        stroke={dimColor}
                        strokeWidth="0.8"
                        opacity="0.85"
                      />
                      <line
                        x1={dim.x2}
                        y1={dim.y2}
                        x2={p2x + nx * (dim.offset < 0 ? -4 : 4)}
                        y2={p2y + ny * (dim.offset < 0 ? -4 : 4)}
                        stroke={dimColor}
                        strokeWidth="0.8"
                        opacity="0.85"
                      />
                      <line x1={p1x} y1={p1y} x2={p2x} y2={p2y} stroke={dimColor} strokeWidth={strokeW} />
                      <line x1={p1x - 3.5} y1={p1y + 3.5} x2={p1x + 3.5} y2={p1y - 3.5} stroke={dimColor} strokeWidth={strokeW + 0.3} />
                      <line x1={p2x - 3.5} y1={p2y + 3.5} x2={p2x + 3.5} y2={p2y - 3.5} stroke={dimColor} strokeWidth={strokeW + 0.3} />

                      <g transform={`translate(${midX}, ${midY}) rotate(${normAngle})`}>
                        <rect
                          x="-32"
                          y="-7.5"
                          width="64"
                          height="15"
                          rx="3"
                          fill={isSelected ? '#eff6ff' : '#ffffff'}
                          stroke={dimColor}
                          strokeWidth={isSelected ? '1.5' : '0.9'}
                        />
                        <text
                          x="0"
                          y="3.5"
                          fontSize="8"
                          fontWeight="bold"
                          fill={dimColor}
                          textAnchor="middle"
                        >
                          {dim.customLabel ? `${dim.customLabel}: ${dim.nominalMm}` : `${dim.nominalMm} mm`}
                        </text>
                      </g>
                    </g>
                  )
                })}
              </g>

              {/* ── GUÍA ELÁSTICA INTERACTIVA (RUBBERBAND) EN CREACIÓN ── */}
              {activeTool !== 'select' && firstPoint && hoverPoint && (
                <g className="pointer-events-none select-none font-mono">
                  <line
                    x1={firstPoint.x}
                    y1={firstPoint.y}
                    x2={hoverPoint.x}
                    y2={hoverPoint.y}
                    stroke="#2563eb"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                  <circle cx={firstPoint.x} cy={firstPoint.y} r="3" fill="#2563eb" />
                  <circle cx={hoverPoint.x} cy={hoverPoint.y} r="4" fill="none" stroke="#2563eb" strokeWidth="1.5" />

                  {/* Distancia previa en tiempo real */}
                  {(() => {
                    let previewMm = 0
                    if (activeTool === 'dim_horiz') {
                      previewMm = Math.round(Math.abs(hoverPoint.x - firstPoint.x) / scale)
                    } else if (activeTool === 'dim_vert') {
                      previewMm = Math.round(Math.abs(hoverPoint.y - firstPoint.y) / scale)
                    } else {
                      previewMm = Math.round(Math.hypot(hoverPoint.x - firstPoint.x, hoverPoint.y - firstPoint.y) / scale)
                    }
                    return (
                      <g transform={`translate(${(firstPoint.x + hoverPoint.x) / 2}, ${(firstPoint.y + hoverPoint.y) / 2 - 12})`}>
                        <rect x="-32" y="-9" width="64" height="17" rx="3" fill="#0f172a" opacity="0.92" />
                        <text x="0" y="3.5" fontSize="8.5" fontWeight="bold" fill="#38bdf8" textAnchor="middle">
                          {previewMm} mm
                        </text>
                      </g>
                    )
                  })()}
                </g>
              )}

              {/* ── RETÍCULA MAGNÉTICA (SNAP RETICLE) ── */}
              {activeTool !== 'select' && hoverPoint && (
                <g transform={`translate(${hoverPoint.x}, ${hoverPoint.y})`} className="pointer-events-none">
                  <circle
                    r={hoverPoint.snapped ? '6' : '3.5'}
                    fill="none"
                    stroke={hoverPoint.snapped ? '#059669' : '#3b82f6'}
                    strokeWidth={hoverPoint.snapped ? '2' : '1.2'}
                  />
                  <circle r="1.5" fill={hoverPoint.snapped ? '#059669' : '#3b82f6'} />
                  {hoverPoint.snapped && (
                    <g>
                      <rect x="-7.5" y="-7.5" width="15" height="15" fill="none" stroke="#059669" strokeWidth="0.8" strokeDasharray="2 2" />
                      {hoverPoint.label && (
                        <g transform="translate(10, -10)">
                          <rect x="0" y="-8" width={hoverPoint.label.length * 5 + 8} height="12" rx="2" fill="#064e3b" opacity="0.88" />
                          <text x="4" y="1" fontSize="6.5" fill="#a7f3d0" fontWeight="bold">
                            {hoverPoint.label}
                          </text>
                        </g>
                      )}
                    </g>
                  )}
                </g>
              )}

              {/* ═════════════════════════════════════════════════════════ */}
              {/* ── 6. CAJETÍN OFICIAL DE ROTULACIÓN (TITLE BLOCK ISO 7200) ── */}
              {/* ═════════════════════════════════════════════════════════ */}
              <g transform="translate(455, 465)">
                <rect x="0" y="0" width="352" height="95" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
                <line x1="0" y1="32" x2="352" y2="32" stroke="#0f172a" strokeWidth="1" />
                <line x1="0" y1="64" x2="352" y2="64" stroke="#0f172a" strokeWidth="1" />
                <line x1="180" y1="0" x2="180" y2="64" stroke="#0f172a" strokeWidth="1" />
                <line x1="270" y1="0" x2="270" y2="64" stroke="#0f172a" strokeWidth="1" />

                <text x="8" y="14" fontSize="7.5" fill="#64748b" fontWeight="bold">PROYECTO / MODELO:</text>
                <text x="8" y="26" fontSize="10" fontWeight="bold" fill="#0f172a">
                  {activeCab ? activeCab.name : activeBody ? activeBody.name : 'PIEZA_MECANICA'}
                </text>

                <text x="188" y="14" fontSize="7.5" fill="#64748b" fontWeight="bold">ESCALA:</text>
                <text x="188" y="26" fontSize="10" fontWeight="bold" fill="#0f172a">{sheetScale}</text>

                <text x="278" y="14" fontSize="7.5" fill="#64748b" fontWeight="bold">FORMATO:</text>
                <text x="278" y="26" fontSize="9.5" fontWeight="bold" fill="#0f172a">ISO {sheetFormat}</text>

                <text x="8" y="44" fontSize="7.5" fill="#64748b" fontWeight="bold">DISEÑO Y PRODUCCIÓN:</text>
                <text x="8" y="56" fontSize="9" fontWeight="bold" fill="#0f172a">
                  {activeCab ? `Mobiliario a Medida (${activeCab.panels.length} piezas)` : 'Mecanizado CNC OpenCASCADE'}
                </text>

                <text x="188" y="44" fontSize="7.5" fill="#64748b" fontWeight="bold">UNIDADES:</text>
                <text x="188" y="56" fontSize="10" fontWeight="bold" fill="#0f172a">Milímetros (mm)</text>

                <text x="8" y="76" fontSize="7.5" fill="#64748b" fontWeight="bold">TÍTULO DEL PLANO OFICIAL:</text>
                <text x="8" y="88" fontSize="11" fontWeight="bold" fill="#0284c7">
                  PLANO TÉCNICO DE FABRICACIÓN & ENSAMBLE ISO 7200
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
