import { useState, useRef, useEffect } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import { KubrionIndexHeader } from './KubrionIndexHeader'
import { FreeCadMenuBar } from './FreeCadMenuBar'
import { FreeCadToolbar } from './FreeCadToolbar'
import { FreeCadComboView } from './FreeCadComboView'
import { FreeCadViewport } from './FreeCadViewport'
import { FreeCadBottomConsole } from './FreeCadBottomConsole'
import { FreeCadStartPage } from './FreeCadStartPage'
import { SketcherWorkbench } from '../workbenches/SketcherWorkbench'
import { TechDrawWorkbench } from '../workbenches/TechDrawWorkbench'
import { SpreadsheetWorkbench } from '../workbenches/SpreadsheetWorkbench'
import { AboutKubrionModal } from '../modals/AboutKubrionModal'
import { HardwareCatalogModal } from '../modals/HardwareCatalogModal'
import { NestingCutMapModal } from '../modals/NestingCutMapModal'
import { KeyboardShortcutsModal } from '../modals/KeyboardShortcutsModal'
import { MaterialTextureModal } from '../modals/MaterialTextureModal'
import { RenderOutputModal } from '../modals/RenderOutputModal'
import { CostBudgetModal } from '../modals/CostBudgetModal'
import { KubrionLandingPage } from '../../landing/KubrionLandingPage'
import { QtTooltip } from '../common/QtTooltip'

export function FreeCadLayout() {
  const theme = useDocumentStore((s) => s.theme)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const landingPageActive = useDocumentStore((s) => s.landingPageActive)
  const setLandingPageActive = useDocumentStore((s) => s.setLandingPageActive)
  const isFullScreen = useDocumentStore((s) => s.isFullScreen)
  const toggleFullScreen = useDocumentStore((s) => s.toggleFullScreen)
  const openModal = useDocumentStore((s) => s.openModal)

  const deleteSelectedObject = useDocumentStore((s) => s.deleteSelectedObject)
  const toggleVisibility = useDocumentStore((s) => s.toggleVisibility)
  const recomputeDocument = useDocumentStore((s) => s.recomputeDocument)
  const renameObject = useDocumentStore((s) => s.renameObject)
  const setViewOrientation = useDocumentStore((s) => s.setViewOrientation)
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const showLeftSidebar = useDocumentStore((s) => s.showLeftSidebar)
  const toggleLeftSidebar = useDocumentStore((s) => s.toggleLeftSidebar)

  // ── SISTEMA DE ATAJOS DE TECLADO GLOBALES CANÓNICOS DE FREECAD ──
  useEffect(() => {
    let lastKey = ''
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        deleteSelectedObject()
      } else if (e.key === ' ') {
        e.preventDefault()
        toggleVisibility()
      } else if (e.key === 'F2') {
        e.preventDefault()
        if (selectedObjectId) {
          const newName = window.prompt('Renombrar objeto seleccionado (F2):')
          if (newName && newName.trim()) {
            renameObject(selectedObjectId, newName.trim())
          }
        }
      } else if (e.key === 'F5') {
        e.preventDefault()
        recomputeDocument()
      } else if (e.key === '0') {
        setViewOrientation('isometric')
      } else if (e.key === '1') {
        setViewOrientation('front')
      } else if (e.key === '2') {
        setViewOrientation('top')
      } else if (e.key === '3') {
        setViewOrientation('right')
      } else if (e.key === '4') {
        setViewOrientation('rear')
      } else if (e.key.toLowerCase() === 'f' && lastKey.toLowerCase() === 'v') {
        setViewOrientation('isometric')
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleLeftSidebar()
      } else if (e.key === 'F11') {
        e.preventDefault()
        toggleFullScreen()
      } else if (e.key === 'Escape' && isFullScreen) {
        e.preventDefault()
        toggleFullScreen()
      } else if (e.key === 'F1' || (e.shiftKey && e.key === '?')) {
        e.preventDefault()
        openModal('shortcuts')
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault()
        openModal('materials')
      } else if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault()
        useDocumentStore.getState().toggleTheme()
      }
      lastKey = e.key
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [deleteSelectedObject, toggleVisibility, recomputeDocument, renameObject, setViewOrientation, selectedObjectId, toggleLeftSidebar, toggleFullScreen, isFullScreen, openModal])

  // ── SISTEMA DE PANELES REDIMENSIONABLES (ESTILO QTSPLITTER) ──
  const [leftWidth, setLeftWidth] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1200) {
      return Math.min(240, Math.floor(window.innerWidth * 0.3))
    }
    return 260
  })
  const [isDraggingH, setIsDraggingH] = useState(false)

  const handlePointerDownH = (e: React.PointerEvent) => {
    e.preventDefault()
    setIsDraggingH(true)
  }

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (isDraggingH) {
        const maxW = Math.floor(window.innerWidth * 0.5)
        setLeftWidth(Math.max(180, Math.min(maxW, e.clientX)))
      }
    }
    const handlePointerUp = () => {
      setIsDraggingH(false)
    }

    if (isDraggingH) {
      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerup', handlePointerUp)
    }
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [isDraggingH])

  const isInicio = landingPageActive

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden font-sans select-none transition-colors ${
      theme === 'light' ? 'bg-slate-100 text-slate-900' : 'bg-[#0d111a] text-slate-100'
    }`}>
      {/* 1. Header de Navegación del Portal (Solo en Página de Inicio) */}
      {isInicio && !isFullScreen && <KubrionIndexHeader />}

      {/* Botón flotante para salir de pantalla completa (Zen Mode) */}
      {isFullScreen && (
        <button
          type="button"
          onClick={toggleFullScreen}
          className="fixed top-2 right-4 z-50 flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-2xl cursor-pointer border border-blue-400/50 backdrop-blur-xs animate-in fade-in"
          title="Salir de pantalla completa (F11 o Esc)"
        >
          <span>⛶</span>
          <span>Salir de Pantalla Completa (F11)</span>
        </button>
      )}

      {/* 2. Contenido según la pestaña activa */}
      {isInicio ? (
        <div className="flex-1 min-h-0 w-full overflow-hidden flex flex-col">
          <KubrionLandingPage />
        </div>
      ) : (
        <div className={`flex-1 min-h-0 w-full overflow-hidden flex flex-col transition-colors ${
          theme === 'light' ? 'bg-slate-100' : 'bg-[#1e222b]'
        }`}>
          {/* Menús Qt Superiores Canónicos (Archivo, Editar, Ver, Herramientas, Macro, Ayuda) */}
          {!isFullScreen && <FreeCadMenuBar />}

          {/* Barra Principal de Herramientas y Selector de Bancos */}
          {!isFullScreen && <FreeCadToolbar />}

          {/* Área Central de Trabajo con Divisores Redimensionables */}
          <div className="flex flex-1 min-h-0 w-full overflow-hidden relative">
            {/* Panel Izquierdo: Vista Combinada (Árbol de Modelo y Property Editor / Panel de Tareas) */}
            {showLeftSidebar && (
              <>
                <div style={{ width: `${leftWidth}px` }} className="h-full shrink-0 flex flex-col overflow-hidden">
                  <FreeCadComboView />
                </div>

                {/* Separador Horizontal Redimensionable estilo Qt (Splitter) */}
                <div
                  onPointerDown={handlePointerDownH}
                  className={`w-1.5 h-full cursor-col-resize flex flex-col items-center justify-center transition-colors shrink-0 relative group ${
                    isDraggingH ? 'bg-blue-500' : theme === 'light' ? 'bg-slate-300 hover:bg-blue-500' : 'bg-slate-800 hover:bg-blue-600/60'
                  }`}
                  title="Arrastrar para redimensionar el panel lateral"
                >
                  <div className="w-0.5 h-8 bg-slate-500 group-hover:bg-white rounded-full transition-colors" />
                </div>
              </>
            )}

            {/* Visor Central de Documento MDI */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative">
              {/* MDI Tab Bar Canónica de FreeCAD / Kubrion (Multi-Documento y Vistas en Foco) */}
              <div className={`flex h-9 items-center border-b px-2 shrink-0 select-none overflow-x-auto no-scrollbar gap-1.5 transition-colors ${
                theme === 'light' ? 'bg-slate-200 border-slate-300' : 'bg-[#15181f] border-slate-800'
              }`}>
                {/* Botón Único Acoplado para Mostrar / Ocultar Barra Lateral */}
                <button
                  type="button"
                  onClick={toggleLeftSidebar}
                  title={showLeftSidebar ? "Ocultar panel lateral (Ctrl+B)" : "Mostrar panel lateral (Ctrl+B)"}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold cursor-pointer shrink-0 transition-colors shadow-xs ${
                    showLeftSidebar
                      ? theme === 'light'
                        ? 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-300'
                        : 'bg-[#20242e] hover:bg-[#282d3a] text-slate-300 border border-slate-700'
                      : 'bg-blue-600 hover:bg-blue-500 text-white border border-blue-500 font-bold'
                  }`}
                >
                  <span className="text-[11px] font-black">{showLeftSidebar ? '◀' : '▶'}</span>
                  {!showLeftSidebar && (
                    <span className="text-[11px] whitespace-nowrap font-bold hidden md:inline">
                      Árbol
                    </span>
                  )}
                </button>

                <div className={`w-px h-4 mx-0.5 shrink-0 ${theme === 'light' ? 'bg-slate-300' : 'bg-slate-700'}`} />
                {/* Pestaña 0: Inicio Kubrion */}
                <QtTooltip
                  title="Kubrion Inicio"
                  description="Centro de bienvenida, plantillas paramétricas de ingeniería y accesos rápidos."
                  shortcut="Ctrl+Home"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveWorkbench('start')
                    }}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-t text-xs font-bold cursor-pointer transition-colors shadow-xs ${
                      activeWorkbench === 'start'
                        ? theme === 'light'
                          ? 'bg-white border-t-2 border-t-cyan-600 text-slate-950 font-extrabold border-x border-slate-300 shadow-xs'
                          : 'bg-[#232731] border-t-2 border-t-cyan-500 text-white'
                        : theme === 'light'
                        ? 'bg-slate-100 text-slate-700 hover:text-slate-950 hover:bg-white border border-slate-300 border-b-transparent font-semibold'
                        : 'bg-[#1a1d24] text-slate-400 hover:text-white hover:bg-[#20242e] border-t-2 border-t-transparent'
                    }`}
                  >
                    <img src="/favicon.svg" alt="Kubrion" className="w-3.5 h-3.5 object-contain drop-shadow-xs" />
                    <span className="hidden sm:inline">Inicio</span>
                  </button>
                </QtTooltip>

                {/* Pestaña 1: Vista 3D Principal */}
                <QtTooltip
                  title="Vista 3D [Modelo]"
                  description="Espacio de trabajo tridimensional con kernel geométrico OpenCASCADE y renderizado acelerado WebGL."
                  shortcut="0 (Isométrica)"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (activeWorkbench === 'sketcher' || activeWorkbench === 'techdraw' || activeWorkbench === 'spreadsheet' || activeWorkbench === 'start') {
                        setActiveWorkbench('cabinet')
                      }
                    }}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-t text-xs font-bold cursor-pointer transition-colors shadow-xs ${
                      activeWorkbench !== 'sketcher' && activeWorkbench !== 'techdraw' && activeWorkbench !== 'spreadsheet' && activeWorkbench !== 'start'
                        ? theme === 'light'
                          ? 'bg-white border-t-2 border-t-blue-600 text-slate-950 font-extrabold border-x border-slate-300 shadow-xs'
                          : 'bg-[#232731] border-t-2 border-t-blue-500 text-white'
                        : theme === 'light'
                        ? 'bg-slate-100 text-slate-700 hover:text-slate-950 hover:bg-white border border-slate-300 border-b-transparent font-semibold'
                        : 'bg-[#1a1d24] text-slate-400 hover:text-slate-200 hover:bg-[#20242e] border-t-2 border-t-transparent'
                    }`}
                  >
                    <span>🧊</span>
                    <span className="whitespace-nowrap"><span className="hidden sm:inline">Vista </span>3D</span>
                  </button>
                </QtTooltip>

                {/* Pestaña 2: Croquis 2D (Sketcher) */}
                <QtTooltip
                  title="Croquis 2D [Sketcher]"
                  description="Boceto y croquizado paramétrico 2D con solver de restricciones geométricas y cotas métricas en vivo."
                  shortcut="Shift+S"
                >
                  <button
                    type="button"
                    onClick={() => {
                      const store = useDocumentStore.getState()
                      if (store.sketches.length === 0) {
                        store.createSketch('xy')
                      } else if (!store.activeSketchId) {
                        store.setActiveSketchId(store.sketches[0].id)
                      }
                      setActiveWorkbench('sketcher')
                    }}
                    className={`flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-t text-xs font-bold cursor-pointer transition-colors shadow-xs ${
                      activeWorkbench === 'sketcher'
                        ? theme === 'light'
                          ? 'bg-white border-t-2 border-t-cyan-600 text-cyan-950 font-extrabold border-x border-slate-300 shadow-xs'
                          : 'bg-[#232731] border-t-2 border-t-cyan-500 text-cyan-300'
                        : theme === 'light'
                        ? 'bg-slate-100 text-slate-700 hover:text-cyan-950 hover:bg-white border border-slate-300 border-b-transparent font-semibold'
                        : 'bg-[#1a1d24] text-slate-400 hover:text-cyan-300 hover:bg-[#20242e] border-t-2 border-t-transparent'
                    }`}
                  >
                    <span>📐</span>
                    <span className="whitespace-nowrap">Croquis<span className="hidden md:inline"> 2D</span></span>
                  </button>
                </QtTooltip>

                {/* Pestaña 3: Planos Técnicos (TechDraw) */}
                <QtTooltip
                  title="Lámina ISO [TechDraw]"
                  description="Generación de planos técnicos 2D normalizados con vistas ortogonales, cortes y acotación ISO."
                  shortcut="Shift+T"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveWorkbench('techdraw')
                    }}
                    className={`flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-t text-xs font-bold cursor-pointer transition-colors shadow-xs ${
                      activeWorkbench === 'techdraw'
                        ? theme === 'light'
                          ? 'bg-white border-t-2 border-t-emerald-600 text-emerald-950 font-extrabold border-x border-slate-300 shadow-xs'
                          : 'bg-[#232731] border-t-2 border-t-emerald-500 text-emerald-300'
                        : theme === 'light'
                        ? 'bg-slate-100 text-slate-700 hover:text-emerald-950 hover:bg-white border border-slate-300 border-b-transparent font-semibold'
                        : 'bg-[#1a1d24] text-slate-400 hover:text-emerald-300 hover:bg-[#20242e] border-t-2 border-t-transparent'
                    }`}
                  >
                    <span>📑</span>
                    <span className="whitespace-nowrap">TechDraw</span>
                  </button>
                </QtTooltip>

                {/* Pestaña 4: Hoja de Parámetros (Spreadsheet) */}
                <QtTooltip
                  title="Variables [Spreadsheet]"
                  description="Hoja de cálculo para variables globales, ecuaciones dimensionales y listas de despiece de fabricación."
                  shortcut="Shift+V"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveWorkbench('spreadsheet')
                    }}
                    className={`flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-t text-xs font-bold cursor-pointer transition-colors shadow-xs ${
                      activeWorkbench === 'spreadsheet'
                        ? theme === 'light'
                          ? 'bg-white border-t-2 border-t-amber-600 text-amber-950 font-extrabold border-x border-slate-300 shadow-xs'
                          : 'bg-[#232731] border-t-2 border-t-amber-500 text-amber-300'
                        : theme === 'light'
                        ? 'bg-slate-100 text-slate-700 hover:text-amber-950 hover:bg-white border border-slate-300 border-b-transparent font-semibold'
                        : 'bg-[#1a1d24] text-slate-400 hover:text-amber-300 hover:bg-[#20242e] border-t-2 border-t-transparent'
                    }`}
                  >
                    <span>📊</span>
                    <span className="whitespace-nowrap"><span className="hidden sm:inline">Variables</span></span>
                  </button>
                </QtTooltip>

                <div className={`flex items-center gap-1.5 ml-auto text-[11px] font-mono pr-1 shrink-0 whitespace-nowrap ${
                  theme === 'light' ? 'text-slate-700' : 'text-slate-400'
                }`}>
                  <span className="hidden 2xl:inline text-[10px] opacity-75">OpenCASCADE / WebGL</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    theme === 'light'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/50'
                  }`}>
                    ● Listo
                  </span>
                </div>
              </div>

              {/* Renderizado dinámico según el banco activo */}
              <div className="flex-1 min-h-0 w-full relative overflow-hidden flex flex-col">
                {activeWorkbench === 'start' ? (
                  <FreeCadStartPage />
                ) : activeWorkbench === 'sketcher' ? (
                  <SketcherWorkbench />
                ) : activeWorkbench === 'techdraw' ? (
                  <TechDrawWorkbench />
                ) : activeWorkbench === 'spreadsheet' ? (
                  <SpreadsheetWorkbench />
                ) : (
                  <FreeCadViewport />
                )}
              </div>
            </div>
          </div>

          {/* Consola Inferior y Barra de Estado Permanente CAD (Coordenadas, Navegación, Unidades) */}
          {!isFullScreen && <FreeCadBottomConsole />}
        </div>
      )}

      {/* Modales Operativos */}
      <AboutKubrionModal />
      <HardwareCatalogModal />
      <NestingCutMapModal />
      <KeyboardShortcutsModal />
      <MaterialTextureModal />
      <RenderOutputModal />
      <CostBudgetModal />
    </div>
  )
}
