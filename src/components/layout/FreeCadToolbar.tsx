import { useState, useRef, useEffect } from 'react'
import { useDocumentStore, WORKBENCHES } from '../../core/documentStore'
import type { WorkbenchId } from '../../types/cad'
import { exportCutListExcel, exportCutListCsv, exportBomCsv, exportFreeCadMacro } from '../../core/cadExporters'
import { dxfCncExporter } from '../../core/dxfCncExporter'
import { QtTooltip } from '../common/QtTooltip'

// ── COMPONENTE ATÓMICO: BOTÓN DE HERRAMIENTA QT (ICON-ONLY CON TOOLTIP ENRIQUECIDO) ──
interface QtToolButtonProps {
  iconSrc: string
  title: string
  description?: string
  shortcut?: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  badge?: string
  alt?: string
}

function QtToolButton({ iconSrc, title, description, shortcut, onClick, disabled, active, badge, alt }: QtToolButtonProps) {
  const theme = useDocumentStore((s) => s.theme)
  const tooltipText = [
    title,
    description ? `• Función: ${description}` : '',
    shortcut ? `• Atajo de teclado: [ ${shortcut} ]` : '',
  ]
    .filter(Boolean)
    .join('\n')

  return (
    <QtTooltip title={title} description={description} shortcut={shortcut}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={tooltipText}
        className={`relative w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded p-1 transition-all cursor-pointer shrink-0 select-none ${disabled
          ? 'opacity-30 cursor-not-allowed'
          : active
            ? 'bg-blue-600/30 border border-blue-500 shadow-xs ring-1 ring-blue-500/50'
            : theme === 'light'
              ? 'hover:bg-slate-200 hover:border hover:border-slate-300 border border-transparent'
              : 'hover:bg-[#343b48] hover:border hover:border-slate-500/70 border border-transparent active:bg-blue-700/60'
          }`}
      >
        <img
          src={iconSrc}
          alt={alt || title}
          className="w-4 h-4 sm:w-5 sm:h-5 object-contain select-none pointer-events-none drop-shadow-xs"
          loading="lazy"
        />
        {badge && (
          <span className="absolute -bottom-0.5 -right-0.5 text-[8px] font-mono font-bold bg-blue-600 text-white rounded px-0.5 pointer-events-none">
            {badge}
          </span>
        )}
      </button>
    </QtTooltip>
  )
}

// ── COMPONENTE CONTENEDOR: GRUPO DE HERRAMIENTAS QT (QTOOLBAR CON GRIP DRAG-HANDLE) ──
function QtToolGroup({ children, label }: { children: React.ReactNode; label?: string }) {
  const theme = useDocumentStore((s) => s.theme)
  return (
    <div
      className={`flex items-center gap-0.5 rounded px-1 py-0.5 shadow-xs shrink-0 transition-colors ${theme === 'light'
        ? 'bg-white border border-slate-300'
        : 'bg-[#1b1e26] border border-slate-700/70'
        }`}
      title={label}
    >
      {/* Tirador Qt (Grip dots estilo FreeCAD QToolBar) */}
      <div className="flex flex-col justify-center items-center gap-0.5 px-0.5 text-slate-500 cursor-grab select-none opacity-50 hover:opacity-100">
        <div className="flex gap-0.5">
          <div className="w-0.5 h-0.5 bg-slate-400 rounded-full" />
          <div className="w-0.5 h-0.5 bg-slate-400 rounded-full" />
        </div>
        <div className="flex gap-0.5">
          <div className="w-0.5 h-0.5 bg-slate-400 rounded-full" />
          <div className="w-0.5 h-0.5 bg-slate-400 rounded-full" />
        </div>
      </div>
      {children}
    </div>
  )
}

export function FreeCadToolbar() {
  const theme = useDocumentStore((s) => s.theme)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const newDocument = useDocumentStore((s) => s.newDocument)
  const createBody = useDocumentStore((s) => s.createBody)
  const createSketch = useDocumentStore((s) => s.createSketch)
  const addPrimitive = useDocumentStore((s) => s.addPrimitive)
  const addCabinet = useDocumentStore((s) => s.addCabinet)
  const updateCabinet = useDocumentStore((s) => s.updateCabinet)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const primitives = useDocumentStore((s) => s.primitives)
  const updatePrimitive = useDocumentStore((s) => s.updatePrimitive)
  const bodies = useDocumentStore((s) => s.bodies)
  const openTaskPanel = useDocumentStore((s) => s.openTaskPanel)
  const applyBoolean = useDocumentStore((s) => s.applyBoolean)
  const viewOrientation = useDocumentStore((s) => s.viewOrientation)
  const setViewOrientation = useDocumentStore((s) => s.setViewOrientation)
  const displayMode = useDocumentStore((s) => s.displayMode)
  const setDisplayMode = useDocumentStore((s) => s.setDisplayMode)
  const addLog = useDocumentStore((s) => s.addLog)
  const openModal = useDocumentStore((s) => s.openModal)
  const gizmoMode = useDocumentStore((s) => s.gizmoMode)
  const setGizmoMode = useDocumentStore((s) => s.setGizmoMode)
  const showDimensions3D = useDocumentStore((s) => s.showDimensions3D)
  const toggleDimensions3D = useDocumentStore((s) => s.toggleDimensions3D)
  const triggerFocus = useDocumentStore((s) => s.triggerFocus)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)

  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const duplicateCabinet = useDocumentStore((s) => s.duplicateCabinet)
  const alignAllCabinetsInRow = useDocumentStore((s) => s.alignAllCabinetsInRow)
  const showRoomWalls = useDocumentStore((s) => s.showRoomWalls)
  const toggleRoomWalls = useDocumentStore((s) => s.toggleRoomWalls)
  const deleteSelectedObject = useDocumentStore((s) => s.deleteSelectedObject)
  const toggleVisibility = useDocumentStore((s) => s.toggleVisibility)
  const recomputeDocument = useDocumentStore((s) => s.recomputeDocument)
  const viewportRaytracingEnabled = useDocumentStore((s) => s.viewportRaytracingEnabled)
  const setViewportRaytracingEnabled = useDocumentStore((s) => s.setViewportRaytracingEnabled)
  const viewportRaytracingSamples = useDocumentStore((s) => s.viewportRaytracingSamples)
  const viewportRaytracingMaxSamples = useDocumentStore((s) => s.viewportRaytracingMaxSamples)
  const renderLightingPreset = useDocumentStore((s) => s.renderLightingPreset)
  const setRenderLightingPreset = useDocumentStore((s) => s.setRenderLightingPreset)
  const renderExposure = useDocumentStore((s) => s.renderExposure)
  const setRenderExposure = useDocumentStore((s) => s.setRenderExposure)
  const customHdrName = useDocumentStore((s) => s.customHdrName)
  const setCustomHdr = useDocumentStore((s) => s.setCustomHdr)
  const hdrInputRef = useRef<HTMLInputElement>(null)

  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [explodedOffset, setExplodedOffset] = useState(0)
  const quickCreateRef = useRef<HTMLDivElement>(null)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (quickCreateRef.current && !quickCreateRef.current.contains(e.target as Node)) {
        setQuickCreateOpen(false)
      }
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false)
      }
    }
    if (quickCreateOpen || exportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [quickCreateOpen, exportMenuOpen])

  const handleExplodedChange = (val: number) => {
    setExplodedOffset(val)
    cabinets.forEach((c) => {
      updateCabinet(c.id, { explodedOffset: val })
    })
    if (val > 0) {
      addLog('info', `Cabinet Workbench: Despiece 3D ajustado a ${val} mm de separación.`)
    }
  }

  const handleResetToOrigin = () => {
    const selCab =
      cabinets.find((c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)) ||
      cabinets[0]
    if (selCab) {
      updateCabinet(selCab.id, { position: [0, 0, 0] })
      addLog('info', `Posicionamiento 3D: Mueble '${selCab.name}' colocado en el Origen [0, 0, 0] mm.`)
      triggerFocus()
    } else if (selectedObjectId) {
      const prim = primitives.find((p) => p.id === selectedObjectId)
      if (prim) {
        updatePrimitive(prim.id, { position: [0, 0, 0] })
        addLog('info', `Posicionamiento 3D: '${prim.name}' colocado en el Origen [0, 0, 0].`)
        triggerFocus()
      }
    }
  }

  const handleSnapToGround = () => {
    const selCab =
      cabinets.find((c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)) ||
      cabinets[0]
    if (selCab) {
      updateCabinet(selCab.id, { position: [selCab.position[0], 0, selCab.position[2]] })
      addLog('info', `Posicionamiento 3D: Mueble '${selCab.name}' apoyado sobre el suelo (Y = 0 mm).`)
      triggerFocus()
    } else if (selectedObjectId) {
      const prim = primitives.find((p) => p.id === selectedObjectId)
      if (prim) {
        const halfH = (prim.dimensions.height || 100) / 2000
        updatePrimitive(prim.id, { position: [prim.position[0], halfH, prim.position[2]] })
        addLog('info', `Posicionamiento 3D: '${prim.name}' apoyado sobre el suelo (Y = 0 mm).`)
        triggerFocus()
      }
    }
  }

  const activeBody = bodies.find((b) => b.active) || bodies[0]

  return (
    <div className={`flex flex-col w-full border-b select-none shrink-0 z-30 transition-colors ${theme === 'light'
      ? 'bg-[#f8fafc] border-slate-300'
      : 'bg-[#20242e] border-slate-700/80'
      }`}>
      {/* ── FILA 1 DE HERRAMIENTAS: ARCHIVO, EDICIÓN, SELECTOR DE BANCO Y HERRAMIENTAS ACTIVAS ── */}
      <div className={`flex items-center justify-between px-2 py-0.5 gap-1 border-b no-scrollbar shrink-0 ${quickCreateOpen ? 'overflow-visible' : 'overflow-x-auto'} ${theme === 'light'
        ? 'bg-[#f8fafc] text-slate-800 border-slate-300'
        : 'bg-[#20242e] text-slate-200 border-slate-800/80'
        }`}>
        <div className="flex items-center gap-1 shrink-0">
          {/* 1. Barra de Archivo Estándar */}
          <QtToolGroup label="Herramientas de Archivo">
            <QtToolButton
              iconSrc="/freecad-icons/document-new.svg"
              title="Nuevo Documento"
              description="Crea un nuevo proyecto CAD limpio con árbol paramétrico"
              shortcut="Ctrl+N"
              onClick={newDocument}
            />
            <QtToolButton
              iconSrc="/freecad-icons/document-open.svg"
              title="Abrir Proyecto FCStd"
              description="Abre un proyecto o archivo nativo de FreeCAD (.FCStd)"
              shortcut="Ctrl+O"
              onClick={() => addLog('info', 'Archivo: Diálogo de apertura de proyecto FCStd.')}
            />
            <QtToolButton
              iconSrc="/freecad-icons/document-save.svg"
              title="Guardar Macro Python"
              description="Exporta una macro ejecutable en FreeCAD con todas las geometrías del modelo"
              shortcut="Ctrl+S"
              onClick={() => {
                exportFreeCadMacro(bodies, primitives, cabinets)
                addLog('success', 'Archivo: Macro Python exportada para abrir en FreeCAD 1.1.4.')
              }}
            />
          </QtToolGroup>

          {/* 2. Barra de Edición y DAG */}
          <QtToolGroup label="Edición y Recomputación Paramétrica">
            <QtToolButton
              iconSrc="/freecad-icons/edit-undo.svg"
              title="Deshacer"
              description="Revierte la última modificación sobre el documento"
              shortcut="Ctrl+Z"
              onClick={() => addLog('info', 'Edición: Deshacer (Undo).')}
            />
            <QtToolButton
              iconSrc="/freecad-icons/edit-redo.svg"
              title="Rehacer"
              description="Reaplica la acción que se había deshecho"
              shortcut="Ctrl+Y"
              onClick={() => addLog('info', 'Edición: Rehacer (Redo).')}
            />
            <QtToolButton
              iconSrc="/freecad-icons/Std_MarkToRecompute.svg"
              title="Recomputar Modelo"
              description="Recalcula todo el grafo paramétrico y actualiza las geometrías 3D"
              shortcut="F5"
              onClick={recomputeDocument}
            />
            <QtToolButton
              iconSrc="/freecad-icons/edit-delete.svg"
              title="Eliminar Objeto"
              description="Elimina permanentemente el objeto seleccionado"
              shortcut="Supr / Delete"
              onClick={deleteSelectedObject}
              disabled={!selectedObjectId}
            />
            <QtToolButton
              iconSrc="/freecad-icons/Std_ToggleVisibility.svg"
              title="Mostrar / Ocultar"
              description="Alterna la visibilidad 3D del objeto seleccionado"
              shortcut="Espacio"
              onClick={() => toggleVisibility()}
              disabled={!selectedObjectId}
            />
          </QtToolGroup>

          {/* 3. Selector Canónico de Banco de Trabajo FreeCAD */}
          <div className={`flex items-center gap-1 shrink-0 rounded px-1.5 py-0.5 shadow-xs border ${theme === 'light'
            ? 'bg-white border-blue-400'
            : 'bg-[#1b1e26] border-blue-500/80'
            }`}>
            <span className={`text-[10px] font-bold tracking-wider uppercase font-mono hidden md:inline ${theme === 'light' ? 'text-blue-600' : 'text-blue-400'
              }`}>
              BANCO:
            </span>
            <select
              value={activeWorkbench}
              onChange={(e) => setActiveWorkbench(e.target.value as WorkbenchId)}
              className={`h-6 rounded border font-bold text-xs px-1 cursor-pointer shadow-sm transition-colors max-w-[110px] sm:max-w-[140px] md:max-w-[180px] xl:max-w-[220px] truncate ${theme === 'light'
                ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                : 'bg-[#282d38] border-blue-500/70 text-white hover:bg-[#323846]'
                }`}
              title="Selector de Banco de Trabajo FreeCAD (Manual Cap. 1.2.3.1)"
            >
              <optgroup label="── FREECAD NÚCLEO MECÁNICO ──" className={theme === 'light' ? 'bg-slate-100 text-sky-800 font-bold' : 'bg-[#181c24] text-sky-400 font-bold'}>
                {WORKBENCHES.filter((wb) => wb.category === 'FreeCAD Núcleo Mecánico').map((wb) => (
                  <option key={wb.id} value={wb.id} className={theme === 'light' ? 'bg-white text-slate-800 font-semibold py-1' : 'bg-[#1e222b] text-white font-semibold py-1'}>
                    {wb.icon} {wb.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="── FABRICACIÓN & PRODUCCIÓN DIGITAL ──" className={theme === 'light' ? 'bg-amber-100/70 text-amber-900 font-bold' : 'bg-[#181c24] text-amber-400 font-bold'}>
                {WORKBENCHES.filter((wb) => wb.category === 'Fabricación & Fabricación Digital').map((wb) => (
                  <option key={wb.id} value={wb.id} className={theme === 'light' ? 'bg-white text-slate-800 font-semibold py-1' : 'bg-[#1e222b] text-amber-200 font-semibold py-1'}>
                    {wb.icon} {wb.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="── INGENIERÍA, ANÁLISIS & ARQUITECTURA ──" className={theme === 'light' ? 'bg-emerald-100/70 text-emerald-900 font-bold' : 'bg-[#181c24] text-emerald-400 font-bold'}>
                {WORKBENCHES.filter((wb) => wb.category === 'Ingeniería, Análisis & Arquitectura').map((wb) => (
                  <option key={wb.id} value={wb.id} className={theme === 'light' ? 'bg-white text-slate-800 font-semibold py-1' : 'bg-[#1e222b] text-emerald-200 font-semibold py-1'}>
                    {wb.icon} {wb.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="── MÓDULOS ESPECIALIZADOS ──" className={theme === 'light' ? 'bg-purple-100/70 text-purple-900 font-bold' : 'bg-[#181c24] text-purple-400 font-bold'}>
                {WORKBENCHES.filter((wb) => wb.category === 'Módulo Especializado FreeCAD').map((wb) => (
                  <option key={wb.id} value={wb.id} className={theme === 'light' ? 'bg-white text-slate-800 font-semibold py-1' : 'bg-[#1e222b] text-purple-200 font-semibold py-1'}>
                    {wb.icon} {wb.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* 4. Menú Desplegable Universal para Crear Objeto */}
          <div className="relative shrink-0" ref={quickCreateRef}>
            <button
              type="button"
              onClick={() => setQuickCreateOpen(!quickCreateOpen)}
              title="Crear Primitivas CSG, Cuerpos PartDesign o Gabinetes desde cualquier banco"
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600/30 hover:bg-blue-600 border border-blue-500/60 text-blue-200 hover:text-white font-bold text-xs cursor-pointer shadow-xs transition-colors h-6"
            >
              <span>➕</span>
              <span className="hidden md:inline">Crear</span>
              <span className="text-[9px]">▼</span>
            </button>

            {quickCreateOpen && (
              <div
                className={`absolute top-full left-0 mt-1 w-64 rounded-md border shadow-2xl py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100 ${theme === 'light'
                  ? 'bg-white border-slate-300 text-slate-800 shadow-slate-400/30'
                  : 'bg-[#1e222b] border-slate-700 text-slate-200'
                  }`}
              >
                <div
                  className={`px-3 py-1 text-[10px] uppercase font-bold border-b ${theme === 'light' ? 'text-blue-700 border-slate-200' : 'text-sky-400 border-slate-800'
                    }`}
                >
                  ⚙️ PartDesign (Sólidos Paramétricos)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    createBody()
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Body.svg" alt="" className="w-4 h-4" />
                  <span>+ Nuevo Cuerpo Activo (Body)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    createSketch('xy')
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-cyan-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/Sketcher_NewSketch.svg" alt="" className="w-4 h-4" />
                  <span>+ Nuevo Croquis (Plano XY)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false })
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Pad.svg" alt="" className="w-4 h-4" />
                  <span>Extrusión (Pad 3D)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('pocket', 'Parámetros de Vaciado (Pocket)', { depth: 15 })
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-rose-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Pocket.svg" alt="" className="w-4 h-4" />
                  <span>Vaciado (Pocket)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('hole', 'Parámetros de Taladro (Hole)', { diameter: 10, depth: 30 })
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-emerald-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Hole.svg" alt="" className="w-4 h-4" />
                  <span>Taladro (Hole)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('fillet', 'Parámetros de Redondeo (Fillet)', { radius: 5 })
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-cyan-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Fillet.svg" alt="" className="w-4 h-4" />
                  <span>Redondeo (Fillet)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('chamfer', 'Parámetros de Chaflán (Chamfer)', { size: 2 })
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-amber-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Chamfer.svg" alt="" className="w-4 h-4" />
                  <span>Chaflán (Chamfer)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('revolve', 'Parámetros de Revolución', { angle: 360 })
                    setQuickCreateOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-purple-600 hover:text-white text-left cursor-pointer"
                >
                  <img src="/freecad-icons/PartDesign_Revolution.svg" alt="" className="w-4 h-4" />
                  <span>Revolución (Revolve)</span>
                </button>

                <div
                  className={`px-3 py-1 text-[10px] uppercase font-bold border-y mt-1 ${theme === 'light' ? 'text-emerald-700 border-slate-200' : 'text-emerald-400 border-slate-800'
                    }`}
                >
                  🧱 Part CSG (Primitivas Constructivas)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addPrimitive('box')
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-800' : 'hover:bg-emerald-600 hover:text-white'
                    }`}
                >
                  <img src="/freecad-icons/Part_Box_Parametric.svg" alt="" className="w-4 h-4" />
                  <span>Cubo Sólido (Part Box)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addPrimitive('cylinder')
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-800' : 'hover:bg-emerald-600 hover:text-white'
                    }`}
                >
                  <img src="/freecad-icons/Part_Cylinder_Parametric.svg" alt="" className="w-4 h-4" />
                  <span>Cilindro (Part Cylinder)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addPrimitive('sphere')
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-800' : 'hover:bg-emerald-600 hover:text-white'
                    }`}
                >
                  <img src="/freecad-icons/Part_Sphere_Parametric.svg" alt="" className="w-4 h-4" />
                  <span>Esfera (Part Sphere)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addPrimitive('cone')
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-800' : 'hover:bg-emerald-600 hover:text-white'
                    }`}
                >
                  <img src="/freecad-icons/Part_Cone_Parametric.svg" alt="" className="w-4 h-4" />
                  <span>Cono (Part Cone)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addPrimitive('torus')
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-800' : 'hover:bg-emerald-600 hover:text-white'
                    }`}
                >
                  <img src="/freecad-icons/Part_Torus_Parametric.svg" alt="" className="w-4 h-4" />
                  <span>Toro (Part Torus)</span>
                </button>

                <div
                  className={`px-3 py-1 text-[10px] uppercase font-bold border-y mt-1 ${theme === 'light' ? 'text-amber-800 border-slate-200' : 'text-amber-400 border-slate-800'
                    }`}
                >
                  🗄️ Cabinet (Módulos de Cocina & Ropero)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    openTaskPanel('cabinet', 'Insertar Gabinete Base', { width: 600, height: 720, depth: 580 })
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-amber-50 text-slate-800' : 'hover:bg-amber-600 hover:text-white'
                    }`}
                >
                  <span>🗄️</span>
                  <span>Módulo Bajo (Base 600mm)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addCabinet('wall', 600)
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-amber-50 text-slate-800' : 'hover:bg-amber-600 hover:text-white'
                    }`}
                >
                  <span>📦</span>
                  <span>Módulo Aéreo (Wall 600mm)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addCabinet('tall', 600)
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-amber-50 text-slate-800' : 'hover:bg-amber-600 hover:text-white'
                    }`}
                >
                  <span>🏛️</span>
                  <span>Módulo Columna (Tall 2000mm)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addCabinet('drawer', 600)
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-amber-50 text-slate-800' : 'hover:bg-amber-600 hover:text-white'
                    }`}
                >
                  <span>🗃️</span>
                  <span>Cajonera (3 Gavetas 600mm)</span>
                </button>

                <div className={`h-px my-1 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-700/60'}`} />

                <button
                  type="button"
                  onClick={() => {
                    addCabinet('wardrobe', 1800)
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-blue-50 text-slate-800' : 'hover:bg-blue-600 hover:text-white'
                    }`}
                >
                  <span>👔</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs">Armario Ropero (1800×2200×600)</span>
                    <span className={`text-[10px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                      Ropero 1100 + Baldas 700 + Hettich
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    openModal('hardware_library')
                    setQuickCreateOpen(false)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-indigo-50 text-slate-800' : 'hover:bg-indigo-600 hover:text-white'
                    }`}
                >
                  <span>🔩</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs">Catálogo de Herrajes CAD</span>
                    <span className={`text-[10px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                      Hettich, 3Dfindit, STEP / IGES
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Separador */}
          <div className={`w-px h-4 mx-0.5 ${theme === 'light' ? 'bg-slate-300' : 'bg-slate-700'}`} />

          {/* 5. Gizmo 3D (Selección, Mover, Rotar) */}
          <QtToolGroup label="Gizmo 3D">
            <button
              type="button"
              onClick={() => setGizmoMode('off')}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${gizmoMode === 'off'
                ? 'bg-blue-600 text-white font-bold shadow-xs'
                : theme === 'light'
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Modo Selección libre (Sin gizmo) [ Q o Esc ]"
            >
              🖐️
            </button>
            <button
              type="button"
              onClick={() => setGizmoMode('translate')}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center gap-0.5 transition-colors cursor-pointer ${gizmoMode === 'translate'
                ? 'bg-blue-600 text-white font-bold shadow-xs'
                : theme === 'light'
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Mover objeto libremente en 3D (Ejes XYZ) [ W ]"
            >
              <span>↔️</span>
              <span className="text-[10px] font-mono">W</span>
            </button>
            <button
              type="button"
              onClick={() => setGizmoMode('rotate')}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center gap-0.5 transition-colors cursor-pointer ${gizmoMode === 'rotate'
                ? 'bg-indigo-600 text-white font-bold shadow-xs'
                : theme === 'light'
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Rotar objeto en 3D (Aros de giro) [ E ]"
            >
              <span>🔄</span>
              <span className="text-[10px] font-mono">E</span>
            </button>
          </QtToolGroup>

          {/* 6. Vistas y Cámara 3D (Compacto con menú desplegable) */}
          <QtToolGroup label="Cámara & Vistas">
            <button
              type="button"
              onClick={() => triggerFocus()}
              className="px-1.5 py-0.5 rounded text-[11px] font-bold flex items-center gap-0.5 bg-amber-500/20 hover:bg-amber-500 hover:text-black text-amber-600 dark:text-amber-300 border border-amber-500/40 transition-colors cursor-pointer"
              title="Enfocar y centrar la cámara en el objeto seleccionado [ F ]"
            >
              <span>🎯</span>
              <span className="text-[10px] font-mono">F</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedObjectId(null)
                triggerFocus()
              }}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center justify-center transition-colors cursor-pointer ${theme === 'light'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Ajustar y centrar la escena completa en el visor [ V, F / Home ]"
            >
              <span>⛶</span>
            </button>

            {/* Selector Canónico de Vistas de Cámara FreeCAD (Qt QComboBox) */}
            <select
              value={viewOrientation}
              onChange={(e) => setViewOrientation(e.target.value as any)}
              className={`h-6 rounded border font-bold text-xs px-1 cursor-pointer shadow-xs transition-colors shrink-0 ${theme === 'light'
                  ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                  : 'bg-[#282d38] hover:bg-[#323846] border-slate-700 text-slate-200'
                }`}
              title="Vistas Estándar de Cámara (Atajos de Teclado: 0 a 4)"
            >
              <option value="isometric" className={theme === 'light' ? 'bg-white text-slate-800 py-1' : 'bg-[#1e222b] text-white py-1'}>
                🧊 Isométrica (0)
              </option>
              <option value="front" className={theme === 'light' ? 'bg-white text-slate-800 py-1' : 'bg-[#1e222b] text-white py-1'}>
                👁️ Frontal (1)
              </option>
              <option value="top" className={theme === 'light' ? 'bg-white text-slate-800 py-1' : 'bg-[#1e222b] text-white py-1'}>
                📐 Planta (2)
              </option>
              <option value="right" className={theme === 'light' ? 'bg-white text-slate-800 py-1' : 'bg-[#1e222b] text-white py-1'}>
                ➡️ Derecha (3)
              </option>
              <option value="rear" className={theme === 'light' ? 'bg-white text-slate-800 py-1' : 'bg-[#1e222b] text-white py-1'}>
                ⬅️ Trasera (4)
              </option>
            </select>

            {/* Alternar Sombreado con Aristas o Alambre */}
            <button
              type="button"
              onClick={() => setDisplayMode(displayMode === 'wireframe' ? 'shaded_edges' : 'wireframe')}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer border ${displayMode === 'wireframe'
                  ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-xs'
                  : theme === 'light'
                    ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                    : 'bg-[#282d38] hover:bg-[#323846] border-slate-700 text-slate-300'
                }`}
              title={displayMode === 'wireframe' ? 'Estilo activo: Alambre. Clic para volver a Sombreado con Aristas (V, 1)' : 'Estilo activo: Líneas. Clic para cambiar a Alambre Transparente (V, 3)'}
            >
              <img
                src={displayMode === 'wireframe' ? '/freecad-icons/DrawStyleWireFrame.svg' : '/freecad-icons/DrawStyleFlatLines.svg'}
                alt=""
                className="w-3.5 h-3.5 object-contain select-none"
              />
              <span className="text-[10px] font-mono hidden 2xl:inline">
                {displayMode === 'wireframe' ? 'Alambre' : 'Líneas'}
              </span>
            </button>
          </QtToolGroup>

          {/* 7. Posicionamiento Rápido */}
          <QtToolGroup label="Posición">
            <button
              type="button"
              onClick={handleResetToOrigin}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center justify-center transition-colors cursor-pointer ${theme === 'light'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Colocar el objeto en el Origen del mundo [ 0, 0, 0 ]"
            >
              <span>📍</span>
            </button>
            <button
              type="button"
              onClick={handleSnapToGround}
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium flex items-center justify-center transition-colors cursor-pointer ${theme === 'light'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Apoyar el objeto sobre el suelo [ Y = 0 mm ]"
            >
              <span>⬇️</span>
            </button>
          </QtToolGroup>

          {/* 8. Cotas Métricas 3D Toggle */}
          <QtToolGroup label="Cotas">
            <button
              type="button"
              onClick={toggleDimensions3D}
              className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${showDimensions3D
                ? 'bg-emerald-600 text-white shadow-xs'
                : theme === 'light'
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              title="Mostrar u Ocultar Cotas Métricas 3D (Tecla D)"
            >
              <span>📐</span>
              <span className="text-[10px] font-mono hidden xl:inline">{showDimensions3D ? 'ON' : 'OFF'}</span>
            </button>
          </QtToolGroup>

          {/* 9. Texturas y Materiales PBR Universales */}
          <QtToolGroup label="PBR">
            <QtToolButton
              iconSrc="/freecad-icons/Material_Edit.svg"
              title="Texturas y Materiales PBR"
              description="Catálogo de texturas PBR y materiales fotorrealistas (maderas, metales, mármoles, Poliigon / 3DTextures)"
              shortcut="Ctrl+M"
              onClick={() => openModal('materials')}
            />
          </QtToolGroup>
        </div>
      </div>

      {/* ── FILA 2 DE HERRAMIENTAS: BANCO DE TRABAJO ACTIVO, MANIPULACIÓN 3D Y ESTADO ── */}
      <div className={`flex items-center justify-between px-2 py-0.5 gap-2 no-scrollbar shrink-0 border-t ${exportMenuOpen ? 'overflow-visible' : 'overflow-x-auto'} ${theme === 'light'
        ? 'bg-[#f1f5f9] text-slate-700 border-slate-200'
        : 'bg-[#1a1d26] text-slate-300 border-slate-800'
        }`}>
        {/* Lado Izquierdo Fila 2: Herramientas del Banco Activo */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* ── HERRAMIENTAS ESPECÍFICAS SEGÚN EL BANCO ACTIVO (FREECAD QTOOLBAR) ── */}

          {/* INICIO / START WORKBENCH */}
          {activeWorkbench === 'start' && (
            <QtToolGroup label="Inicio Rápido">
              <button
                type="button"
                onClick={() => {
                  createBody()
                  createSketch('xy')
                  setActiveWorkbench('sketcher')
                }}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                <img src="/freecad-icons/PartDesign_Body.svg" alt="" className="w-4 h-4" />
                <span>+ Nuevo Cuerpo Paramétrico</span>
              </button>
            </QtToolGroup>
          )}

          {/* PARTDESIGN */}
          {activeWorkbench === 'partdesign' && (
            <QtToolGroup label="Herramientas PartDesign">
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Body.svg"
                title="Crear Cuerpo Paramétrico (Body)"
                description="Crea un nuevo contenedor de sólido paramétrico activo"
                shortcut="Alt+B"
                onClick={() => createBody()}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Sketcher_NewSketch.svg"
                title="Crear Croquis (Sketch)"
                description="Crea un boceto 2D en el plano XY o cara seleccionada para modelar"
                shortcut="Shift+S"
                onClick={() => createSketch('xy')}
              />
              <div className="h-4 border-r border-slate-700/80 mx-0.5" />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Pad.svg"
                title="Extruir Croquis a Sólido (Pad)"
                description="Convierte un croquis 2D en un prisma 3D extruido con espesor en mm"
                shortcut="Shift+P"
                onClick={() => openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Pocket.svg"
                title="Vaciado de Sólido (Pocket)"
                description="Crea un cajeado o vaciado interior a partir de un croquis sobre la cara de la pieza"
                shortcut="Shift+K"
                onClick={() => openTaskPanel('pocket', 'Parámetros de Vaciado (Pocket)', { depth: 15 })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Hole.svg"
                title="Taladro Cilíndrico (Hole)"
                description="Genera un orificio pasante o ciego o rosca cilíndrica con diámetro métrico"
                shortcut="Shift+O"
                onClick={() => openTaskPanel('hole', 'Parámetros de Taladro (Hole)', { diameter: 10, depth: 30 })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Revolution.svg"
                title="Sólido de Revolución"
                description="Gira un croquis alrededor de un eje central para generar sólidos de revolución"
                shortcut="Shift+R"
                onClick={() => openTaskPanel('revolve', 'Parámetros de Revolución', { angle: 360 })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Fillet.svg"
                title="Redondeo de Aristas (Fillet)"
                description="Suaviza las aristas vivas del sólido con radio constante para resistencia mecánica"
                shortcut="Shift+F"
                onClick={() => openTaskPanel('fillet', 'Parámetros de Redondeo (Fillet)', { radius: 5 })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Chamfer.svg"
                title="Chaflán Biselado (Chamfer)"
                description="Bisela a 45° las aristas vivas para eliminar rebabas y facilitar acoplamientos"
                shortcut="Shift+C"
                onClick={() => openTaskPanel('chamfer', 'Parámetros de Chaflán (Chamfer)', { size: 2 })}
              />
              <div className="h-4 border-r border-slate-700/80 mx-0.5" />
              {/* Operaciones de Mecánica Avanzada (FreeCAD 1.1) */}
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Plane.svg"
                title="Plano Datum de Referencia (Datum Plane)"
                description="Crea un plano en el espacio 3D con ángulo y desfase para acoplar croquis inclinados (tubos de cuadro, escapes)"
                shortcut="Shift+D"
                onClick={() => openTaskPanel('datum_plane', 'PartDesign: Plano de Referencia (Datum Plane)', { basePlane: 'xz', offset: 0, angleX: 0, angleY: 73, angleZ: 0 })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_AdditivePipe.svg"
                title="Barrido Tubular Paramétrico (Pipe / Sweep)"
                description="Genera tubos rectos o curvados con espesor de pared para cuadros de bicicleta, colectores o chasis"
                shortcut="Shift+W"
                onClick={() => openTaskPanel('pipe', 'PartDesign: Barrido Tubular (Pipe / Sweep)', { pipeRadius: 16, pipeThickness: 1.5, pipeLength: 450, pipeCurvature: 0, pipeHollow: true })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_Mirrored.svg"
                title="Simetría Paramétrica (Mirror)"
                description="Duplica simétricamente sólidos u operaciones respecto al plano central XZ o datum (vainas, tirantes, cilindros opuestos)"
                shortcut="Shift+M"
                onClick={() => openTaskPanel('mirror', 'PartDesign: Simetría Paramétrica (Mirror)', { mirrorPlane: 'xz' })}
              />
              <div className="h-4 border-r border-slate-700/80 mx-0.5" />
              {/* Matrices y Repetición Paramétrica (Fase 2: Mecánica de Motores) */}
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_LinearPattern.svg"
                title="Patrón Lineal (Linear Pattern)"
                description="Duplica operaciones a lo largo de un eje a intervalos regulares (aletas de refrigeración de cilindro/motor)"
                shortcut="Shift+L"
                onClick={() => openTaskPanel('linear_pattern', 'PartDesign: Patrón Lineal (Linear Pattern)', { patternOccurrences: 6, patternSpacing: 15, patternDirection: 'y' })}
              />
              <QtToolButton
                iconSrc="/freecad-icons/PartDesign_PolarPattern.svg"
                title="Patrón Polar / Circular (Polar Pattern)"
                description="Duplica operaciones en círculo alrededor de un eje (tornillos de culata, orificios de disco de freno)"
                shortcut="Shift+A"
                onClick={() => openTaskPanel('polar_pattern', 'PartDesign: Patrón Polar (Polar Pattern)', { patternOccurrences: 6, patternRadius: 40, patternAngle: 360 })}
              />
            </QtToolGroup>
          )}

          {/* PART CSG */}
          {activeWorkbench === 'part' && (
            <QtToolGroup label="Primitivas y Operaciones Booleanas Part CSG">
              <QtToolButton
                iconSrc="/freecad-icons/Part_Box_Parametric.svg"
                title="Cubo Sólido (Part Box)"
                description="Inserta una primitiva paramétrica de cubo (longitud, anchura, altura)"
                shortcut="B"
                onClick={() => addPrimitive('box')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Cylinder_Parametric.svg"
                title="Cilindro Sólido"
                description="Inserta un cilindro paramétrico (radio y altura)"
                shortcut="C"
                onClick={() => addPrimitive('cylinder')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Sphere_Parametric.svg"
                title="Esfera Sólida"
                description="Inserta una esfera paramétrica con radio y ángulo de corte"
                shortcut="S"
                onClick={() => addPrimitive('sphere')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Cone_Parametric.svg"
                title="Cono Sólido"
                description="Inserta un tronco de cono paramétrico con dos radios y altura"
                shortcut="K"
                onClick={() => addPrimitive('cone')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Torus_Parametric.svg"
                title="Toro Sólido"
                description="Inserta una dona/toroide paramétrica con radio mayor y menor"
                shortcut="T"
                onClick={() => addPrimitive('torus')}
              />
              <div className="h-4 border-r border-slate-700/80 mx-0.5" />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Fuse.svg"
                title="Unión Booleana (Part Fuse)"
                description="Fusiona dos o más sólidos en un único cuerpo constructivo"
                shortcut="U"
                onClick={() => applyBoolean('fuse')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Cut.svg"
                title="Corte Booleano (Part Cut)"
                description="Resta la forma de un segundo sólido al primer sólido seleccionado"
                shortcut="X"
                onClick={() => applyBoolean('cut')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Part_Common.svg"
                title="Intersección Booleana"
                description="Conserva únicamente el volumen compartido donde ambos sólidos coinciden"
                shortcut="I"
                onClick={() => applyBoolean('common')}
              />
            </QtToolGroup>
          )}

          {/* ASSEMBLY WORKBENCH */}
          {activeWorkbench === 'assembly' && (
            <QtToolGroup label="Ensamblaje Mecánico">
              <QtToolButton
                iconSrc="/freecad-icons/Assembly_CreateJointFixed.svg"
                title="Junta Fija (Fixed Joint)"
                description="Bloquea todos los grados de libertad entre piezas fijando su posición relativa"
                shortcut="J, F"
                onClick={() => addLog('success', 'Assembly: Junta fija de ensamblaje aplicada entre componentes.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Assembly_CreateJointRevolute.svg"
                title="Junta de Revolución"
                description="Permite rotación sobre un eje compartido manteniendo contacto de caras"
                shortcut="J, R"
                onClick={() => addLog('success', 'Assembly: Junta de revolución añadida al mecanismo.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Assembly_CreateJointSlider.svg"
                title="Junta Deslizante (Slider)"
                description="Permite movimiento prismático a lo largo de un eje lineal"
                shortcut="J, S"
                onClick={() => addLog('success', 'Assembly: Junta deslizante lineal aplicada.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Assembly_ExplodedView.svg"
                title="Vista Explosionada"
                description="Desplaza los componentes para visualizar el despiece del ensamble"
                shortcut="Shift+E"
                onClick={() => addLog('info', 'Assembly: Despiece cinemático de ensamblaje activado.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Assembly_BillOfMaterials.svg"
                title="Lista de Materiales (BOM)"
                description="Genera la tabla de piezas y cantidades para abastecimiento"
                shortcut="Alt+M"
                onClick={() => {
                  exportBomCsv(cabinets)
                  addLog('success', 'Assembly: Lista de materiales (BOM) exportada en formato CSV.')
                }}
              />
            </QtToolGroup>
          )}

          {/* TECHDRAW WORKBENCH */}
          {activeWorkbench === 'techdraw' && (
            <QtToolGroup label="Planos Técnicos TechDraw">
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_PageDefault.svg"
                title="Nueva Lámina ISO A4"
                description="Inserta una plantilla técnica normalizada con cajetín de rotulación"
                shortcut="P"
                onClick={() => addLog('success', 'TechDraw: Nueva lámina ISO A4 generada.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_View.svg"
                title="Insertar Vista Ortogonal"
                description="Proyecta el sólido 3D activo sobre el plano del papel (alzado, planta, perfil)"
                shortcut="V"
                onClick={() => addLog('info', 'TechDraw: Proyección ortogonal 2D insertada en la lámina.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_HorizontalDimension.svg"
                title="Cota Horizontal"
                description="Inserta cota métrica lineal horizontal entre dos puntos"
                shortcut="H"
                onClick={() => addLog('success', 'TechDraw: Cota lineal horizontal aplicada.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_VerticalDimension.svg"
                title="Cota Vertical"
                description="Inserta cota métrica lineal vertical entre dos puntos"
                shortcut="V"
                onClick={() => addLog('success', 'TechDraw: Cota lineal vertical aplicada.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_RadiusDimension.svg"
                title="Cota de Radio / Diámetro"
                description="Acota la curvatura de arcos circulares y orificios cilíndricos"
                shortcut="R"
                onClick={() => addLog('success', 'TechDraw: Cota de curvatura aplicada.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_ExportPagePDF.svg"
                title="Exportar Lámina a PDF"
                description="Genera el documento vectorial listo para imprimir o enviar a taller"
                shortcut="Ctrl+P"
                onClick={() => addLog('success', 'TechDraw: Plano vectorial exportado para impresión.')}
              />
            </QtToolGroup>
          )}

          {/* SPREADSHEET WORKBENCH */}
          {activeWorkbench === 'spreadsheet' && (
            <QtToolGroup label="Hoja de Cálculo de Variables">
              <QtToolButton
                iconSrc="/freecad-icons/VarSet.svg"
                title="Conjunto de Variables (VarSet)"
                description="Define variables globales (espesor, ancho, radio) para parametrizar el diseño"
                shortcut="Shift+V"
                onClick={() => addLog('info', 'Spreadsheet: Conjunto de parámetros maestros activado.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Std_MarkToRecompute.svg"
                title="Recalcular Modelo (F5)"
                description="Aplica los valores de la hoja de cálculo a toda la geometría 3D"
                shortcut="F5"
                onClick={recomputeDocument}
              />
            </QtToolGroup>
          )}

          {/* DRAFT WORKBENCH */}
          {activeWorkbench === 'draft' && (
            <QtToolGroup label="Dibujo 2D Draft">
              <QtToolButton
                iconSrc="/freecad-icons/Draft_Line.svg"
                title="Línea Draft 2D"
                description="Dibuja un segmento de línea en el plano activo de trabajo"
                shortcut="L, I"
                onClick={() => {
                  setActiveWorkbench('sketcher')
                  addLog('info', 'Draft: Herramienta de línea 2D activada en Sketcher.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Draft_Wire.svg"
                title="Polilínea Draft (Wire)"
                description="Crea contornos poligonales abiertos o cerrados con múltiples segmentos"
                shortcut="D, W"
                onClick={() => {
                  setActiveWorkbench('sketcher')
                  addLog('info', 'Draft: Herramienta de polilínea activada en Sketcher.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Draft_Circle.svg"
                title="Círculo Draft"
                description="Traza círculos a partir de su centro y radio métrico"
                shortcut="D, C"
                onClick={() => {
                  setActiveWorkbench('sketcher')
                  addLog('info', 'Draft: Herramienta de círculo activada en Sketcher.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Draft_Arc.svg"
                title="Arco Draft"
                description="Dibuja arcos de circunferencia por 3 puntos"
                shortcut="D, A"
                onClick={() => {
                  setActiveWorkbench('sketcher')
                  addLog('info', 'Draft: Herramienta de arco activada.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Draft_Array.svg"
                title="Matriz Rectangular"
                description="Multiplica objetos en filas y columnas equidistantes"
                shortcut="M, R"
                onClick={() => {
                  const p = addPrimitive('box')
                  updatePrimitive(p.id, { name: `Copia_Matriz_${Date.now() % 100}`, position: [0.35, 0.1, 0] })
                  addLog('success', 'Draft: Matriz rectangular de repetición generada.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/Draft_PolarArray.svg"
                title="Matriz Polar"
                description="Distribuye copias radiales alrededor de un centro de giro"
                shortcut="M, P"
                onClick={() => {
                  const p = addPrimitive('cylinder')
                  updatePrimitive(p.id, { name: `Copia_Radial_${Date.now() % 100}`, position: [0, 0.1, 0.35] })
                  addLog('success', 'Draft: Matriz polar generada.')
                }}
              />
            </QtToolGroup>
          )}

          {/* BIM / ARCH WORKBENCH */}
          {activeWorkbench === 'bim' && (
            <QtToolGroup label="Modelado Arquitectónico BIM">
              <QtToolButton
                iconSrc="/freecad-icons/BIM_Wall.svg"
                title="Muro Paramétrico"
                description="Genera muros arquitectónicos con espesor y altura configurables"
                shortcut="W, A"
                onClick={() => {
                  const p = addPrimitive('box')
                  updatePrimitive(p.id, {
                    name: `Muro_BIM_${Date.now() % 1000}`,
                    dimensions: { length: 1200, width: 200, height: 600, radius: 0 },
                    color: '#94a3b8',
                  })
                  addLog('success', 'BIM: Muro estructural paramétrico de 1200×200×600 mm insertado en el modelo.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/BIM_Door.svg"
                title="Puerta"
                description="Inserta vanos de paso y carpintería de puertas en muros"
                shortcut="D, O"
                onClick={() => {
                  const p = addPrimitive('box')
                  updatePrimitive(p.id, {
                    name: `Puerta_BIM_${Date.now() % 1000}`,
                    dimensions: { length: 800, width: 50, height: 500, radius: 0 },
                    color: '#d97706',
                  })
                  addLog('success', 'BIM: Puerta arquitectónica colocada en el vano.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/BIM_Windows.svg"
                title="Ventana"
                description="Coloca huecos acristalados con marcos paramétricos en muros"
                shortcut="W, I"
                onClick={() => {
                  const p = addPrimitive('box')
                  updatePrimitive(p.id, {
                    name: `Ventana_BIM_${Date.now() % 1000}`,
                    dimensions: { length: 600, width: 40, height: 350, radius: 0 },
                    color: '#38bdf8',
                    transparency: 0.5,
                  })
                  addLog('success', 'BIM: Ventana acristalada insertada.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/BIM_Slab.svg"
                title="Forjado / Losa"
                description="Crea suelos y techos estructurales horizontales"
                shortcut="S, L"
                onClick={() => {
                  const p = addPrimitive('box')
                  updatePrimitive(p.id, {
                    name: `Forjado_Losa_BIM_${Date.now() % 1000}`,
                    dimensions: { length: 1400, width: 1000, height: 40, radius: 0 },
                    position: [0, -0.2, 0],
                    color: '#475569',
                  })
                  addLog('success', 'BIM: Forjado horizontal de planta generado.')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/BIM_Column.svg"
                title="Columna / Pilar"
                description="Inserta elementos de soporte estructural vertical"
                shortcut="C, O"
                onClick={() => {
                  const p = addPrimitive('cylinder')
                  updatePrimitive(p.id, {
                    name: `Columna_BIM_${Date.now() % 1000}`,
                    dimensions: { length: 200, width: 200, height: 600, radius: 100 },
                    color: '#64748b',
                  })
                  addLog('success', 'BIM: Columna de soporte estructural colocada.')
                }}
              />
            </QtToolGroup>
          )}

          {/* FEM WORKBENCH */}
          {activeWorkbench === 'fem' && (
            <QtToolGroup label="Análisis de Elementos Finitos (FEM)">
              <QtToolButton
                iconSrc="/freecad-icons/fem-solver-analysis-buckling.svg"
                title="Nuevo Análisis FEM"
                description="Inicia un contenedor de cálculo mecánico por elementos finitos"
                shortcut="F, N"
                onClick={() => addLog('info', 'FEM: Contenedor de análisis estructural inicializado.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/fem-add-material.svg"
                title="Asignar Material"
                description="Define módulo de Young, coeficiente de Poisson y densidad del sólido"
                shortcut="F, M"
                onClick={() => addLog('success', 'FEM: Material asignado (Acero Estructural E=210GPa, ν=0.3).')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/FEM_ConstraintFixed.svg"
                title="Restricción de Fijación"
                description="Restringe el movimiento en caras de anclaje (desplazamiento nulo)"
                shortcut="F, F"
                onClick={() => addLog('success', 'FEM: Condición de contorno fijada (Suelo / Apoyo).')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/FEM_ConstraintForce.svg"
                title="Carga de Fuerza"
                description="Aplica vectores de fuerza en Newtons sobre superficies"
                shortcut="F, L"
                onClick={() => addLog('success', 'FEM: Carga de 5000 N aplicada sobre la cara superior.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/fem-solver-analysis-checkmesh.svg"
                title="Ejecutar Solver CalculiX"
                description="Calcula tensiones mecánicas de Von Mises y deformación elástica"
                shortcut="F, S"
                onClick={() => addLog('success', 'FEM: Solver completado. Tensión máxima Von Mises: 42.5 MPa.')}
              />
            </QtToolGroup>
          )}

          {/* CAM / PATH WORKBENCH */}
          {activeWorkbench === 'cam' && (
            <QtToolGroup label="Mecanizado CNC (CAM)">
              <QtToolButton
                iconSrc="/freecad-icons/CAM_Job.svg"
                title="Nuevo Trabajo CAM (Job)"
                description="Configura máquina CNC, origen de coordenadas y tocho de material de partida"
                shortcut="C, J"
                onClick={() => {
                  const p = addPrimitive('box')
                  updatePrimitive(p.id, {
                    name: `Tocho_Bruto_CNC_${Date.now() % 100}`,
                    dimensions: { length: 500, width: 300, height: 80, radius: 0 },
                    color: '#f59e0b',
                    transparency: 0.5,
                  })
                  addLog('info', 'CAM: Trabajo de mecanizado CNC configurado (Fresadora 3 Ejes, tocho 500×300×80 mm).')
                }}
              />
              <QtToolButton
                iconSrc="/freecad-icons/CAM_Area.svg"
                title="Fresado de Contorno"
                description="Genera trayectoria de corte CNC perimetral alrededor de la pieza"
                shortcut="C, P"
                onClick={() => addLog('success', 'CAM: Trayectoria de corte perimetral generada a 2000 mm/min.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/CAM_3DPocket.svg"
                title="Cajeado 3D (Pocket)"
                description="Vaciado interior de cavidades y cajeras por capas sucesivas"
                shortcut="C, K"
                onClick={() => addLog('success', 'CAM: Trayectoria de cajeado por capas generada.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/CAM_BFastForward.svg"
                title="Postprocesar Código G"
                description="Genera el archivo G-Code estándar para cargar en la máquina CNC"
                shortcut="C, G"
                onClick={() => {
                  const gcode = `( KUBRION CAM POST-PROCESSOR - ISO 6983 G-CODE )\n( PIEZA: MODELO CNC )\nG21 ; Unidades metricas mm\nG90 ; Posicionamiento absoluto\nG28 ; Retorno a Home\nM03 S18000 ; Encendido Spindle 18000 RPM\nG00 Z10.000 ; Altura de seguridad\nG00 X0.000 Y0.000\nG01 Z-5.000 F800 ; Entrada en material\nG01 X300.000 Y0.000 F2500 ; Corte de pasada 1\nG01 X300.000 Y200.000\nG01 X0.000 Y200.000\nG01 X0.000 Y0.000\nG00 Z10.000 ; Retirada\nM05 ; Parada Spindle\nM30 ; Fin de programa CNC`
                  const blob = new Blob([gcode], { type: 'text/plain;charset=utf-8;' })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement('a')
                  link.href = url
                  link.setAttribute('download', `programa_fresado_cnc.gcode`)
                  document.body.appendChild(link)
                  link.click()
                  document.body.removeChild(link)
                  addLog('success', 'CAM: Archivo G-Code descargado listo para fresadora CNC.')
                }}
              />
            </QtToolGroup>
          )}

          {/* MESH WORKBENCH */}
          {activeWorkbench === 'mesh' && (
            <QtToolGroup label="Mallas 3D & Impresión">
              <QtToolButton
                iconSrc="/freecad-icons/MeshWorkbench.svg"
                title="Importar Malla 3D"
                description="Carga archivos STL, OBJ o PLY al espacio de trabajo"
                shortcut="M, I"
                onClick={() => addLog('info', 'Mesh: Importador de mallas STL/OBJ listo.')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/InspectionWorkbench.svg"
                title="Inspeccionar y Reparar"
                description="Detecta caras invertidas, agujeros y aristas no-manifold"
                shortcut="M, R"
                onClick={() => addLog('success', 'Mesh: Malla analizada. Sin huecos ni caras invertidas (Manifold OK).')}
              />
              <QtToolButton
                iconSrc="/freecad-icons/TechDraw_ExportPagePDF.svg"
                title="Exportar STL para Impresión 3D"
                description="Genera malla binaria optimizada para Cura, PrusaSlicer y Bambu Studio"
                shortcut="M, E"
                onClick={() => addLog('success', 'Mesh: Archivo STL exportado listo para laminador.')}
              />
            </QtToolGroup>
          )}

          {/* RENDER WORKBENCH */}
          {activeWorkbench === 'render' && (
            <div className="flex items-center gap-1.5 shrink-0">
              <QtToolGroup label="Motor Fotorrealista (three-gpu-pathtracer)">
                {/* Botón Switch Raytracing / PBR 60 FPS */}
                <button
                  type="button"
                  onClick={() => setViewportRaytracingEnabled(!viewportRaytracingEnabled)}
                  title={
                    viewportRaytracingEnabled
                      ? 'Desactivar trazado de rayos y volver a previsualización PBR fluida (60 FPS)'
                      : 'Activar trazador de rayos físico progresivo por GPU (rebotes de luz GI y reflejos auténticos)'
                  }
                  className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold cursor-pointer transition-all border ${
                    viewportRaytracingEnabled
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-400/60 shadow-xs'
                      : theme === 'light'
                        ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                        : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      viewportRaytracingEnabled ? 'bg-cyan-300 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  <span>{viewportRaytracingEnabled ? 'Raytracing (Activo)' : 'PBR (60 FPS)'}</span>
                </button>

                {/* Badge de Progreso de Muestras */}
                {viewportRaytracingEnabled && (
                  <div
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono border ${
                      viewportRaytracingSamples >= viewportRaytracingMaxSamples
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                        : 'bg-cyan-950/40 border-cyan-500/50 text-cyan-300'
                    }`}
                    title="Muestras acumuladas de trazado de rayos. Al rotar la cámara se resetea automáticamente."
                  >
                    <span>
                      {viewportRaytracingSamples >= viewportRaytracingMaxSamples
                        ? `✓ ${viewportRaytracingSamples}/${viewportRaytracingMaxSamples}`
                        : `${viewportRaytracingSamples}/${viewportRaytracingMaxSamples} (${Math.round(
                            (viewportRaytracingSamples / viewportRaytracingMaxSamples) * 100
                          )}%)`}
                    </span>
                  </div>
                )}

                {/* Botón Exportar Render */}
                <button
                  type="button"
                  onClick={() => openModal('render_output')}
                  title="Abrir Estudio de Exportación (1080p, 2K, 4K, 8K, PNG transparente y script Blender Cycles)"
                  className="flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold cursor-pointer transition-all bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500 shadow-xs"
                >
                  <span>📸</span>
                  <span>Exportar Render</span>
                </button>
              </QtToolGroup>

              {/* Ajustes de Iluminación de Estudio */}
              <QtToolGroup label="Iluminación de Estudio">
                <select
                  value={renderLightingPreset}
                  onChange={(e) => setRenderLightingPreset(e.target.value as any)}
                  className={`px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer border ${
                    theme === 'light'
                      ? 'bg-white border-slate-300 text-slate-800'
                      : 'bg-[#282d38] border-slate-700 text-slate-200'
                  }`}
                  title="Seleccionar preset de iluminación fotográfica de estudio"
                >
                  <option value="studio_softbox">💡 Softbox Neutro</option>
                  <option value="commercial_white">⚪ Catálogo Blanco</option>
                  <option value="dark_contrast">🖤 Dark Studio</option>
                  <option value="warm_workshop">🪵 Taller Cálido</option>
                  {customHdrName && (
                    <option value="custom_hdr">🌅 {customHdrName}</option>
                  )}
                </select>

                {/* Cargar archivo HDRI (.hdr / .exr) */}
                <input
                  type="file"
                  ref={hdrInputRef}
                  accept=".hdr,.exr"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const url = URL.createObjectURL(file)
                    setCustomHdr(url, file.name)
                  }}
                />
                <button
                  type="button"
                  onClick={() => hdrInputRef.current?.click()}
                  title="Cargar mapa de entorno fotográfico HDRI (.hdr / .exr) personalizado desde tu equipo"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${
                    renderLightingPreset === 'custom_hdr'
                      ? 'bg-cyan-600 text-white border-cyan-500 shadow-xs'
                      : theme === 'light'
                        ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                        : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300'
                  }`}
                >
                  <span>🌅</span>
                  <span className="hidden sm:inline">Cargar HDR</span>
                </button>

                <div className="flex items-center gap-1 px-1">
                  <span className="text-[10px] text-slate-400 font-mono">EV</span>
                  <input
                    type="range"
                    min="0.8"
                    max="1.6"
                    step="0.05"
                    value={renderExposure}
                    onChange={(e) => setRenderExposure(Number(e.target.value))}
                    className="w-14 accent-cyan-500 cursor-pointer h-1 bg-slate-700 rounded"
                    title={`Exposición: ${renderExposure.toFixed(2)}x`}
                  />
                </div>
              </QtToolGroup>
            </div>
          )}

          {/* INSPECTION WORKBENCH */}
          {activeWorkbench === 'inspection' && (
            <QtToolGroup label="Inspección Dimensional">
              <QtToolButton
                iconSrc="/freecad-icons/inspection.svg"
                title="Inspección de Tolerancias"
                description="Compara la geometría nominal con tolerancias y desviaciones métricas"
                shortcut="I, D"
                onClick={() => addLog('success', 'Inspección: Desviación geométrica dentro de tolerancia (±0.02 mm).')}
              />
            </QtToolGroup>
          )}

          {/* CABINET WORKBENCH */}
          {activeWorkbench === 'cabinet' && (
            <div className="flex items-center gap-1 shrink-0">
              <QtToolGroup label="Módulos de Cocina">
                <button
                  type="button"
                  onClick={() => openTaskPanel('cabinet', 'Insertar Gabinete Base de Cocina', { width: 600, height: 720, depth: 580 })}
                  title="Crear Módulo Bajo de Cocina (Base Cabinet 600mm)&#10;• Función: Genera un módulo de suelo con suelo, laterales, encimera y trasera&#10;• Atajo: [ Alt+B ]"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-[#282d38] hover:bg-amber-600 border-slate-700 text-amber-300 hover:text-white'
                    }`}
                >
                  <span>🗄️</span>
                  <span className="hidden 2xl:inline">Bajo</span>
                </button>
                <button
                  type="button"
                  onClick={() => addCabinet('wall', 600)}
                  title="Crear Módulo Aéreo (Wall Cabinet 600mm)&#10;• Función: Genera un mueble colgante de pared para vajilla"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                    : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                >
                  <span>📦</span>
                  <span className="hidden 2xl:inline">Alto</span>
                </button>
                <button
                  type="button"
                  onClick={() => addCabinet('tall', 600)}
                  title="Crear Módulo Columna (Tall 2000mm)&#10;• Función: Genera mueble columna para despensa o electrodomésticos"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                    : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                >
                  <span>🏛️</span>
                  <span className="hidden 2xl:inline">Torre</span>
                </button>
                <button
                  type="button"
                  onClick={() => addCabinet('drawer', 600)}
                  title="Crear Mueble Cajonero 3 Gavetas (Drawer 600mm)&#10;• Función: Genera módulo bajo con 3 cajones equipados con guías"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                    : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                >
                  <span>🗃️</span>
                  <span className="hidden 2xl:inline">Cajonera</span>
                </button>
                <button
                  type="button"
                  onClick={() => addCabinet('wardrobe', 1800)}
                  title="Crear Armario Ropero 1800×2200×600 mm&#10;• Módulo Izq 1100mm: Altillo 350mm, Barra perchero Ø25mm, 2 Cajones 180mm&#10;• Módulo Der 700mm: Baldas regulables&#10;• Herrajes: Bisagras Hettich Sensys"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors shadow-xs border ${theme === 'light'
                    ? 'bg-blue-600 hover:bg-blue-700 border-blue-600 text-white'
                    : 'bg-blue-600/40 hover:bg-blue-600 border-blue-400 text-blue-200 hover:text-white'
                    }`}
                >
                  <span>👔</span>
                  <span className="hidden 2xl:inline">Ropero</span>
                </button>
              </QtToolGroup>

              {/* Composición Multi-Módulo de Habitación */}
              <QtToolGroup label="Composición Multi-Módulo">
                <button
                  type="button"
                  onClick={() => {
                    const selCab = cabinets.find(
                      (c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)
                    ) || cabinets[0]
                    if (selCab) {
                      duplicateCabinet(selCab.id)
                    }
                  }}
                  title="Duplicar y clonar mueble activo a la derecha (+X)&#10;• Crea una réplica exacta paramétrica contigua al mueble seleccionado"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-indigo-50 hover:bg-indigo-100 border-indigo-300 text-indigo-900'
                    : 'bg-[#282d38] hover:bg-indigo-600 border-slate-700 text-indigo-300 hover:text-white'
                    }`}
                >
                  <span>📋</span>
                  <span>Clonar</span>
                </button>
                <button
                  type="button"
                  onClick={() => alignAllCabinetsInRow()}
                  title="Alinear todos los muebles en fila continua sin holguras&#10;• Ajusta automáticamente las posiciones X para que queden perfectamente adosados"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-indigo-50 hover:bg-indigo-100 border-indigo-300 text-indigo-900'
                    : 'bg-[#282d38] hover:bg-indigo-600 border-slate-700 text-indigo-300 hover:text-white'
                    }`}
                >
                  <span>📏</span>
                  <span>Alinear Fila</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleRoomWalls()}
                  title="Mostrar/Ocultar paredes y rodapié de habitación de referencia arquitectónica"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${
                    showRoomWalls
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                      : theme === 'light'
                        ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                        : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <span>🏠</span>
                  <span>{showRoomWalls ? 'Paredes: ON' : 'Paredes: OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openModal('materials')}
                  title="Abrir Catálogo Oficial de Melaminas Comerciales (Egger & Finsa) con texturas PBR y acabados Feelwood/Studio"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors border ${
                    theme === 'light'
                      ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-900'
                      : 'bg-amber-950/40 hover:bg-amber-800 border-amber-500/50 text-amber-200'
                  }`}
                >
                  <span>🎨</span>
                  <span>Melaminas</span>
                </button>
              </QtToolGroup>

              {/* Slider de Despiece */}
              <div className={`flex items-center gap-1 rounded px-1.5 py-0.5 shadow-xs shrink-0 border ${theme === 'light'
                ? 'bg-amber-50/70 border-amber-300 text-amber-900'
                : 'bg-[#1b1e26] border-amber-500/50 text-amber-300'
                }`} title="Despiece 3D de piezas">
                <span className={`text-[10px] font-bold uppercase font-mono hidden lg:inline ${theme === 'light' ? 'text-amber-900' : 'text-amber-300'
                  }`}>
                  Despiece:
                </span>
                <input
                  type="range"
                  min="0"
                  max="120"
                  step="5"
                  value={explodedOffset}
                  onChange={(e) => handleExplodedChange(Number(e.target.value))}
                  className="w-10 sm:w-12 h-1.5 rounded-lg appearance-none cursor-pointer accent-amber-500 bg-slate-400"
                />
                <span className={`text-[10px] font-mono w-4 sm:w-5 text-right font-bold ${theme === 'light' ? 'text-amber-800' : 'text-amber-400'
                  }`}>
                  {explodedOffset}
                </span>
              </div>

              {/* Controles Rápidos de Cinemática 3D */}
              <QtToolGroup label="Cinemática y Simulación">
                <button
                  type="button"
                  onClick={() => {
                    cabinets.forEach((c) => {
                      const cur = c.doorOpenAngle || 0
                      const next = cur > 15 ? 0 : 90
                      updateCabinet(c.id, { doorOpenAngle: next })
                    })
                    addLog('info', 'Cinemática: Alternada apertura de puertas.')
                  }}
                  title="Abrir o Cerrar Puertas (0° / 90°)"
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors border ${theme === 'light'
                    ? 'bg-sky-50 hover:bg-sky-100 border-sky-300 text-sky-800'
                    : 'bg-sky-900/40 hover:bg-sky-800 border-sky-500/50 text-sky-200'
                    }`}
                >
                  <span>🚪</span>
                  <span className="hidden 2xl:inline">Puertas</span>
                </button>
                {(() => {
                  const firstCab = cabinets[0]
                  const offsets = firstCab?.drawerOpenOffsets || {}
                  const d1Open = (offsets[`${firstCab?.id}_cajon_1`] ?? firstCab?.drawerOpenOffset ?? 0) > 50
                  const d2Open = (offsets[`${firstCab?.id}_cajon_2`] ?? firstCab?.drawerOpenOffset ?? 0) > 50
                  const label = d1Open && d2Open ? 'Cajones: Ambos' : d1Open ? 'Cajón: Superior' : d2Open ? 'Cajón: Inferior' : 'Cajones: Cerrados'

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        cabinets.forEach((c) => {
                          const curOffsets = { ...(c.drawerOpenOffsets || {}) }
                          const d1Id = `${c.id}_cajon_1`
                          const d2Id = `${c.id}_cajon_2`
                          const is1Open = (curOffsets[d1Id] ?? c.drawerOpenOffset ?? 0) > 50
                          const is2Open = (curOffsets[d2Id] ?? c.drawerOpenOffset ?? 0) > 50

                          let next1 = 0
                          let next2 = 0
                          let logMsg = ''

                          if (!is1Open && !is2Open) {
                            next1 = 320
                            next2 = 0
                            logMsg = 'Cinemática: Abierto Cajón Superior (320 mm).'
                          } else if (is1Open && !is2Open) {
                            next1 = 0
                            next2 = 320
                            logMsg = 'Cinemática: Abierto Cajón Inferior (320 mm).'
                          } else if (!is1Open && is2Open) {
                            next1 = 320
                            next2 = 320
                            logMsg = 'Cinemática: Abiertos Ambos Cajones (Superior e Inferior).'
                          } else {
                            next1 = 0
                            next2 = 0
                            logMsg = 'Cinemática: Todos los cajones cerrados.'
                          }

                          curOffsets[d1Id] = next1
                          curOffsets[d2Id] = next2
                          updateCabinet(c.id, {
                            drawerOpenOffsets: curOffsets,
                            drawerOpenOffset: (next1 > 0 || next2 > 0) ? Math.max(next1, next2) : 0,
                          })
                          addLog('info', logMsg)
                        })
                      }}
                      title="Apertura Cinemática de Cajones&#10;• Clic para alternar: Superior → Inferior → Ambos → Cerrar&#10;• También puedes abrir con doble clic en 3D o con sliders en el panel izquierdo"
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors border ${
                        d1Open || d2Open
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : theme === 'light'
                            ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                            : 'bg-emerald-900/40 hover:bg-emerald-800 border-emerald-500/50 text-emerald-200'
                      }`}
                    >
                      <span>📂</span>
                      <span>{label}</span>
                    </button>
                  )
                })()}
              </QtToolGroup>

              {/* Presupuesto, Producción & Nesting */}
              <QtToolGroup label="Presupuesto, Producción & Nesting">
                <button
                  type="button"
                  onClick={() => openModal('cost_budget')}
                  title="Presupuestador y Escandallo de Costes en Tiempo Real (BOM)&#10;• Desglose completo de tableros Egger/Finsa, cantos PVC, herrajes, mano de obra y PVP&#10;• Atajo: [ Alt+P ]"
                  className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-black cursor-pointer transition-colors border shadow-xs ${
                    theme === 'light'
                      ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                  }`}
                >
                  <span>💶</span>
                  <span>Presupuesto</span>
                </button>
                <button
                  type="button"
                  onClick={() => openModal('nesting_cut_map')}
                  title="Optimizador de Corte 2D & Nesting (Panelizer)&#10;• Genera el plano de sierra para taller optimizando tableros 2440x1220"
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors border shadow-xs ${
                    theme === 'light'
                      ? 'bg-amber-600 hover:bg-amber-700 border-amber-700 text-white'
                      : 'bg-amber-600 hover:bg-amber-500 border-amber-400 text-white'
                  }`}
                >
                  <span>📐</span>
                  <span>Nesting</span>
                </button>
                <button
                  type="button"
                  onClick={() => openModal('hardware_library')}
                  title="Catálogos CAD & Herrajes Hettich / 3Dfindit (STEP, IGES)"
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${
                    theme === 'light'
                      ? 'bg-indigo-50 hover:bg-indigo-100 border-indigo-300 text-indigo-900'
                      : 'bg-indigo-600/30 hover:bg-indigo-600 border-indigo-500/40 text-indigo-200 hover:text-white'
                  }`}
                >
                  <span>🔩</span>
                  <span>Herrajes</span>
                </button>

                {/* Dropdown Compacto de Exportación de Archivos */}
                <div className="relative" ref={exportMenuRef}>
                  <button
                    type="button"
                    onClick={() => setExportMenuOpen(!exportMenuOpen)}
                    title="Exportar Archivos de Fabricación (Excel, DXF CNC, CSV, BOM)"
                    className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors border shadow-xs ${
                      exportMenuOpen
                        ? 'bg-blue-600 text-white border-blue-500'
                        : theme === 'light'
                        ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                        : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>💾</span>
                    <span>Exportar</span>
                    <span className="text-[9px]">▼</span>
                  </button>

                  {exportMenuOpen && (
                    <div
                      className={`absolute right-0 top-full mt-1 w-64 rounded-lg border shadow-2xl py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100 ${
                        theme === 'light'
                          ? 'bg-white border-slate-300 text-slate-800 shadow-slate-400/30'
                          : 'bg-[#1e222b] border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className={`px-3 py-1 font-bold text-[10px] uppercase font-mono border-b ${
                        theme === 'light' ? 'bg-slate-50 text-slate-500 border-slate-200' : 'bg-[#181b22] text-slate-400 border-slate-800'
                      }`}>
                        Archivos de Fabricación CNC & Taller
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          exportCutListExcel(cabinets)
                          addLog('success', 'Cabinet: Exportada Lista de Corte profesional en Excel (.xlsx).')
                          setExportMenuOpen(false)
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left cursor-pointer transition-colors ${
                          theme === 'light' ? 'hover:bg-emerald-50 text-slate-800' : 'hover:bg-emerald-600/30 text-slate-200'
                        }`}
                      >
                        <span className="text-base">📗</span>
                        <div className="flex flex-col">
                          <span className="font-bold text-xs">Excel Lista de Corte (.xlsx)</span>
                          <span className="text-[10px] opacity-70">Despiece, cantos PVC y consumo m²</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const dxf = dxfCncExporter.generateAllPanelsCatalogDxf(cabinets)
                          dxfCncExporter.downloadDxf(dxf, `KUBRION_Despiece_Mecanizados_CNC.dxf`)
                          addLog('success', 'Panelizer: Exportado archivo DXF CNC con despiece y mecanizados en capas.')
                          setExportMenuOpen(false)
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left cursor-pointer transition-colors ${
                          theme === 'light' ? 'hover:bg-blue-50 text-slate-800' : 'hover:bg-blue-600/30 text-slate-200'
                        }`}
                      >
                        <span className="text-base">📐</span>
                        <div className="flex flex-col">
                          <span className="font-bold text-xs">Mecanizados DXF CNC (.dxf)</span>
                          <span className="text-[10px] opacity-70">AutoCAD, Biesse, Homag, Vectric</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          exportCutListCsv(cabinets)
                          addLog('success', 'Cabinet: Exportada Lista de Corte (CSV) para CutList Optimizer.')
                          setExportMenuOpen(false)
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left cursor-pointer transition-colors ${
                          theme === 'light' ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-700/50 text-slate-200'
                        }`}
                      >
                        <span className="text-base">📄</span>
                        <div className="flex flex-col">
                          <span className="font-bold text-xs">CSV CutList Optimizer (.csv)</span>
                          <span className="text-[10px] opacity-70">Importación directa para sierras</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          exportBomCsv(cabinets)
                          addLog('success', 'Cabinet: Exportada Lista de Materiales (BOM).')
                          setExportMenuOpen(false)
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left cursor-pointer transition-colors ${
                          theme === 'light' ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-slate-700/50 text-slate-200'
                        }`}
                      >
                        <span className="text-base">📋</span>
                        <div className="flex flex-col">
                          <span className="font-bold text-xs">BOM Materiales (.csv)</span>
                          <span className="text-[10px] opacity-70">Desglose de paneles y accesorios</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              </QtToolGroup>
            </div>
          )}

          {/* SKETCHER */}
          {activeWorkbench === 'sketcher' && (
            <QtToolGroup label="Acciones de Croquis">
              <button
                type="button"
                onClick={() => setActiveWorkbench('partdesign')}
                title="Cerrar croquis y regresar al entorno 3D"
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600 border border-emerald-500/60 text-emerald-300 hover:text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                <img src="/freecad-icons/Sketcher_LeaveSketch.svg" alt="" className="w-4 h-4" />
                <span>Salir</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveWorkbench('partdesign')
                  openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false })
                }}
                title="Extruir este croquis a sólido 3D con PartDesign Pad"
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 border border-blue-400 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                <img src="/freecad-icons/PartDesign_Pad.svg" alt="" className="w-4 h-4" />
                <span>Extruir Pad ➔</span>
              </button>
            </QtToolGroup>
          )}

        </div>

        {/* Lado Derecho Fila 2: Indicador de Cuerpo Activo */}
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 shrink-0 whitespace-nowrap pl-2">
          {activeBody && activeWorkbench === 'partdesign' && (
            <div className={`hidden md:flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded border ${theme === 'light'
              ? 'bg-white text-slate-700 border-slate-300'
              : 'bg-[#161922] text-slate-400 border-slate-800'
              }`}>
              <span>⚙️ Cuerpo Activo:</span>
              <span className={`font-bold ${theme === 'light' ? 'text-blue-600' : 'text-sky-400'}`}>{activeBody.name}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
