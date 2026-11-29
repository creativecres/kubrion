import { useState, useEffect, useRef } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import { COMMERCIAL_MELAMINE_CATALOG, commercialToPbrConfig } from '../../core/pbrTextures'
import type { CadPrimitive, CadBody, CadCabinet, CabinetPanel } from '../../types/cad'

export function FreeCadComboView() {
  const theme = useDocumentStore((s) => s.theme)
  const comboTab = useDocumentStore((s) => s.comboViewTab)
  const setComboTab = useDocumentStore((s) => s.setComboViewTab)
  const propertyTab = useDocumentStore((s) => s.propertyTab)
  const setPropertyTab = useDocumentStore((s) => s.setPropertyTab)

  const bodies = useDocumentStore((s) => s.bodies)
  const primitives = useDocumentStore((s) => s.primitives)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const sketches = useDocumentStore((s) => s.sketches)
  const datumPlanes = useDocumentStore((s) => s.datumPlanes)
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)

  const updatePrimitive = useDocumentStore((s) => s.updatePrimitive)
  const updateBody = useDocumentStore((s) => s.updateBody)
  const updateFeature = useDocumentStore((s) => s.updateFeature)
  const updateCabinet = useDocumentStore((s) => s.updateCabinet)
  const duplicateCabinet = useDocumentStore((s) => s.duplicateCabinet)
  const snapCabinetTo = useDocumentStore((s) => s.snapCabinetTo)
  const alignAllCabinetsInRow = useDocumentStore((s) => s.alignAllCabinetsInRow)
  const updateCabinetPanel = useDocumentStore((s) => s.updateCabinetPanel)
  const removePrimitive = useDocumentStore((s) => s.removePrimitive)
  const removeCabinet = useDocumentStore((s) => s.removeCabinet)
  const removeBody = useDocumentStore((s) => s.removeBody)
  const removeSketch = useDocumentStore((s) => s.removeSketch)
  const removeDatumPlane = useDocumentStore((s) => s.removeDatumPlane)
  const updateDatumPlane = useDocumentStore((s) => s.updateDatumPlane)
  const toggleVisibility = useDocumentStore((s) => s.toggleVisibility)
  const renameObject = useDocumentStore((s) => s.renameObject)
  const openModal = useDocumentStore((s) => s.openModal)
  const applyMaterialToObject = useDocumentStore((s) => s.applyMaterialToObject)
  const setActiveSketchId = useDocumentStore((s) => s.setActiveSketchId)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const openTaskPanel = useDocumentStore((s) => s.openTaskPanel)
  const setTaskParam = useDocumentStore((s) => s.setTaskParam)

  const currentTask = useDocumentStore((s) => s.currentTask)
  const closeTaskPanel = useDocumentStore((s) => s.closeTaskPanel)
  const applyTaskPanel = useDocumentStore((s) => s.applyTaskPanel)

  const comboViewLayout = useDocumentStore((s) => s.comboViewLayout)
  const setComboViewLayout = useDocumentStore((s) => s.setComboViewLayout)
  const propertyEditorHeight = useDocumentStore((s) => s.propertyEditorHeight)
  const setPropertyEditorHeight = useDocumentStore((s) => s.setPropertyEditorHeight)

  const [isDraggingV, setIsDraggingV] = useState(false)
  const splitContainerRef = useRef<HTMLDivElement>(null)

  const handlePointerDownV = (e: React.PointerEvent) => {
    e.preventDefault()
    setIsDraggingV(true)
  }

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (isDraggingV && splitContainerRef.current) {
        const rect = splitContainerRef.current.getBoundingClientRect()
        const newH = rect.bottom - e.clientY
        const maxH = Math.max(120, rect.height - 80)
        setPropertyEditorHeight(Math.max(80, Math.min(maxH, newH)))
      }
    }
    const handlePointerUp = () => {
      setIsDraggingV(false)
    }

    if (isDraggingV) {
      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerup', handlePointerUp)
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [isDraggingV, setPropertyEditorHeight])

  const [bodiesOpen, setBodiesOpen] = useState(true)
  const [primsOpen, setPrimsOpen] = useState(true)
  const [cabinetsOpen, setCabinetsOpen] = useState(true)
  const [sketchesOpen, setSketchesOpen] = useState(true)
  const [datumPlanesOpen, setDatumPlanesOpen] = useState(true)
  const [cabinetPanelsOpen, setCabinetPanelsOpen] = useState<Record<string, boolean>>({ cab_01: false })

  // Menú Contextual (Clic Derecho en el Árbol)
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean
    x: number
    y: number
    targetId: string
    targetType: 'body' | 'primitive' | 'cabinet' | 'sketch' | 'datum_plane'
    targetName: string
  } | null>(null)

  const contextMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }
    if (contextMenu?.visible) {
      window.addEventListener('mousedown', handleClickOutside)
    }
    return () => window.removeEventListener('mousedown', handleClickOutside)
  }, [contextMenu])

  const handleItemContextMenu = (
    e: React.MouseEvent,
    id: string,
    type: 'body' | 'primitive' | 'cabinet' | 'sketch',
    name: string
  ) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedObjectId(id)
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      targetId: id,
      targetType: type,
      targetName: name,
    })
  }

  const handleRenamePrompt = (id: string, currentName: string) => {
    const newName = window.prompt(`Renombrar objeto (F2):`, currentName)
    if (newName && newName.trim()) {
      renameObject(id, newName.trim())
    }
    setContextMenu(null)
  }

  // Encontrar el objeto seleccionado (puede ser una primitiva, cuerpo, gabinete o panel)
  const selectedPrim = primitives.find((p) => p.id === selectedObjectId)
  const selectedBody = bodies.find((b) => b.id === selectedObjectId)
  const selectedCab = cabinets.find((c) => c.id === selectedObjectId)
  const selectedSketch = sketches.find((s) => s.id === selectedObjectId)

  // O una operación (feature: pad, pocket, hole, fillet, etc.) dentro de un cuerpo
  let selectedFeature: { feature: CadBody['features'][0]; body: CadBody } | null = null
  for (const b of bodies) {
    const f = b.features.find((feat) => feat.id === selectedObjectId)
    if (f) {
      selectedFeature = { feature: f, body: b }
      break
    }
  }

  // O un panel dentro de un gabinete
  let selectedPanel: { panel: CabinetPanel; cab: CadCabinet } | null = null
  for (const c of cabinets) {
    const p = c.panels.find((pan) => pan.id === selectedObjectId)
    if (p) {
      selectedPanel = { panel: p, cab: c }
      break
    }
  }

  return (
    <aside className={`w-full h-full flex flex-col border-r text-xs select-none shrink-0 z-30 transition-colors ${theme === 'light'
        ? 'bg-white border-slate-300 text-slate-800'
        : 'bg-[#1e222b] border-slate-800 text-slate-200'
      }`}>
      {/* ── PESTAÑAS SUPERIORES DE VISTA COMBINADA (MANUAL CAP. 1.2.3.2) ── */}
      <div className={`flex items-center border-b shrink-0 ${theme === 'light' ? 'bg-slate-50 border-slate-300' : 'bg-[#181b22] border-slate-700/80'
        }`}>
        <button
          type="button"
          onClick={() => setComboTab('model')}
          className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider text-center cursor-pointer border-b-2 transition-colors ${comboTab === 'model'
              ? theme === 'light'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-blue-500 text-blue-400 bg-[#232731]'
              : theme === 'light'
                ? 'border-transparent text-slate-500 hover:text-slate-900'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
        >
          <span className="truncate">Árbol<span className="hidden sm:inline"> de Modelo</span></span>
        </button>
        <button
          type="button"
          onClick={() => setComboTab('tasks')}
          className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider text-center cursor-pointer border-b-2 transition-colors flex items-center justify-center gap-1.5 ${comboTab === 'tasks'
              ? theme === 'light'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-blue-500 text-blue-400 bg-[#232731]'
              : theme === 'light'
                ? 'border-transparent text-slate-500 hover:text-slate-900'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
        >
          <span>Tareas</span>
          {currentTask.activeTask && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          )}
        </button>

        {/* Botones Rápidos de Organización de Paneles en ComboView */}
        {comboTab === 'model' && (
          <div className="flex items-center gap-0.5 px-1 py-1 border-l border-slate-700/60 shrink-0">
            <button
              type="button"
              onClick={() => setComboViewLayout('tree_only')}
              title="Solo Árbol (Ocultar Propiedades)"
              className={`p-1 rounded text-xs transition-colors cursor-pointer ${comboViewLayout === 'tree_only'
                  ? 'bg-blue-600 text-white font-bold'
                  : theme === 'light'
                    ? 'text-slate-500 hover:bg-slate-200'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              🌳
            </button>
            <button
              type="button"
              onClick={() => setComboViewLayout('split')}
              title="Vista Dividida (Árbol + Propiedades)"
              className={`p-1 rounded text-xs transition-colors cursor-pointer ${comboViewLayout === 'split'
                  ? 'bg-blue-600 text-white font-bold'
                  : theme === 'light'
                    ? 'text-slate-500 hover:bg-slate-200'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              ◫
            </button>
            <button
              type="button"
              onClick={() => setComboViewLayout('properties_only')}
              title="Solo Propiedades (Ocultar Árbol)"
              className={`p-1 rounded text-xs transition-colors cursor-pointer ${comboViewLayout === 'properties_only'
                  ? 'bg-blue-600 text-white font-bold'
                  : theme === 'light'
                    ? 'text-slate-500 hover:bg-slate-200'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              ⚙️
            </button>
          </div>
        )}
      </div>

      {/* ── CONTENIDO PRINCIPAL: ÁRBOL O PANEL DE TAREAS ── */}
      {comboTab === 'model' ? (
        <div ref={splitContainerRef} className="flex flex-1 flex-col overflow-hidden min-h-0 relative">
          {/* Cabecera Colapsada: Árbol de Modelo Oculto */}
          {comboViewLayout === 'properties_only' ? (
            <div
              onClick={() => setComboViewLayout('split')}
              className={`h-8 min-h-[32px] max-h-[32px] flex items-center justify-between px-2.5 border-b cursor-pointer transition-colors text-[11px] font-bold shrink-0 select-none overflow-hidden ${theme === 'light'
                  ? 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-300'
                  : 'bg-[#181b22] hover:bg-blue-950/40 text-slate-300 hover:text-blue-300 border-slate-800'
                }`}
              title="Hacer clic para mostrar el Árbol de Modelo"
            >
              <div className="flex items-center gap-1.5 truncate min-w-0">
                <span className="shrink-0">🌳</span>
                <span className="truncate">Árbol de Modelo</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600/20 text-blue-400 border border-blue-500/30 whitespace-nowrap shrink-0 flex items-center gap-1">
                <span>▼</span>
                <span>Mostrar</span>
              </span>
            </div>
          ) : (
            /* Árbol Jerárquico de Documento FreeCAD */
            <div className="flex-1 overflow-y-auto p-2 font-mono text-xs min-h-[60px]">
              <div className="flex items-center gap-1.5 text-slate-100 font-bold mb-1">
                <span>📁</span>
                <span>Application</span>
              </div>

              <div className="ml-3 pl-2 border-l border-slate-700/60 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-slate-200 font-semibold py-0.5">
                  <span>📄</span>
                  <span>Document [KUBRION_CAD]</span>
                </div>

                {/* 1. SECCIÓN: CUERPOS DE PARTDESIGN */}
                {bodies.length > 0 && (
                  <div className="ml-3 pl-2 border-l border-slate-700/60">
                    <div
                      className="flex items-center gap-1 text-[11px] font-bold text-sky-400 cursor-pointer py-0.5 hover:text-sky-300"
                      onClick={() => setBodiesOpen((o) => !o)}
                    >
                      <span>{bodiesOpen ? '▼' : '▶'}</span>
                      <span>⚙️ PartDesign Bodies ({bodies.length})</span>
                    </div>

                    {bodiesOpen &&
                      bodies.map((body) => (
                        <div key={body.id} className="flex flex-col gap-0.5 ml-2 my-1">
                          <div
                            className={`flex items-center justify-between gap-1.5 py-1 px-1.5 rounded cursor-pointer font-bold text-xs border shadow-xs transition-colors ${selectedObjectId === body.id
                                ? theme === 'light'
                                  ? 'bg-blue-100/80 border-blue-500 text-blue-900 shadow-sm'
                                  : 'bg-blue-600/30 border-blue-500 text-white'
                                : theme === 'light'
                                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                  : 'bg-slate-800/80 hover:bg-slate-700/80 text-blue-300 border-slate-700/60'
                              }`}
                            onClick={() => setSelectedObjectId(body.id)}
                            onContextMenu={(e) => handleItemContextMenu(e, body.id, 'body', body.name)}
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <img
                                src="/freecad-icons/PartDesign_Body.svg"
                                alt="Body"
                                className="w-3.5 h-3.5 shrink-0"
                                onError={(e) => { e.currentTarget.style.display = 'none' }}
                              />
                              <span className={`truncate ${!body.visible ? 'line-through opacity-50' : ''}`}>
                                {body.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {body.active && (
                                <span className="text-[9px] bg-blue-500 text-white px-1 rounded font-mono">
                                  ACTIVO
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleVisibility(body.id)
                                }}
                                title="Mostrar / Ocultar (Espacio)"
                                className={`p-0.5 rounded text-[11px] ${body.visible ? 'text-slate-400 hover:text-white' : 'text-slate-600'}`}
                              >
                                {body.visible ? '👁️' : '🙈'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removeBody(body.id)
                                }}
                                title="Eliminar cuerpo (Supr)"
                                className="text-slate-500 hover:text-rose-400 px-1 font-bold text-sm"
                              >
                                ×
                              </button>
                            </div>
                          </div>

                          {/* Origen de Coordenadas */}
                          <div className="ml-3 pl-2 border-l border-slate-700/70 flex flex-col text-[11px] font-mono text-slate-400 py-0.5">
                            <span className="text-slate-400 font-bold mb-0.5">📐 Origen</span>
                            <div className="ml-2 flex flex-col gap-0.5">
                              <span className="text-red-400">🔴 Eje_X</span>
                              <span className="text-emerald-400">🟢 Eje_Y</span>
                              <span className="text-blue-400">🔵 Eje_Z</span>
                              <span className="text-amber-300/80">🔲 Plano_XY</span>
                              <span className="text-amber-300/80">🔲 Plano_XZ</span>
                            </div>
                          </div>

                          {/* Operaciones del Cuerpo (Features: Pad, Pocket, Hole, Fillet, Chamfer, Revolve) */}
                          {body.features.length > 0 && (
                            <div className="ml-3 pl-2 border-l border-blue-500/50 flex flex-col gap-1 mt-1">
                              {body.features.map((feat) => {
                                const isFeatSelected = selectedObjectId === feat.id
                                let iconName = 'PartDesign_Pad'
                                if (feat.type === 'pocket') iconName = 'PartDesign_Pocket'
                                else if (feat.type === 'hole') iconName = 'PartDesign_Hole'
                                else if (feat.type === 'fillet') iconName = 'PartDesign_Fillet'
                                else if (feat.type === 'chamfer') iconName = 'PartDesign_Chamfer'
                                else if (feat.type === 'revolve') iconName = 'PartDesign_Revolution'
                                else if (feat.type === 'pipe') iconName = 'PartDesign_AdditivePipe'
                                else if (feat.type === 'mirror') iconName = 'PartDesign_Mirrored'
                                else if (feat.type === 'linear_pattern') iconName = 'PartDesign_LinearPattern'
                                else if (feat.type === 'polar_pattern') iconName = 'PartDesign_PolarPattern'

                                return (
                                  <div
                                    key={feat.id}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSelectedObjectId(feat.id)
                                    }}
                                    className={`flex items-center gap-1.5 py-0.5 px-1.5 rounded cursor-pointer transition-colors text-xs font-semibold ${isFeatSelected
                                        ? 'bg-blue-600/40 text-white border border-blue-400/60 shadow-xs'
                                        : 'hover:bg-slate-700/60 text-slate-300'
                                      }`}
                                  >
                                    <img
                                      src={`/freecad-icons/${iconName}.svg`}
                                      alt={feat.type}
                                      className="w-3.5 h-3.5 shrink-0"
                                      onError={(e) => { e.currentTarget.style.display = 'none' }}
                                    />
                                    <span className="truncate">{feat.name}</span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                {/* 2. SECCIÓN: CROQUIS 2D (SKETCHER WORKBENCH) */}
                {sketches.length > 0 && (
                  <div className="ml-3 pl-2 border-l border-slate-700/60 mt-1">
                    <div
                      className="flex items-center gap-1 text-[11px] font-bold text-cyan-400 cursor-pointer py-0.5 hover:text-cyan-300"
                      onClick={() => setSketchesOpen((o) => !o)}
                    >
                      <span>{sketchesOpen ? '▼' : '▶'}</span>
                      <span>📐 Croquis 2D / Sketcher ({sketches.length})</span>
                    </div>

                    {sketchesOpen &&
                      sketches.map((sk) => (
                        <div
                          key={sk.id}
                          onClick={() => {
                            setSelectedObjectId(sk.id)
                            setActiveSketchId(sk.id)
                          }}
                          onDoubleClick={() => {
                            setActiveSketchId(sk.id)
                            setActiveWorkbench('sketcher')
                          }}
                          onContextMenu={(e) => handleItemContextMenu(e, sk.id, 'sketch', sk.name)}
                          className={`flex items-center justify-between py-1 px-1.5 rounded cursor-pointer ml-2 my-0.5 border text-xs font-semibold transition-colors ${selectedObjectId === sk.id
                            ? 'bg-cyan-600/30 border-cyan-500 text-white'
                            : 'bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 border-slate-700/40'
                            }`}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="text-xs">📐</span>
                            <span className="truncate">{sk.name}</span>
                            <span className="text-[10px] text-cyan-400 font-mono">[{sk.plane.toUpperCase()}]</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setActiveSketchId(sk.id)
                                setActiveWorkbench('sketcher')
                              }}
                              title="Abrir y editar en Sketcher"
                              className="text-[10px] bg-cyan-700/40 hover:bg-cyan-600 px-1 py-0.5 rounded text-cyan-200"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                removeSketch(sk.id)
                              }}
                              title="Eliminar croquis"
                              className="text-slate-500 hover:text-rose-400 px-1 font-bold text-sm"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* 2.5 SECCIÓN: PLANOS DE REFERENCIA DATUM (INGENIERÍA MECÁNICA) */}
                {datumPlanes.length > 0 && (
                  <div className="ml-3 pl-2 border-l border-slate-700/60 mt-1">
                    <div
                      className="flex items-center gap-1 text-[11px] font-bold text-amber-400 cursor-pointer py-0.5 hover:text-amber-300"
                      onClick={() => setDatumPlanesOpen((o) => !o)}
                    >
                      <span>{datumPlanesOpen ? '▼' : '▶'}</span>
                      <span>📄 Planos Datum ({datumPlanes.length})</span>
                    </div>

                    {datumPlanesOpen &&
                      datumPlanes.map((dp) => (
                        <div
                          key={dp.id}
                          onClick={() => setSelectedObjectId(dp.id)}
                          className={`flex items-center justify-between py-1 px-1.5 rounded cursor-pointer ml-2 my-0.5 border text-xs font-semibold transition-colors ${selectedObjectId === dp.id
                              ? 'bg-amber-600/30 border-amber-500 text-white'
                              : 'bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 border-slate-700/40'
                            }`}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <img
                              src="/freecad-icons/PartDesign_Plane.svg"
                              alt=""
                              className="w-3.5 h-3.5 shrink-0"
                              onError={(e) => { e.currentTarget.style.display = 'none' }}
                            />
                            <span className="truncate">{dp.name}</span>
                            <span className="text-[10px] text-amber-400 font-mono">
                              [{dp.basePlane.toUpperCase()} {dp.angleY ? `${dp.angleY}°` : ''}]
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleVisibility(dp.id)
                              }}
                              title="Alternar visibilidad"
                              className="text-xs px-1 text-slate-400 hover:text-white"
                            >
                              {dp.visible ? '👁️' : '🕶️'}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                removeDatumPlane(dp.id)
                              }}
                              title="Eliminar plano datum"
                              className="text-slate-500 hover:text-rose-400 px-1 font-bold text-sm"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* 3. SECCIÓN: PRIMITIVAS SÓLIDAS CSG (PART WORKBENCH) */}
                {primitives.length > 0 && (
                  <div className="ml-3 pl-2 border-l border-slate-700/60 mt-1">
                    <div
                      className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 cursor-pointer py-0.5 hover:text-emerald-300"
                      onClick={() => setPrimsOpen((o) => !o)}
                    >
                      <span>{primsOpen ? '▼' : '▶'}</span>
                      <span>🧱 Sólidos CSG / Part ({primitives.length})</span>
                    </div>

                    {primsOpen &&
                      primitives.map((prim) => (
                        <div
                          key={prim.id}
                          onClick={() => setSelectedObjectId(prim.id)}
                          onContextMenu={(e) => handleItemContextMenu(e, prim.id, 'primitive', prim.name)}
                          className={`flex items-center justify-between py-1 px-1.5 rounded cursor-pointer ml-2 my-0.5 border text-xs font-semibold transition-colors ${selectedObjectId === prim.id
                              ? theme === 'light'
                                ? 'bg-blue-100/80 border-blue-500 text-blue-900 shadow-sm'
                                : 'bg-blue-600/30 border-blue-500 text-white'
                              : theme === 'light'
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                : 'bg-slate-800/60 hover:bg-slate-700/80 text-slate-300 border-slate-700/40'
                            }`}
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="text-xs">
                              {prim.type === 'box' ? '📦' : prim.type === 'cylinder' ? '🛢️' : '⚪'}
                            </span>
                            <span className={`truncate ${!prim.visible ? 'line-through opacity-50' : ''}`}>
                              {prim.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleVisibility(prim.id)
                              }}
                              title="Mostrar / Ocultar (Espacio)"
                              className={`p-0.5 rounded text-[11px] ${prim.visible ? 'text-slate-400 hover:text-white' : 'text-slate-600'}`}
                            >
                              {prim.visible ? '👁️' : '🙈'}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                removePrimitive(prim.id)
                              }}
                              title="Eliminar objeto (Supr)"
                              className="text-slate-500 hover:text-rose-400 px-1 font-bold text-sm"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* 4. SECCIÓN: GABINETES Y MUEBLES (CABINET WORKBENCH - VIDEO TUTORIAL) */}
                {cabinets.length > 0 && (
                  <div className="ml-3 pl-2 border-l border-slate-700/60 mt-1">
                    <div
                      className="flex items-center gap-1 text-[11px] font-bold text-amber-400 cursor-pointer py-0.5 hover:text-amber-300"
                      onClick={() => setCabinetsOpen((o) => !o)}
                    >
                      <span>{cabinetsOpen ? '▼' : '▶'}</span>
                      <span>🗄️ Gabinetes & Módulos ({cabinets.length})</span>
                    </div>

                    {cabinetsOpen &&
                      cabinets.map((cab) => (
                        <div key={cab.id} className="flex flex-col gap-0.5 ml-2 my-1">
                          <div
                            className={`flex items-center justify-between gap-1.5 py-1 px-1.5 rounded cursor-pointer font-bold text-xs border shadow-xs transition-colors ${selectedObjectId === cab.id
                                ? theme === 'light'
                                  ? 'bg-amber-100 border-amber-500 text-amber-950 shadow-sm'
                                  : 'bg-amber-600/30 border-amber-500 text-white'
                                : theme === 'light'
                                  ? 'bg-amber-50/80 hover:bg-amber-100 text-amber-900 border-amber-200'
                                  : 'bg-slate-800/80 hover:bg-slate-700/80 text-amber-300 border-slate-700/60'
                              }`}
                            onClick={() => setSelectedObjectId(cab.id)}
                            onContextMenu={(e) => handleItemContextMenu(e, cab.id, 'cabinet', cab.name)}
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <span
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setCabinetPanelsOpen((prev) => ({ ...prev, [cab.id]: !prev[cab.id] }))
                                }}
                                className="cursor-pointer text-slate-400 text-[10px]"
                              >
                                {cabinetPanelsOpen[cab.id] ? '▼' : '▶'}
                              </span>
                              <span className={`truncate ${!cab.visible ? 'line-through opacity-50' : ''}`}>
                                {cab.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleVisibility(cab.id)
                                }}
                                title="Mostrar / Ocultar (Espacio)"
                                className={`p-0.5 rounded text-[11px] ${cab.visible ? 'text-slate-400 hover:text-white' : 'text-slate-600'}`}
                              >
                                {cab.visible ? '👁️' : '🙈'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removeCabinet(cab.id)
                                }}
                                title="Eliminar gabinete (Supr)"
                                className="text-slate-500 hover:text-rose-400 px-1 font-bold text-sm"
                              >
                                ×
                              </button>
                            </div>
                          </div>

                          {/* Despiece de Paneles del Gabinete */}
                          {cabinetPanelsOpen[cab.id] && (
                            <div className="ml-4 pl-2 border-l border-slate-700/60 flex flex-col gap-0.5 text-[11px] font-mono py-0.5">
                              {cab.panels.map((pan) => (
                                <div
                                  key={pan.id}
                                  onClick={() => setSelectedObjectId(pan.id)}
                                  className={`flex items-center justify-between px-1 py-0.5 rounded cursor-pointer ${selectedObjectId === pan.id ? 'bg-blue-600/40 text-white' : 'hover:bg-slate-800 text-slate-300'
                                    }`}
                                >
                                  <span className="truncate">🪵 {pan.name}</span>
                                  <span className="text-[10px] text-slate-400">
                                    {pan.length}×{pan.width} mm
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                {/* Si el documento está vacío */}
                {bodies.length === 0 && sketches.length === 0 && primitives.length === 0 && cabinets.length === 0 && (
                  <div className="ml-3 mt-2 text-[11px] text-slate-500 italic py-2">
                    (Documento vacío. Usa "+ Crear" para comenzar un modelo)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── DIVISOR VERTICAL REDIMENSIONABLE (QT-STYLE SPLITTER) ── */}
          {comboViewLayout === 'split' && (
            <div
              onPointerDown={handlePointerDownV}
              className={`h-2 w-full cursor-row-resize flex items-center justify-center transition-colors shrink-0 select-none group border-y ${isDraggingV
                  ? 'bg-blue-600 border-blue-500'
                  : theme === 'light'
                    ? 'bg-slate-200 hover:bg-blue-500/80 border-slate-300 text-slate-500 hover:text-white'
                    : 'bg-[#15181f] hover:bg-blue-600 border-slate-800 text-slate-500 hover:text-white'
                }`}
              title="Arrastrar arriba/abajo para cambiar el tamaño del Editor de Propiedades"
            >
              <div className="w-8 h-1 bg-slate-400 group-hover:bg-white rounded-full transition-colors" />
            </div>
          )}

          {/* ── EDITOR DE PROPIEDADES INFERIOR (DATA / VIEW) ── */}
          {comboViewLayout === 'tree_only' ? (
            /* Cabecera Colapsada: Editor de Propiedades Oculto */
            <div
              onClick={() => setComboViewLayout('split')}
              className={`h-8 min-h-[32px] max-h-[32px] flex items-center justify-between px-2.5 border-t cursor-pointer transition-colors text-[11px] font-bold shrink-0 select-none overflow-hidden ${theme === 'light'
                  ? 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-300'
                  : 'bg-[#181b22] hover:bg-blue-950/40 text-slate-300 hover:text-blue-300 border-slate-800'
                }`}
              title="Hacer clic para mostrar el Editor de Propiedades"
            >
              <div className="flex items-center gap-1.5 truncate min-w-0">
                <span className="shrink-0">⚙️</span>
                <span className="truncate">Propiedades</span>
                {selectedObjectId && (
                  <span className="text-[10px] text-amber-400 font-mono font-normal truncate max-w-[90px] shrink-0">
                    [{selectedObjectId}]
                  </span>
                )}
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600/20 text-blue-400 border border-blue-500/30 whitespace-nowrap shrink-0 flex items-center gap-1">
                <span>▲</span>
                <span>Mostrar</span>
              </span>
            </div>
          ) : (
            <div
              style={comboViewLayout === 'split' ? { height: `${propertyEditorHeight}px` } : undefined}
              className={`flex flex-col border-t transition-colors overflow-hidden ${comboViewLayout === 'properties_only' ? 'flex-1 min-h-0' : 'shrink-0'
                } ${theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#1a1d24] border-slate-700/80'}`}
            >
              {/* Header del Property Editor */}
              <div className={`flex items-center justify-between px-2 py-1 border-b text-[11px] shrink-0 ${theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-[#15181f] border-slate-800'
                }`}>
                <div className="flex items-center gap-1.5 truncate">
                  <span className={`font-bold font-mono tracking-wider ${theme === 'light' ? 'text-slate-700' : 'text-slate-300'}`}>
                    PROPIEDADES
                  </span>
                  {selectedPanel && (
                    <span className="text-[10px] text-cyan-400 bg-cyan-950/50 px-1 rounded truncate border border-cyan-800/40">
                      {selectedPanel.panel.partType}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {/* Pestañas Datos / Vista */}
                  <div className="flex items-center rounded overflow-hidden border border-slate-700/60">
                    <button
                      type="button"
                      onClick={() => setPropertyTab('data')}
                      className={`px-1.5 py-0.5 font-bold cursor-pointer transition-colors ${propertyTab === 'data'
                          ? 'bg-blue-600 text-white'
                          : theme === 'light'
                            ? 'text-slate-600 hover:text-slate-900 bg-slate-100'
                            : 'text-slate-400 hover:text-white bg-[#1a1d24]'
                        }`}
                    >
                      Datos
                    </button>
                    <button
                      type="button"
                      onClick={() => setPropertyTab('view')}
                      className={`px-1.5 py-0.5 font-bold cursor-pointer transition-colors ${propertyTab === 'view'
                          ? 'bg-blue-600 text-white'
                          : theme === 'light'
                            ? 'text-slate-600 hover:text-slate-900 bg-slate-100'
                            : 'text-slate-400 hover:text-white bg-[#1a1d24]'
                        }`}
                    >
                      Vista
                    </button>
                  </div>

                  {/* Controles de Disposición: Maximizar / Restaurar / Ocultar */}
                  <div className="flex items-center gap-0.5 pl-1 border-l border-slate-700/60">
                    {comboViewLayout !== 'properties_only' ? (
                      <button
                        type="button"
                        onClick={() => setComboViewLayout('properties_only')}
                        title="Maximizar Propiedades (Ocultar Árbol)"
                        className="p-1 rounded text-[11px] text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors"
                      >
                        ⤢
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setComboViewLayout('split')}
                        title="Restaurar Vista Dividida (◫)"
                        className="p-1 rounded text-[11px] text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors"
                      >
                        ◫
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setComboViewLayout('tree_only')}
                      title="Minimizar / Ocultar Propiedades"
                      className="p-1 rounded text-[11px] text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 transition-colors font-bold"
                    >
                      ⎯
                    </button>
                  </div>
                </div>
              </div>

              {/* Contenido de Propiedades */}
              <div className="flex-1 overflow-y-auto p-2 pb-8 font-mono text-xs">
                {/* CASO 0: OPERACIÓN (FEATURE) SELECCIONADA DIRECTAMENTE */}
                {selectedFeature && propertyTab === 'data' && (
                  <div className="flex flex-col gap-2">
                    <div className={`text-[10px] uppercase font-bold border-b pb-0.5 ${theme === 'light' ? 'text-blue-700 border-slate-200' : 'text-sky-400 border-slate-700/80'
                      }`}>
                      ⚙️ Operación: {selectedFeature.feature.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-400'}>Nombre:</span>
                      <input
                        type="text"
                        value={selectedFeature.feature.name}
                        onChange={(e) => updateFeature(selectedFeature.body.id, selectedFeature.feature.id, { name: e.target.value })}
                        className={`w-32 px-1.5 py-0.5 rounded border text-right font-medium ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                          }`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-400'}>Tipo de Operación:</span>
                      <span className="font-bold text-amber-400 uppercase">{selectedFeature.feature.type}</span>
                    </div>

                    {selectedFeature.feature.type === 'pad' && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Longitud (Pad):</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedFeature.feature.parameters.length || 50}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 10
                              updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                parameters: { ...selectedFeature.feature.parameters, length: val },
                              })
                            }}
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">mm</span>
                        </div>
                      </div>
                    )}

                    {selectedFeature.feature.type === 'pocket' && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Profundidad:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedFeature.feature.parameters.depth || 15}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 5
                              updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                parameters: { ...selectedFeature.feature.parameters, depth: val },
                              })
                            }}
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">mm</span>
                        </div>
                      </div>
                    )}

                    {selectedFeature.feature.type === 'hole' && (
                      <>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Diámetro:</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={selectedFeature.feature.parameters.diameter || 10}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 5
                                updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                  parameters: { ...selectedFeature.feature.parameters, diameter: val },
                                })
                              }}
                              className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                                }`}
                            />
                            <span className="text-[10px] text-slate-400">mm</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Profundidad:</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={selectedFeature.feature.parameters.depth || 30}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 10
                                updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                  parameters: { ...selectedFeature.feature.parameters, depth: val },
                                })
                              }}
                              className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                                }`}
                            />
                            <span className="text-[10px] text-slate-400">mm</span>
                          </div>
                        </div>
                      </>
                    )}

                    {selectedFeature.feature.type === 'fillet' && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Radio de Redondeo:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedFeature.feature.parameters.radius || 5}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 1
                              updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                parameters: { ...selectedFeature.feature.parameters, radius: val },
                              })
                            }}
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">mm</span>
                        </div>
                      </div>
                    )}

                    {selectedFeature.feature.type === 'chamfer' && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Tamaño Chaflán:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedFeature.feature.parameters.size || 2}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 1
                              updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                parameters: { ...selectedFeature.feature.parameters, size: val },
                              })
                            }}
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">mm</span>
                        </div>
                      </div>
                    )}

                    {selectedFeature.feature.type === 'revolve' && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Ángulo de Giro:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedFeature.feature.parameters.angle || 360}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 90
                              updateFeature(selectedFeature.body.id, selectedFeature.feature.id, {
                                parameters: { ...selectedFeature.feature.parameters, angle: val },
                              })
                            }}
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">°</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* CASO 1: CUERPO PARAMÉTRICO (PartDesign Body - Video Frame 11) */}
                {selectedBody && !selectedFeature && propertyTab === 'data' && (
                  <div className="flex flex-col gap-2">
                    <div className={`text-[10px] uppercase font-bold border-b pb-0.5 ${theme === 'light' ? 'text-blue-700 border-slate-200' : 'text-sky-400 border-slate-700/80'
                      }`}>
                      ⚙️ Base (PartDesign Body)
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-400'}>Label (Nombre):</span>
                      <input
                        type="text"
                        value={selectedBody.name}
                        onChange={(e) => updateBody(selectedBody.id, { name: e.target.value })}
                        className={`w-32 px-1.5 py-0.5 rounded border text-right font-medium ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                          }`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-400'}>Cuerpo Activo:</span>
                      <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${selectedBody.active
                          ? theme === 'light'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-emerald-950 text-emerald-400 border border-emerald-600'
                          : theme === 'light'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}>
                        {selectedBody.active ? 'Verdadero' : 'Falso'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Allow Compound:</span>
                      <span className="text-slate-300">Sí</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Tip (Última Operación):</span>
                      <span className="text-amber-400 font-bold">{selectedBody.features[0]?.name || 'Pad'}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Placement:</span>
                      <span className="text-[10px] text-slate-300 truncate max-w-[140px]">[(0,0,1); 0°; (0,0,0)]</span>
                    </div>

                    {/* Operación Pad / Extrusión vinculada */}
                    {selectedBody.features[0] && (
                      <div className="mt-2 pt-2 border-t border-slate-700/60 flex flex-col gap-1.5">
                        <div className="text-[10px] uppercase font-bold text-amber-400">
                          📦 Parámetros {selectedBody.features[0].type.toUpperCase()}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">Longitud:</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={selectedBody.features[0].parameters.length || 50}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 10
                                updateFeature(selectedBody.id, selectedBody.features[0].id, {
                                  parameters: { ...selectedBody.features[0].parameters, length: val }
                                })
                              }}
                              className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light'
                                  ? 'bg-white text-slate-900 border-slate-300'
                                  : 'bg-[#252a36] text-white border-slate-700'
                                }`}
                            />
                            <span className="text-[10px] text-slate-400">mm</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* CASO 2: CROQUIS 2D (Sketcher - Manual Cap. 1.3) */}
                {selectedSketch && propertyTab === 'data' && (
                  <div className="flex flex-col gap-2">
                    <div className="text-[10px] uppercase font-bold text-cyan-400 border-b border-slate-700/80 pb-0.5">
                      📐 Datos del Croquis (Sketcher)
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Nombre:</span>
                      <span className="text-white font-bold">{selectedSketch.name}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Plano Base:</span>
                      <span className="text-cyan-400 font-bold font-mono">Plano {selectedSketch.plane.toUpperCase()}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Rectángulos 2D:</span>
                      <span className="text-slate-200">{selectedSketch.rectangles?.length || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Líneas 2D:</span>
                      <span className="text-slate-200">{selectedSketch.lines?.length || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Círculos 2D:</span>
                      <span className="text-slate-200">{selectedSketch.circles?.length || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Grados de Libertad:</span>
                      <span className={`font-bold ${selectedSketch.dof === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {selectedSketch.dof === 0 ? '0 DOF (Totalmente Restringido)' : `${selectedSketch.dof} DOF`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSketchId(selectedSketch.id)
                        setActiveWorkbench('sketcher')
                      }}
                      className="mt-2 w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-bold cursor-pointer transition-colors shadow-xs"
                    >
                      Abrir en Croquis 2D (Sketcher) ➔
                    </button>
                  </div>
                )}

                {/* CASO 3: Primitiva CSG Seleccionada */}
                {selectedPrim && propertyTab === 'data' && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Nombre:</span>
                      <input
                        type="text"
                        value={selectedPrim.name}
                        onChange={(e) => updatePrimitive(selectedPrim.id, { name: e.target.value })}
                        className={`w-32 px-1.5 py-0.5 rounded border text-right ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                          }`}
                      />
                    </div>
                    {(selectedPrim.type === 'box') && (
                      <>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Longitud (X):</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={selectedPrim.dimensions.length}
                              onChange={(e) =>
                                updatePrimitive(selectedPrim.id, {
                                  dimensions: { ...selectedPrim.dimensions, length: Number(e.target.value) || 10 },
                                })
                              }
                              className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                                }`}
                            />
                            <span className="text-[10px] text-slate-400">mm</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Anchura (Y):</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={selectedPrim.dimensions.width}
                              onChange={(e) =>
                                updatePrimitive(selectedPrim.id, {
                                  dimensions: { ...selectedPrim.dimensions, width: Number(e.target.value) || 10 },
                                })
                              }
                              className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                                }`}
                            />
                            <span className="text-[10px] text-slate-400">mm</span>
                          </div>
                        </div>
                      </>
                    )}
                    {(selectedPrim.type === 'cylinder' || selectedPrim.type === 'sphere' || selectedPrim.type === 'cone' || selectedPrim.type === 'torus') && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Radio (R):</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedPrim.dimensions.radius || 80}
                            onChange={(e) =>
                              updatePrimitive(selectedPrim.id, {
                                dimensions: { ...selectedPrim.dimensions, radius: Number(e.target.value) || 10 },
                              })
                            }
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">mm</span>
                        </div>
                      </div>
                    )}
                    {(selectedPrim.type !== 'sphere') && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Altura (Z):</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={selectedPrim.dimensions.height}
                            onChange={(e) =>
                              updatePrimitive(selectedPrim.id, {
                                dimensions: { ...selectedPrim.dimensions, height: Number(e.target.value) || 10 },
                              })
                            }
                            className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                          <span className="text-[10px] text-slate-400">mm</span>
                        </div>
                      </div>
                    )}
                    {/* Coordenadas de Posición Placement (X, Y, Z) en mm */}
                    <div className={`mt-2 pt-1.5 border-t flex flex-col gap-1 ${theme === 'light' ? 'border-slate-200' : 'border-slate-700/60'
                      }`}>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'light' ? 'text-blue-700' : 'text-sky-400'
                        }`}>
                        📍 Placement / Posición (mm)
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        <div>
                          <span className="text-[9px] text-red-400 font-bold">X:</span>
                          <input
                            type="number"
                            value={Math.round((selectedPrim.position[0] || 0) * 1000)}
                            onChange={(e) => {
                              const val = Number(e.target.value) / 1000
                              updatePrimitive(selectedPrim.id, {
                                position: [val, selectedPrim.position[1], selectedPrim.position[2]],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-emerald-400 font-bold">Y:</span>
                          <input
                            type="number"
                            value={Math.round((selectedPrim.position[1] || 0) * 1000)}
                            onChange={(e) => {
                              const val = Number(e.target.value) / 1000
                              updatePrimitive(selectedPrim.id, {
                                position: [selectedPrim.position[0], val, selectedPrim.position[2]],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-blue-400 font-bold">Z:</span>
                          <input
                            type="number"
                            value={Math.round((selectedPrim.position[2] || 0) * 1000)}
                            onChange={(e) => {
                              const val = Number(e.target.value) / 1000
                              updatePrimitive(selectedPrim.id, {
                                position: [selectedPrim.position[0], selectedPrim.position[1], val],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* CASO 4: Gabinete Seleccionado (Cabinet Workbench) */}
                {selectedCab && propertyTab === 'data' && (
                  <div className="flex flex-col gap-1.5">
                    {/* Selector y Composición Multi-Módulo */}
                    <div className={`p-2 rounded border mb-1 flex flex-col gap-1.5 ${
                      theme === 'light' ? 'bg-indigo-50/60 border-indigo-200' : 'bg-indigo-950/20 border-indigo-500/30'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                          🏠 Módulo {cabinets.findIndex((c) => c.id === selectedCab.id) + 1} de {cabinets.length}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => duplicateCabinet(selectedCab.id)}
                            title="Duplicar este módulo con los mismos parámetros a la derecha (+X)"
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-xs transition-colors flex items-center gap-1"
                          >
                            <span>📋</span>
                            <span>Duplicar</span>
                          </button>
                          {cabinets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => alignAllCabinetsInRow()}
                              title="Alinear todos los módulos en fila continua sin holguras"
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-600 hover:bg-slate-500 text-white cursor-pointer shadow-xs transition-colors flex items-center gap-1"
                            >
                              <span>📏</span>
                              <span>Fila</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {cabinets.length > 1 && (
                        <>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] font-medium opacity-70">Módulo:</span>
                            <select
                              value={selectedCab.id}
                              onChange={(e) => setSelectedObjectId(e.target.value)}
                              className={`flex-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                theme === 'light'
                                  ? 'bg-white border-slate-300 text-slate-800'
                                  : 'bg-[#252a36] border-slate-700 text-white'
                              }`}
                            >
                              {cabinets.map((c, i) => (
                                <option key={c.id} value={c.id}>
                                  #{i + 1} {c.name} ({c.width}×{c.height}mm)
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1 pt-1 border-t border-indigo-200/50 dark:border-indigo-500/20">
                            <span className="text-[9px] font-bold text-slate-500 uppercase">Acoplar con módulo contiguo:</span>
                            <div className="grid grid-cols-3 gap-1">
                              {(() => {
                                const otherCabs = cabinets.filter((c) => c.id !== selectedCab.id)
                                const neighbor = otherCabs[0]
                                if (!neighbor) return null
                                return (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => snapCabinetTo(selectedCab.id, neighbor.id, 'left')}
                                      title={`Pegar al lado izquierdo de ${neighbor.name}`}
                                      className="px-1 py-1 rounded text-[9px] font-bold bg-white dark:bg-slate-800 hover:bg-indigo-500 hover:text-white border border-slate-300 dark:border-slate-700 transition-colors text-center cursor-pointer truncate"
                                    >
                                      ⬅️ A la Izq
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => snapCabinetTo(selectedCab.id, neighbor.id, 'right')}
                                      title={`Pegar al lado derecho de ${neighbor.name}`}
                                      className="px-1 py-1 rounded text-[9px] font-bold bg-white dark:bg-slate-800 hover:bg-indigo-500 hover:text-white border border-slate-300 dark:border-slate-700 transition-colors text-center cursor-pointer truncate"
                                    >
                                      ➡️ A la Der
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => snapCabinetTo(selectedCab.id, neighbor.id, 'top')}
                                      title={`Montar como aéreo encima de ${neighbor.name}`}
                                      className="px-1 py-1 rounded text-[9px] font-bold bg-white dark:bg-slate-800 hover:bg-indigo-500 hover:text-white border border-slate-300 dark:border-slate-700 transition-colors text-center cursor-pointer truncate"
                                    >
                                      ⬆️ Encima
                                    </button>
                                  </>
                                )
                              })()}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-700 font-medium' : 'text-slate-300'}>Ancho Exterior:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={selectedCab.width}
                          onChange={(e) => updateCabinet(selectedCab.id, { width: Number(e.target.value) || 300 })}
                          className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                            }`}
                        />
                        <span className="text-[10px] text-slate-400">mm</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-700 font-medium' : 'text-slate-300'}>Altura Total:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={selectedCab.height}
                          onChange={(e) => updateCabinet(selectedCab.id, { height: Number(e.target.value) || 300 })}
                          className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                            }`}
                        />
                        <span className="text-[10px] text-slate-400">mm</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-700 font-medium' : 'text-slate-300'}>Profundidad:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={selectedCab.depth}
                          onChange={(e) => updateCabinet(selectedCab.id, { depth: Number(e.target.value) || 300 })}
                          className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                            }`}
                        />
                        <span className="text-[10px] text-slate-400">mm</span>
                      </div>
                    </div>

                    {/* Coordenadas de Posición Placement del Mueble (mm) */}
                    <div className={`mt-1 pt-1.5 border-t flex flex-col gap-1 ${theme === 'light' ? 'border-slate-200' : 'border-slate-700/60'
                      }`}>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'light' ? 'text-blue-700' : 'text-sky-400'
                        }`}>
                        📍 Posición Mueble (mm)
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        <div>
                          <span className="text-[9px] text-red-400 font-bold">X:</span>
                          <input
                            type="number"
                            value={Math.round((selectedCab.position[0] || 0) * 1000)}
                            onChange={(e) => {
                              const val = Number(e.target.value) / 1000
                              updateCabinet(selectedCab.id, {
                                position: [val, selectedCab.position[1], selectedCab.position[2]],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-emerald-400 font-bold">Y:</span>
                          <input
                            type="number"
                            value={Math.round((selectedCab.position[1] || 0) * 1000)}
                            onChange={(e) => {
                              const val = Number(e.target.value) / 1000
                              updateCabinet(selectedCab.id, {
                                position: [selectedCab.position[0], val, selectedCab.position[2]],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-blue-400 font-bold">Z:</span>
                          <input
                            type="number"
                            value={Math.round((selectedCab.position[2] || 0) * 1000)}
                            onChange={(e) => {
                              const val = Number(e.target.value) / 1000
                              updateCabinet(selectedCab.id, {
                                position: [selectedCab.position[0], selectedCab.position[1], val],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Slider de Vista Explosionada */}
                    <div className={`flex flex-col gap-0.5 mt-1 border-t pt-1 ${theme === 'light' ? 'border-slate-200' : 'border-slate-700/50'
                      }`}>
                      <div className={`flex justify-between text-[10px] font-bold ${theme === 'light' ? 'text-amber-800' : 'text-amber-300'
                        }`}>
                        <span>Vista Explotada / Despiece:</span>
                        <span>{selectedCab.explodedOffset} mm</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="150"
                        value={selectedCab.explodedOffset}
                        onChange={(e) => updateCabinet(selectedCab.id, { explodedOffset: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 cursor-pointer"
                      />
                    </div>

                    {/* Slider de Apertura de Puertas */}
                    <div className="flex flex-col gap-0.5">
                      <div className={`flex justify-between text-[10px] font-bold ${theme === 'light' ? 'text-blue-800' : 'text-sky-300'
                        }`}>
                        <span>Apertura de Puertas:</span>
                        <span>{selectedCab.doorOpenAngle}°</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="105"
                        value={selectedCab.doorOpenAngle}
                        onChange={(e) => updateCabinet(selectedCab.id, { doorOpenAngle: Number(e.target.value) })}
                        className="w-full accent-blue-500 h-1 cursor-pointer"
                      />
                    </div>

                    {/* Controles de Apertura de Cajones Individuales & General */}
                    {(selectedCab.drawersCount > 0 || selectedCab.type === 'wardrobe') && (() => {
                      const offsets = selectedCab.drawerOpenOffsets || {}
                      const d1Id = `${selectedCab.id}_cajon_1`
                      const d2Id = `${selectedCab.id}_cajon_2`
                      const off1 = offsets[d1Id] ?? selectedCab.drawerOpenOffset ?? 0
                      const off2 = offsets[d2Id] ?? selectedCab.drawerOpenOffset ?? 0

                      const setOffset = (dId: string, val: number) => {
                        const newOffsets = { ...offsets, [dId]: val }
                        updateCabinet(selectedCab.id, {
                          drawerOpenOffsets: newOffsets,
                          drawerOpenOffset: Math.max(newOffsets[d1Id] || 0, newOffsets[d2Id] || 0),
                        })
                      }

                      const setAll = (val: number) => {
                        const newOffsets = { [d1Id]: val, [d2Id]: val }
                        updateCabinet(selectedCab.id, {
                          drawerOpenOffsets: newOffsets,
                          drawerOpenOffset: val,
                        })
                      }

                      return (
                        <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-700/60">
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-bold ${theme === 'light' ? 'text-emerald-800' : 'text-emerald-300'}`}>
                              Cajones (Apertura Individual):
                            </span>
                            <span className="text-[9px] font-mono text-slate-400">
                              {off1 > 0 || off2 > 0 ? `${off1} mm / ${off2} mm` : 'Cerrados'}
                            </span>
                          </div>

                          {/* Botones de acción rápida por gaveta */}
                          <div className="grid grid-cols-3 gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const next = off1 > 50 ? 0 : 320
                                setOffset(d1Id, next)
                                addLog('info', next > 0 ? 'Cajón Superior: Abierto a 320 mm.' : 'Cajón Superior: Cerrado.')
                              }}
                              className={`py-1 px-1 rounded text-[10px] font-bold text-center cursor-pointer transition-colors border ${off1 > 50
                                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                                  : theme === 'light'
                                    ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                                    : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300'
                                }`}
                              title="Abrir o cerrar el cajón superior (arriba)"
                            >
                              {off1 > 50 ? '✓ Sup: 320' : '🔼 Sup.'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const next = off2 > 50 ? 0 : 320
                                setOffset(d2Id, next)
                                addLog('info', next > 0 ? 'Cajón Inferior: Abierto a 320 mm.' : 'Cajón Inferior: Cerrado.')
                              }}
                              className={`py-1 px-1 rounded text-[10px] font-bold text-center cursor-pointer transition-colors border ${off2 > 50
                                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                                  : theme === 'light'
                                    ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                                    : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300'
                                }`}
                              title="Abrir o cerrar el cajón inferior (abajo)"
                            >
                              {off2 > 50 ? '✓ Inf: 320' : '🔽 Inf.'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const anyOpen = off1 > 50 || off2 > 50
                                setAll(anyOpen ? 0 : 320)
                                addLog('info', anyOpen ? 'Cajones: Ambos cerrados.' : 'Cajones: Ambos abiertos a 320 mm.')
                              }}
                              className={`py-1 px-1 rounded text-[10px] font-bold text-center cursor-pointer transition-colors border ${off1 > 50 && off2 > 50
                                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                                  : theme === 'light'
                                    ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                                    : 'bg-[#282d38] hover:bg-slate-700 border-slate-700 text-slate-300'
                                }`}
                              title="Abrir o cerrar ambos cajones a la vez"
                            >
                              {off1 > 50 && off2 > 50 ? '✓ Ambos' : '↕️ Ambos'}
                            </button>
                          </div>

                          {/* Slider Milimétrico Cajón Superior */}
                          <div className="flex flex-col gap-0.5 mt-0.5">
                            <div className="flex justify-between text-[9px] text-slate-400">
                              <span>Desplazamiento Cajón Sup (Arriba):</span>
                              <span className="font-mono">{off1} mm</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="350"
                              step="5"
                              value={off1}
                              onChange={(e) => setOffset(d1Id, Number(e.target.value))}
                              className="w-full accent-emerald-500 h-1 cursor-pointer"
                            />
                          </div>

                          {/* Slider Milimétrico Cajón Inferior */}
                          <div className="flex flex-col gap-0.5">
                            <div className="flex justify-between text-[9px] text-slate-400">
                              <span>Desplazamiento Cajón Inf (Abajo):</span>
                              <span className="font-mono">{off2} mm</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="350"
                              step="5"
                              value={off2}
                              onChange={(e) => setOffset(d2Id, Number(e.target.value))}
                              className="w-full accent-emerald-500 h-1 cursor-pointer"
                            />
                          </div>
                        </div>
                      )
                    })()}

                    {/* Acciones Rápidas de Cinemática Completa */}
                    <div className="flex gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const doorsOpen = selectedCab.doorOpenAngle > 15
                          const d1Open = (selectedCab.drawerOpenOffsets?.[`${selectedCab.id}_cajon_1`] ?? selectedCab.drawerOpenOffset ?? 0) > 50
                          const d2Open = (selectedCab.drawerOpenOffsets?.[`${selectedCab.id}_cajon_2`] ?? selectedCab.drawerOpenOffset ?? 0) > 50
                          const anyOpen = doorsOpen || d1Open || d2Open
                          const targetAngle = anyOpen ? 0 : 90
                          const targetOffset = anyOpen ? 0 : 320

                          updateCabinet(selectedCab.id, {
                            doorOpenAngle: targetAngle,
                            drawerOpenOffset: targetOffset,
                            drawerOpenOffsets: {
                              [`${selectedCab.id}_cajon_1`]: targetOffset,
                              [`${selectedCab.id}_cajon_2`]: targetOffset,
                            },
                          })
                          addLog('info', anyOpen ? 'Cinemática: Mueble cerrado por completo.' : 'Cinemática: Mueble abierto por completo (Puertas a 90° y Cajones a 320mm).')
                        }}
                        className={`flex-1 py-1 rounded text-[10px] font-bold text-center cursor-pointer transition-colors border ${theme === 'light'
                            ? 'bg-blue-50 hover:bg-blue-100 border-blue-300 text-blue-800'
                            : 'bg-blue-900/40 hover:bg-blue-800 border-blue-500/50 text-blue-200'
                          }`}
                      >
                        {selectedCab.doorOpenAngle > 15 || (selectedCab.drawerOpenOffset || 0) > 50
                          ? '🚪 Cerrar Mueble Completo'
                          : '🚪 Abrir Mueble Completo'}
                      </button>
                    </div>

                    {/* Acceso Rápido al Presupuestador & Escandallo */}
                    <button
                      type="button"
                      onClick={() => openModal('cost_budget')}
                      className={`w-full py-1.5 px-2 rounded text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs border ${
                        theme === 'light'
                          ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                          : 'bg-emerald-950/40 hover:bg-emerald-900/60 border-emerald-500/50 text-emerald-300 hover:text-white'
                      }`}
                      title="Calcular presupuesto comercial, tableros, cantos y herrajes de este diseño"
                    >
                      <span>💶</span>
                      <span>Presupuesto & Escandallo (BOM)</span>
                    </button>

                    {/* Selector de Acabados / Melaminas Comerciales Reales */}
                    <div className="flex flex-col gap-1.5 mt-1 pt-1.5 border-t border-slate-200 dark:border-slate-700/60">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold opacity-80 uppercase tracking-wider text-amber-500">
                          🪵 Melamina (Egger / Finsa):
                        </span>
                        <button
                          type="button"
                          onClick={() => openModal('materials')}
                          className="text-[10px] font-bold text-blue-500 hover:text-blue-400 hover:underline cursor-pointer flex items-center gap-0.5"
                          title="Abrir el catálogo completo de melaminas Egger y Finsa con texturas PBR fotorrealistas"
                        >
                          <span>Catálogo</span>
                          <span>↗</span>
                        </button>
                      </div>

                      {/* Chips de Melaminas Populares */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {COMMERCIAL_MELAMINE_CATALOG.slice(0, 8).map((mat) => {
                          const isCurrent =
                            selectedCab.materialConfig?.id === mat.id ||
                            selectedCab.materialConfig?.name?.includes(mat.code) ||
                            selectedCab.color === mat.color

                          return (
                            <button
                              key={mat.id}
                              type="button"
                              onClick={() => {
                                const pbr = commercialToPbrConfig(mat)
                                applyMaterialToObject(selectedCab.id, pbr, true)
                                addLog('info', `Melamina aplicada a ${selectedCab.name}: ${mat.brand} ${mat.code} ${mat.name}`)
                              }}
                              className={`flex items-center gap-1.5 p-1.5 rounded text-[10px] border text-left cursor-pointer transition-all ${
                                isCurrent
                                  ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/40 font-bold border-blue-400'
                                  : 'hover:opacity-90 ' + (theme === 'light' ? 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-white' : 'bg-slate-800 text-slate-200 border-slate-700')
                              }`}
                            >
                              <div
                                className="w-5 h-5 rounded-md border border-black/20 shrink-0 shadow-2xs relative overflow-hidden"
                                style={{ backgroundColor: mat.color }}
                              >
                                <div
                                  className="absolute inset-0 bg-cover bg-center"
                                  style={{ backgroundImage: `url(${mat.getTexture()})` }}
                                />
                              </div>
                              <div className="truncate min-w-0">
                                <span className="block text-[9px] font-mono text-slate-400 font-bold truncate">
                                  {mat.brand} {mat.code}
                                </span>
                                <span className="truncate block font-semibold">{mat.name}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* CASO 4B: Panel Individual del Gabinete Seleccionado */}
                {selectedPanel && propertyTab === 'data' && (
                  <div className="flex flex-col gap-2">
                    <div className={`text-[10px] uppercase font-bold border-b pb-0.5 ${theme === 'light' ? 'text-amber-800 border-slate-200' : 'text-amber-400 border-slate-700/80'
                      }`}>
                      🪵 Pieza Individual: {selectedPanel.panel.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-400'}>Tipo de Pieza:</span>
                      <span className="font-mono text-cyan-400 font-bold uppercase text-[10px] bg-cyan-950/40 px-1.5 py-0.5 rounded border border-cyan-500/40">
                        {selectedPanel.panel.partType}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Longitud:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={selectedPanel.panel.length}
                          onChange={(e) =>
                            updateCabinetPanel(selectedPanel.cab.id, selectedPanel.panel.id, {
                              length: Number(e.target.value) || 10,
                            })
                          }
                          className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                            }`}
                        />
                        <span className="text-[10px] text-slate-400">mm</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Ancho / Fondo:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={selectedPanel.panel.width}
                          onChange={(e) =>
                            updateCabinetPanel(selectedPanel.cab.id, selectedPanel.panel.id, {
                              width: Number(e.target.value) || 10,
                            })
                          }
                          className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                            }`}
                        />
                        <span className="text-[10px] text-slate-400">mm</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={theme === 'light' ? 'text-slate-600' : 'text-slate-300'}>Espesor:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={selectedPanel.panel.thickness}
                          onChange={(e) =>
                            updateCabinetPanel(selectedPanel.cab.id, selectedPanel.panel.id, {
                              thickness: Number(e.target.value) || 1,
                            })
                          }
                          className={`w-20 px-1.5 py-0.5 rounded border text-right font-bold ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                            }`}
                        />
                        <span className="text-[10px] text-slate-400">mm</span>
                      </div>
                    </div>

                    {/* Posición Relativa en mm */}
                    <div className={`mt-1 pt-1.5 border-t flex flex-col gap-1 ${theme === 'light' ? 'border-slate-200' : 'border-slate-700/60'
                      }`}>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'light' ? 'text-blue-700' : 'text-sky-400'
                        }`}>
                        📍 Posición Relativa (mm)
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        <div>
                          <span className="text-[9px] text-red-400 font-bold">X:</span>
                          <input
                            type="number"
                            value={Math.round(selectedPanel.panel.position[0])}
                            onChange={(e) => {
                              const val = Number(e.target.value)
                              updateCabinetPanel(selectedPanel.cab.id, selectedPanel.panel.id, {
                                position: [val, selectedPanel.panel.position[1], selectedPanel.panel.position[2]],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-emerald-400 font-bold">Y:</span>
                          <input
                            type="number"
                            value={Math.round(selectedPanel.panel.position[1])}
                            onChange={(e) => {
                              const val = Number(e.target.value)
                              updateCabinetPanel(selectedPanel.cab.id, selectedPanel.panel.id, {
                                position: [selectedPanel.panel.position[0], val, selectedPanel.panel.position[2]],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-blue-400 font-bold">Z:</span>
                          <input
                            type="number"
                            value={Math.round(selectedPanel.panel.position[2])}
                            onChange={(e) => {
                              const val = Number(e.target.value)
                              updateCabinetPanel(selectedPanel.cab.id, selectedPanel.panel.id, {
                                position: [selectedPanel.panel.position[0], selectedPanel.panel.position[1], val],
                              })
                            }}
                            className={`w-full px-1 py-0.5 rounded border text-right font-mono text-[10px] ${theme === 'light' ? 'bg-white text-slate-900 border-slate-300' : 'bg-[#252a36] text-white border-slate-700'
                              }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Melamina Específica para esta Pieza Individual */}
                    <div className="flex flex-col gap-1.5 mt-1 pt-1.5 border-t border-slate-200 dark:border-slate-700/60">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold opacity-80 uppercase tracking-wider text-amber-500">
                          🪵 Acabado de la Pieza:
                        </span>
                        <button
                          type="button"
                          onClick={() => openModal('materials')}
                          className="text-[10px] font-bold text-blue-500 hover:text-blue-400 hover:underline cursor-pointer flex items-center gap-0.5"
                          title="Abrir catálogo completo para esta pieza individual"
                        >
                          <span>Catálogo</span>
                          <span>↗</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {COMMERCIAL_MELAMINE_CATALOG.slice(0, 6).map((mat) => {
                          const isCurrent =
                            selectedPanel.panel.materialConfig?.id === mat.id ||
                            selectedPanel.panel.materialConfig?.name?.includes(mat.code) ||
                            selectedPanel.panel.color === mat.color

                          return (
                            <button
                              key={mat.id}
                              type="button"
                              onClick={() => {
                                const pbr = commercialToPbrConfig(mat)
                                applyMaterialToObject(selectedPanel.panel.id, pbr, false)
                                addLog('info', `Melamina aplicada a pieza '${selectedPanel.panel.name}': ${mat.brand} ${mat.code} ${mat.name}`)
                              }}
                              className={`flex items-center gap-1.5 p-1.5 rounded text-[10px] border text-left cursor-pointer transition-all ${
                                isCurrent
                                  ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/40 font-bold border-blue-400'
                                  : 'hover:opacity-90 ' + (theme === 'light' ? 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-white' : 'bg-slate-800 text-slate-200 border-slate-700')
                              }`}
                            >
                              <div
                                className="w-5 h-5 rounded-md border border-black/20 shrink-0 shadow-2xs relative overflow-hidden"
                                style={{ backgroundColor: mat.color }}
                              >
                                <div
                                  className="absolute inset-0 bg-cover bg-center"
                                  style={{ backgroundImage: `url(${mat.getTexture()})` }}
                                />
                              </div>
                              <div className="truncate min-w-0">
                                <span className="block text-[9px] font-mono text-slate-400 font-bold truncate">
                                  {mat.brand} {mat.code}
                                </span>
                                <span className="truncate block font-semibold">{mat.name}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* CASO 5: Pestaña VISTA (Colores, Transparencias, Modo) */}
                {propertyTab === 'view' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">Color de Forma:</span>
                      <input
                        type="color"
                        value={selectedPrim ? selectedPrim.color : selectedBody ? selectedBody.color : '#3b82f6'}
                        onChange={(e) => {
                          if (selectedPrim) updatePrimitive(selectedPrim.id, { color: e.target.value })
                          if (selectedBody) updateBody(selectedBody.id, { color: e.target.value })
                        }}
                        className="w-8 h-6 rounded cursor-pointer bg-transparent border-0"
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-[11px]">
                      <span className="text-slate-300">Transparencia:</span>
                      <input
                        type="range"
                        min="0"
                        max="0.9"
                        step="0.05"
                        value={selectedPrim ? selectedPrim.transparency || 0 : 0}
                        onChange={(e) => {
                          if (selectedPrim) updatePrimitive(selectedPrim.id, { transparency: Number(e.target.value) })
                        }}
                        className="w-full accent-blue-500 h-1 cursor-pointer"
                      />
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Modo de Visualización: <span className="text-emerald-400 font-bold">Líneas Planas (Shaded with Edges)</span>
                    </div>
                  </div>
                )}

                {!selectedPrim && !selectedCab && !selectedBody && !selectedSketch && (
                  <div className="flex items-center justify-center h-full text-slate-500 text-center px-4">
                    Seleccione un cuerpo, croquis o primitiva del árbol para ver sus propiedades.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ── PESTAÑA TAREAS: PANEL INTERACTIVO DE OPERACIONES FREECAD (MANUAL PÁG. 175-179) ── */
        <div className="flex flex-1 flex-col p-3 overflow-y-auto">
          {currentTask.activeTask ? (
            <div className={`flex flex-col gap-3 rounded p-3 shadow-lg border transition-colors ${theme === 'light'
                ? 'bg-white border-blue-300 text-slate-800'
                : 'bg-[#252a36] border-slate-700/80 text-white'
              }`}>
              <div className={`flex items-center justify-between border-b pb-2 ${theme === 'light' ? 'border-slate-200' : 'border-slate-700'
                }`}>
                <div className="flex items-center gap-2">
                  <span className="text-base">⚙️</span>
                  <span className="font-bold text-xs">{currentTask.title}</span>
                </div>
                <button
                  type="button"
                  onClick={closeTaskPanel}
                  className={`text-sm font-bold px-1 cursor-pointer hover:text-rose-500 ${theme === 'light' ? 'text-slate-400' : 'text-slate-400'
                    }`}
                  title="Cerrar panel de tareas"
                >
                  ✕
                </button>
              </div>

              {/* Formulario Dinámico según la Tarea */}
              {currentTask.activeTask === 'pad' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-sky-500">Parámetros de Extrusión (Pad):</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Longitud (Pad):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.length ?? 50}
                        onChange={(e) => setTaskParam('length', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Anchura:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.width ?? 400}
                        onChange={(e) => setTaskParam('width', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Altura:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.height ?? 250}
                        onChange={(e) => setTaskParam('height', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={!!currentTask.params.symmetric}
                      onChange={(e) => setTaskParam('symmetric', e.target.checked)}
                      className="accent-blue-500 rounded"
                    />
                    <span>Simétrico al plano de croquis</span>
                  </label>
                </div>
              )}

              {currentTask.activeTask === 'pocket' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-rose-500">Parámetros de Vaciado (Pocket):</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Profundidad (Pocket):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.depth ?? 15}
                        onChange={(e) => setTaskParam('depth', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                </div>
              )}

              {currentTask.activeTask === 'hole' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                    <img src="/freecad-icons/PartDesign_Hole.svg" alt="" className="w-4 h-4" />
                    <span>Parámetros de Taladro (Hole ISO Metric):</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Norma Rosca Métrica:</span>
                    <select
                      value={currentTask.params.holeThread ?? 'custom'}
                      onChange={(e) => {
                        const val = e.target.value
                        setTaskParam('holeThread', val)
                        const drillSizes: Record<string, number> = {
                          M3: 2.5,
                          M4: 3.3,
                          M5: 4.2,
                          M6: 5.0,
                          M8: 6.8,
                          M10: 8.5,
                          M12: 10.2,
                          M16: 14.0,
                        }
                        if (drillSizes[val]) {
                          setTaskParam('diameter', drillSizes[val])
                        }
                      }}
                      className={`px-2 py-1 rounded border text-xs font-semibold ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                        }`}
                    >
                      <option value="custom">Personalizado (Diámetro libre)</option>
                      <option value="M3">M3 (Rosca Métrica Ø2.5 mm)</option>
                      <option value="M4">M4 (Rosca Métrica Ø3.3 mm)</option>
                      <option value="M5">M5 (Rosca Métrica Ø4.2 mm)</option>
                      <option value="M6">M6 (Rosca Métrica Ø5.0 mm - Cárter)</option>
                      <option value="M8">M8 (Rosca Métrica Ø6.8 mm - Culata)</option>
                      <option value="M10">M10 (Rosca Métrica Ø8.5 mm - Espárragos)</option>
                      <option value="M12">M12 (Rosca Métrica Ø10.2 mm)</option>
                      <option value="M16">M16 (Rosca Métrica Ø14.0 mm - Bujía/Eje)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Diámetro de Broca:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        value={currentTask.params.diameter ?? 10}
                        onChange={(e) => setTaskParam('diameter', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Profundidad:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.depth ?? 30}
                        onChange={(e) => setTaskParam('depth', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Tipo de Asiento:</span>
                    <select
                      value={currentTask.params.holeType ?? 'simple'}
                      onChange={(e) => setTaskParam('holeType', e.target.value)}
                      className={`px-2 py-1 rounded border text-xs font-semibold ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                        }`}
                    >
                      <option value="simple">Simple (Cilíndrico recto)</option>
                      <option value="counterbore">Avellanado Plano (Tornillo Allen / DIN 74-H)</option>
                      <option value="countersunk">Avellanado Cónico 90° (Tornillo cónico)</option>
                    </select>
                  </div>
                </div>
              )}

              {currentTask.activeTask === 'fillet' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-cyan-500">Parámetros de Redondeo (Fillet):</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Radio de Redondeo:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.radius ?? 5}
                        onChange={(e) => setTaskParam('radius', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                </div>
              )}

              {currentTask.activeTask === 'chamfer' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-amber-500">Parámetros de Chaflán (Chamfer):</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Tamaño del Chaflán:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.size ?? 2}
                        onChange={(e) => setTaskParam('size', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                </div>
              )}

              {currentTask.activeTask === 'revolve' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-purple-500">Parámetros de Revolución:</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Ángulo de Giro:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.angle ?? 360}
                        onChange={(e) => setTaskParam('angle', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">°</span>
                    </div>
                  </div>
                </div>
              )}

              {/* PLANO DE REFERENCIA (DATUM PLANE) */}
              {currentTask.activeTask === 'datum_plane' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-500">
                    <img src="/freecad-icons/PartDesign_Plane.svg" alt="" className="w-4 h-4" />
                    <span>Plano Datum de Referencia:</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Plano Base:</span>
                    <select
                      value={currentTask.params.basePlane ?? 'xz'}
                      onChange={(e) => setTaskParam('basePlane', e.target.value)}
                      className={`px-2 py-1 rounded border text-xs font-semibold ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                        }`}
                    >
                      <option value="xz">XZ (Alzado Frontal / Cuadros y Motores)</option>
                      <option value="xy">XY (Planta Superior)</option>
                      <option value="yz">YZ (Perfil Lateral)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Desfase Normal (Offset):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.offset ?? 0}
                        onChange={(e) => setTaskParam('offset', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Inclinación Ángulo Y:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.angleY ?? 73}
                        onChange={(e) => setTaskParam('angleY', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">°</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Inclinación Ángulo X:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.angleX ?? 0}
                        onChange={(e) => setTaskParam('angleX', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">°</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    💡 Permite acoplar croquis en ángulos arbitrarios (ej. 73° para tubo de dirección, 45°-90° para bancada de cilindros en V).
                  </p>
                </div>
              )}

              {/* BARRIDO TUBULAR (PIPE / SWEEP) */}
              {currentTask.activeTask === 'pipe' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-500">
                    <img src="/freecad-icons/PartDesign_AdditivePipe.svg" alt="" className="w-4 h-4" />
                    <span>Barrido Tubular (Additive Pipe):</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Radio Exterior del Tubo:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.pipeRadius ?? 16}
                        onChange={(e) => setTaskParam('pipeRadius', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Espesor de Pared:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        value={currentTask.params.pipeThickness ?? 1.5}
                        onChange={(e) => setTaskParam('pipeThickness', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Longitud del Tubo:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.pipeLength ?? 450}
                        onChange={(e) => setTaskParam('pipeLength', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Curvatura / Flecha 3D:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.pipeCurvature ?? 0}
                        onChange={(e) => setTaskParam('pipeCurvature', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={currentTask.params.pipeHollow ?? true}
                      onChange={(e) => setTaskParam('pipeHollow', e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span className="text-xs font-semibold">Tubo Hueco (Espesor real de ingeniería)</span>
                  </label>

                  <p className="text-[10px] text-slate-400 italic">
                    💡 Curvatura = 0 mm genera tubo recto (cuadro/horquilla). Curvatura &gt; 0 mm genera arco spline (vainas S-bend o escapes curvados).
                  </p>
                </div>
              )}

              {/* SIMETRÍA PARAMÉTRICA (MIRROR) */}
              {currentTask.activeTask === 'mirror' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                    <img src="/freecad-icons/PartDesign_Mirrored.svg" alt="" className="w-4 h-4" />
                    <span>Simetría Paramétrica (Mirror):</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Plano de Simetría:</span>
                    <select
                      value={currentTask.params.mirrorPlane ?? 'xz'}
                      onChange={(e) => setTaskParam('mirrorPlane', e.target.value)}
                      className={`px-2 py-1 rounded border text-xs font-semibold ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                        }`}
                    >
                      <option value="xz">XZ (Plano Longitudinal Central / Bici y Motor)</option>
                      <option value="xy">XY (Plano Horizontal)</option>
                      <option value="yz">YZ (Plano Transversal)</option>
                    </select>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    💡 Duplica con precisión milimétrica la mitad modelada al otro lado (vainas traseras, tirantes o cilindros opuestos).
                  </p>
                </div>
              )}

              {/* PATRÓN LINEAL (LINEAR PATTERN) */}
              {currentTask.activeTask === 'linear_pattern' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-500">
                    <img src="/freecad-icons/PartDesign_LinearPattern.svg" alt="" className="w-4 h-4" />
                    <span>Patrón Lineal (Linear Pattern):</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Dirección del Eje:</span>
                    <select
                      value={currentTask.params.patternDirection ?? 'y'}
                      onChange={(e) => setTaskParam('patternDirection', e.target.value)}
                      className={`px-2 py-1 rounded border text-xs font-semibold ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                        }`}
                    >
                      <option value="y">Eje Y (Vertical - Aletas cilindro/motor)</option>
                      <option value="x">Eje X (Longitudinal)</option>
                      <option value="z">Eje Z (Transversal)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Número de Ocurrencias (N):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="2"
                        max="50"
                        value={currentTask.params.patternOccurrences ?? 6}
                        onChange={(e) => setTaskParam('patternOccurrences', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">unid</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Paso / Separación (d):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.patternSpacing ?? 15}
                        onChange={(e) => setTaskParam('patternSpacing', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    💡 Duplica aletas de refrigeración de cilindros o taladros en línea recta con distancia paramétrica constante.
                  </p>
                </div>
              )}

              {/* PATRÓN POLAR / CIRCULAR (POLAR PATTERN) */}
              {currentTask.activeTask === 'polar_pattern' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-500">
                    <img src="/freecad-icons/PartDesign_PolarPattern.svg" alt="" className="w-4 h-4" />
                    <span>Patrón Polar / Circular (Polar Pattern):</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Número de Instancias (N):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="2"
                        max="36"
                        value={currentTask.params.patternOccurrences ?? 6}
                        onChange={(e) => setTaskParam('patternOccurrences', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">unid</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Radio de Distribución (R):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.patternRadius ?? 40}
                        onChange={(e) => setTaskParam('patternRadius', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Ángulo de Repartición:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.patternAngle ?? 360}
                        onChange={(e) => setTaskParam('patternAngle', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">°</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    💡 Ideal para los tornillos de fijación de culata (4, 6 u 8 pernos), coronas dentadas o taladros de disco de freno.
                  </p>
                </div>
              )}

              {currentTask.activeTask === 'box' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-blue-500">Primitiva Cubo (Part Box):</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Longitud (X):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.length ?? 300}
                        onChange={(e) => setTaskParam('length', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Anchura (Y):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.width ?? 200}
                        onChange={(e) => setTaskParam('width', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Altura (Z):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.height ?? 150}
                        onChange={(e) => setTaskParam('height', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                </div>
              )}

              {currentTask.activeTask === 'cylinder' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-emerald-500">Primitiva Cilindro (Part Cylinder):</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Radio (R):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.radius ?? 80}
                        onChange={(e) => setTaskParam('radius', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Altura (H):</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.height ?? 200}
                        onChange={(e) => setTaskParam('height', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                </div>
              )}

              {currentTask.activeTask === 'cabinet' && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] text-amber-500 font-bold">Generador de Gabinete Paramétrico:</span>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Ancho Exterior:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.width ?? 600}
                        onChange={(e) => setTaskParam('width', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                        autoFocus
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Alto Exterior:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.height ?? 720}
                        onChange={(e) => setTaskParam('height', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]">Profundidad:</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={currentTask.params.depth ?? 580}
                        onChange={(e) => setTaskParam('depth', Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && applyTaskPanel()}
                        className={`w-20 px-2 py-1 rounded border text-right font-bold text-xs ${theme === 'light' ? 'bg-slate-50 text-slate-900 border-slate-300' : 'bg-[#1e222b] text-white border-slate-600'
                          }`}
                      />
                      <span className="text-xs text-slate-400">mm</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Botones Canónicos de FreeCAD: OK / Cancelar (Página 32 del Manual) */}
              <div className={`flex items-center justify-end gap-2 border-t pt-2.5 mt-2 ${theme === 'light' ? 'border-slate-200' : 'border-slate-700'
                }`}>
                <button
                  type="button"
                  onClick={closeTaskPanel}
                  className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer border ${theme === 'light'
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                      : 'bg-[#282d38] hover:bg-slate-700 text-slate-300 border-slate-600'
                    }`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={applyTaskPanel}
                  className="px-4 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer shadow-md transition-colors"
                >
                  Aceptar (OK)
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center gap-3 p-4">
              <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-xl text-blue-400">
                📋
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-bold text-white text-xs">Panel de Tareas (Task Dialog)</span>
                <span className="text-[11px] text-slate-400 max-w-[220px]">
                  Inicie una operación paramétrica para configurar sus parámetros aquí:
                </span>
              </div>

              <div className="flex flex-col gap-1.5 w-full max-w-[220px] mt-1">
                <button
                  type="button"
                  onClick={() => openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false })}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                      ? 'bg-blue-50 hover:bg-blue-600 hover:text-white border-blue-200 text-blue-900 shadow-xs'
                      : 'bg-[#282d38] hover:bg-blue-600 text-slate-200 hover:text-white border-slate-700'
                    }`}
                >
                  <img src="/freecad-icons/PartDesign_Pad.svg" alt="" className="w-4 h-4" />
                  <span>Extrusión (Pad 3D)</span>
                </button>
                <button
                  type="button"
                  onClick={() => openTaskPanel('pocket', 'Parámetros de Vaciado (Pocket)', { depth: 15 })}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                      ? 'bg-rose-50 hover:bg-rose-600 hover:text-white border-rose-200 text-rose-900 shadow-xs'
                      : 'bg-[#282d38] hover:bg-rose-600 text-slate-200 hover:text-white border-slate-700'
                    }`}
                >
                  <img src="/freecad-icons/PartDesign_Pocket.svg" alt="" className="w-4 h-4" />
                  <span>Vaciado (Pocket)</span>
                </button>
                <button
                  type="button"
                  onClick={() => openTaskPanel('cabinet', 'Insertar Gabinete Base', { width: 600, height: 720, depth: 580 })}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors border ${theme === 'light'
                      ? 'bg-amber-50 hover:bg-amber-600 hover:text-white border-amber-200 text-amber-900 shadow-xs'
                      : 'bg-[#282d38] hover:bg-amber-600 text-slate-200 hover:text-white border-slate-700'
                    }`}
                >
                  <span>🗄️</span>
                  <span>Gabinete de Cocina</span>
                </button>
                <button
                  type="button"
                  onClick={() => setComboTab('model')}
                  className={`w-full py-1 text-center text-xs underline cursor-pointer mt-1 ${theme === 'light' ? 'text-blue-600 hover:text-blue-800' : 'text-blue-400 hover:text-blue-300'
                    }`}
                >
                  ← Volver al Árbol de Modelo
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── MENÚ CONTEXTUAL CANÓNICO FREECAD (CLIC DERECHO EN EL ÁRBOL) ── */}
      {contextMenu?.visible && (
        <div
          ref={contextMenuRef}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className={`fixed z-50 min-w-[200px] rounded-md shadow-2xl py-1 text-xs select-none animate-in fade-in zoom-in-95 duration-100 border ${theme === 'light'
              ? 'bg-white border-slate-300 text-slate-800 shadow-slate-400/30'
              : 'bg-[#1e222b] border-slate-700 text-slate-200'
            }`}
        >
          <div className={`px-3 py-1 font-bold border-b text-[11px] truncate flex items-center justify-between ${theme === 'light' ? 'text-sky-700 border-slate-200' : 'text-sky-400 border-slate-700/80'
            }`}>
            <span className="truncate">{contextMenu.targetName}</span>
            <span className={`text-[9px] uppercase font-mono ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>[{contextMenu.targetType}]</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (contextMenu.targetType === 'body') removeBody(contextMenu.targetId)
              else if (contextMenu.targetType === 'primitive') removePrimitive(contextMenu.targetId)
              else if (contextMenu.targetType === 'cabinet') removeCabinet(contextMenu.targetId)
              else if (contextMenu.targetType === 'sketch') removeSketch(contextMenu.targetId)
              setContextMenu(null)
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light'
                ? 'text-rose-600 hover:bg-rose-50'
                : 'hover:bg-rose-600 hover:text-white text-rose-300'
              }`}
          >
            <div className="flex items-center gap-2">
              <span>🗑️</span>
              <span>Eliminar</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Supr</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toggleVisibility(contextMenu.targetId)
              setContextMenu(null)
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'text-slate-700 hover:bg-slate-100' : 'hover:bg-blue-600 hover:text-white'
              }`}
          >
            <div className="flex items-center gap-2">
              <span>👁️</span>
              <span>Mostrar / Ocultar</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Espacio</span>
          </button>

          <button
            type="button"
            onClick={() => handleRenamePrompt(contextMenu.targetId, contextMenu.targetName)}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'text-slate-700 hover:bg-slate-100' : 'hover:bg-blue-600 hover:text-white'
              }`}
          >
            <div className="flex items-center gap-2">
              <span>✏️</span>
              <span>Renombrar...</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">F2</span>
          </button>

          <div className={`h-px my-1 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-700/60'}`} />

          {contextMenu.targetType === 'body' && (
            <>
              <button
                type="button"
                onClick={() => {
                  updateBody(contextMenu.targetId, { active: true })
                  setContextMenu(null)
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
              >
                <span>⚙️</span>
                <span>Establecer como Cuerpo Activo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false })
                  setContextMenu(null)
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
              >
                <span>📦</span>
                <span>Extruir Pad 3D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  openTaskPanel('pocket', 'Parámetros de Vaciado (Pocket)', { depth: 15 })
                  setContextMenu(null)
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
              >
                <span>🕳️</span>
                <span>Vaciado Pocket</span>
              </button>
            </>
          )}

          {contextMenu.targetType === 'sketch' && (
            <button
              type="button"
              onClick={() => {
                setActiveSketchId(contextMenu.targetId)
                setActiveWorkbench('sketcher')
                setContextMenu(null)
              }}
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
            >
              <span>📐</span>
              <span>Abrir en Sketcher (Croquis)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setPropertyTab('data')
              setContextMenu(null)
            }}
            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer"
          >
            <span>📋</span>
            <span>Ver Propiedades</span>
          </button>
        </div>
      )}
    </aside>
  )
}
