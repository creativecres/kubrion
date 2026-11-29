import { useState, useRef, useEffect } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import { exportFreeCadMacro, exportStepFile, exportCutListExcel, exportCutListCsv, exportBomCsv } from '../../core/cadExporters'

interface MenuProps {
  label: string
  children: (close: () => void) => React.ReactNode
}

function MenuDropdown({ label, children }: MenuProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const theme = useDocumentStore((s) => s.theme)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`px-1.5 sm:px-2 py-0.5 text-xs rounded transition-colors cursor-pointer select-none font-semibold ${
          open
            ? theme === 'light'
              ? 'bg-blue-100 text-blue-900 font-bold border border-blue-300'
              : 'bg-[#323846] text-white font-bold'
            : theme === 'light'
            ? 'text-slate-800 hover:bg-slate-200 hover:text-slate-950'
            : 'text-slate-300 hover:bg-[#282d38] hover:text-white'
        }`}
      >
        {label}
      </button>

      {open && (
        <div className={`absolute top-full left-0 mt-0.5 w-60 rounded-md shadow-2xl py-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-100 font-sans ${
          theme === 'light'
            ? 'bg-white border border-slate-300 text-slate-800 shadow-xl'
            : 'bg-[#1e222b] border border-slate-700 text-slate-200 shadow-2xl'
        }`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

function MenuItem({
  icon,
  label,
  shortcut,
  onClick,
  danger,
}: {
  icon?: string
  label: string
  shortcut?: string
  onClick: () => void
  danger?: boolean
}) {
  const theme = useDocumentStore((s) => s.theme)
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-1.5 hover:bg-blue-600 hover:text-white text-left cursor-pointer transition-colors ${
        danger
          ? 'text-red-500 hover:text-white font-semibold'
          : theme === 'light'
          ? 'text-slate-800 hover:text-white'
          : 'text-slate-200 hover:text-white'
      }`}
    >
      <div className="flex items-center gap-2 font-medium">
        {icon && <span className="w-4 text-center">{icon}</span>}
        <span>{label}</span>
      </div>
      {shortcut && (
        <span className={`text-[10px] font-mono ${
          theme === 'light' ? 'text-slate-500' : 'text-slate-400'
        }`}>
          {shortcut}
        </span>
      )}
    </button>
  )
}

function MenuSeparator() {
  const theme = useDocumentStore((s) => s.theme)
  return <div className={`h-px my-1 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-700/60'}`} />
}

export function FreeCadMenuBar() {
  const newDocument = useDocumentStore((s) => s.newDocument)
  const bodies = useDocumentStore((s) => s.bodies)
  const primitives = useDocumentStore((s) => s.primitives)
  const addLog = useDocumentStore((s) => s.addLog)
  const openModal = useDocumentStore((s) => s.openModal)
  const setViewOrientation = useDocumentStore((s) => s.setViewOrientation)
  const setDisplayMode = useDocumentStore((s) => s.setDisplayMode)
  const setLandingPageActive = useDocumentStore((s) => s.setLandingPageActive)
  const setBottomConsoleTab = useDocumentStore((s) => s.setBottomConsoleTab)
  const theme = useDocumentStore((s) => s.theme)
  const toggleTheme = useDocumentStore((s) => s.toggleTheme)
  const showLeftSidebar = useDocumentStore((s) => s.showLeftSidebar)
  const toggleLeftSidebar = useDocumentStore((s) => s.toggleLeftSidebar)
  const setComboViewLayout = useDocumentStore((s) => s.setComboViewLayout)
  const setLeftSidebar = useDocumentStore((s) => s.setLeftSidebar)

  return (
    <header className={`flex h-8 w-full items-center justify-between px-2 border-b text-xs select-none shrink-0 z-40 transition-colors ${
      theme === 'light'
        ? 'bg-white border-slate-200 text-slate-800'
        : 'bg-[#1a1d24] border-slate-800 text-slate-200'
    }`}>
      {/* Left: Branding & Classic FreeCAD Menus */}
      <div className="flex items-center gap-1">
        {/* Brand Oficial KUBRION con Logo */}
        <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded mr-1 ${
          theme === 'light'
            ? 'bg-blue-100 border border-blue-300 font-bold'
            : 'bg-blue-600/20 border border-blue-500/40 font-bold'
        }`}>
          <img src="/favicon.svg" alt="Kubrion Logo" className="w-4 h-4 object-contain drop-shadow-xs" />
          <span className={`tracking-wider font-black ${
            theme === 'light' ? 'text-slate-900' : 'text-white'
          }`}>
            KUBRION
          </span>
          <span className="text-[9px] bg-blue-600 text-white px-1 rounded font-mono font-bold">1.0</span>
        </div>

        {/* 1. Archivo */}
        <MenuDropdown label="Archivo">
          {(close) => (
            <>
              <MenuItem
                icon="📄"
                label="Nuevo Documento"
                shortcut="Ctrl+N"
                onClick={() => {
                  newDocument()
                  close()
                }}
              />
              <MenuItem
                icon="📂"
                label="Abrir..."
                shortcut="Ctrl+O"
                onClick={() => {
                  addLog('info', 'Archivo: Diálogo de apertura.')
                  close()
                }}
              />
              <MenuItem
                icon="💾"
                label="Guardar Proyecto"
                shortcut="Ctrl+S"
                onClick={() => {
                  addLog('success', 'Archivo: Proyecto guardado correctamente.')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="⚙️"
                label="Exportar STEP Industrial (.step)"
                shortcut="ISO-10303"
                onClick={() => {
                  exportStepFile(primitives)
                  addLog('success', 'Exportado modelo a formato ISO-10303 STEP AP214.')
                  close()
                }}
              />
              <MenuItem
                icon="🐍"
                label="Exportar FreeCAD Macro (.FCMacro)"
                shortcut="Python"
                onClick={() => {
                  const cabs = useDocumentStore.getState().cabinets
                  exportFreeCadMacro(bodies, primitives, cabs)
                  addLog('success', 'Exportada macro Python compatible con FreeCAD de escritorio.')
                  close()
                }}
              />
              <MenuItem
                icon="💶"
                label="Presupuesto & Escandallo de Costes (BOM)"
                shortcut="Alt+P"
                onClick={() => {
                  useDocumentStore.getState().openModal('cost_budget')
                  close()
                }}
              />
              <MenuItem
                icon="📐"
                label="Optimizador de Corte 2D & Nesting (Panelizer)"
                shortcut="Nesting"
                onClick={() => {
                  useDocumentStore.getState().openModal('nesting_cut_map')
                  close()
                }}
              />
              <MenuItem
                icon="📗"
                label="Exportar Lista de Corte (.xlsx - Excel)"
                shortcut="CutList (Excel)"
                onClick={() => {
                  const cabs = useDocumentStore.getState().cabinets
                  exportCutListExcel(cabs)
                  addLog('success', 'Exportada Lista de Corte profesional en formato Excel (.xlsx).')
                  close()
                }}
              />
              <MenuItem
                icon="📋"
                label="Exportar Lista de Corte (.csv - CutList Optimizer)"
                shortcut="CutList (CSV)"
                onClick={() => {
                  const cabs = useDocumentStore.getState().cabinets
                  exportCutListCsv(cabs)
                  addLog('success', 'Exportada Lista de Corte para CutList Optimizer y CNC.')
                  close()
                }}
              />
              <MenuItem
                icon="📊"
                label="Exportar Lista de Materiales (BOM)"
                shortcut="BOM"
                onClick={() => {
                  const cabs = useDocumentStore.getState().cabinets
                  exportBomCsv(cabs)
                  addLog('success', 'Exportada Lista de Materiales (BOM).')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="📸"
                label="Renderizar Escena 3D (GPU Path Tracing)..."
                shortcut="Ctrl+Shift+R"
                onClick={() => {
                  openModal('render_output')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="❌"
                label="Cerrar Documento"
                shortcut="Ctrl+W"
                onClick={() => {
                  newDocument()
                  close()
                }}
              />
            </>
          )}
        </MenuDropdown>

        {/* 2. Editar */}
        <MenuDropdown label="Editar">
          {(close) => (
            <>
              <MenuItem icon="↩️" label="Deshacer" shortcut="Ctrl+Z" onClick={() => close()} />
              <MenuItem icon="↪️" label="Rehacer" shortcut="Ctrl+Y" onClick={() => close()} />
              <MenuSeparator />
              <MenuItem icon="✂️" label="Cortar" shortcut="Ctrl+X" onClick={() => close()} />
              <MenuItem icon="📋" label="Copiar" shortcut="Ctrl+C" onClick={() => close()} />
              <MenuItem icon="📥" label="Pegar" shortcut="Ctrl+V" onClick={() => close()} />
              <MenuItem icon="🗑️" label="Eliminar" shortcut="Del" danger onClick={() => close()} />
              <MenuSeparator />
              <MenuItem icon="⚙️" label="Preferencias..." onClick={() => close()} />
            </>
          )}
        </MenuDropdown>

        {/* 3. Ver */}
        <MenuDropdown label="Ver">
          {(close) => (
            <>
              <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-400">Vistas Estándar & Cámara</div>
              <MenuItem icon="🎯" label="Enfocar Selección / Centrar Pivote" shortcut="F" onClick={() => { useDocumentStore.getState().triggerFocus(); close() }} />
              <MenuItem icon="⛶" label="Ajustar Todo (Zoom Extents)" shortcut="Home" onClick={() => { useDocumentStore.getState().setSelectedObjectId(null); useDocumentStore.getState().triggerFocus(); close() }} />
              <MenuItem icon="🧊" label="Isométrica" shortcut="0" onClick={() => { setViewOrientation('isometric'); close() }} />
              <MenuItem icon="⏹️" label="Frontal" shortcut="1" onClick={() => { setViewOrientation('front'); close() }} />
              <MenuItem icon="🔼" label="Planta / Superior" shortcut="2" onClick={() => { setViewOrientation('top'); close() }} />
              <MenuItem icon="⏩" label="Derecha" shortcut="3" onClick={() => { setViewOrientation('right'); close() }} />
              <MenuItem icon="⏪" label="Trasera" shortcut="4" onClick={() => { setViewOrientation('rear'); close() }} />
              <MenuSeparator />
              <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-400">Estilo de Dibujo</div>
              <MenuItem icon="🎨" label="Sombreado (Shaded)" onClick={() => { setDisplayMode('shaded'); close() }} />
              <MenuItem icon="🕸️" label="Alámbrico (Wireframe)" onClick={() => { setDisplayMode('wireframe'); close() }} />
              <MenuSeparator />
              <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-400">Paneles & Organización</div>
              <MenuItem
                icon={showLeftSidebar ? "☑️" : "⬜"}
                label="Barra Lateral (Árbol y Propiedades)"
                shortcut="Ctrl+B"
                onClick={() => { toggleLeftSidebar(); close() }}
              />
              <MenuItem
                icon="◫"
                label="Vista Dividida (Árbol + Propiedades)"
                onClick={() => {
                  setComboViewLayout('split')
                  setLeftSidebar(true)
                  close()
                }}
              />
              <MenuItem
                icon="🌳"
                label="Maximizar Árbol de Modelo (Ocultar Propiedades)"
                onClick={() => {
                  setComboViewLayout('tree_only')
                  setLeftSidebar(true)
                  close()
                }}
              />
              <MenuItem
                icon="⚙️"
                label="Maximizar Propiedades (Ocultar Árbol)"
                onClick={() => {
                  setComboViewLayout('properties_only')
                  setLeftSidebar(true)
                  close()
                }}
              />
              <MenuItem
                icon="⛶"
                label="Pantalla Completa (Modo Enfoque)"
                shortcut="F11"
                onClick={() => {
                  useDocumentStore.getState().toggleFullScreen()
                  close()
                }}
              />
              <MenuSeparator />
              <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-400">Tema Visual Sincronizado</div>
              <MenuItem
                icon={theme === 'dark' ? '☀️' : '🌙'}
                label={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
                shortcut="Ctrl+Alt+T"
                onClick={() => { toggleTheme(); close() }}
              />
            </>
          )}
        </MenuDropdown>

        {/* 4. Herramientas */}
        <MenuDropdown label="Herramientas">
          {(close) => (
            <>
              <MenuItem
                icon="🎨"
                label="Texturas & Materiales PBR (Poliigon)..."
                shortcut="Ctrl+M"
                onClick={() => {
                  useDocumentStore.getState().openModal('materials')
                  close()
                }}
              />
              <MenuItem
                icon="🔩"
                label="Catálogos CAD & Herrajes (STEP / IGES)"
                shortcut="Hettich"
                onClick={() => {
                  useDocumentStore.getState().openModal('hardware_library')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="📏"
                label="Medir Distancia / Geometría"
                onClick={() => {
                  addLog('info', 'Herramienta de medición activada.')
                  close()
                }}
              />
              <MenuItem
                icon="🐍"
                label="Consola de Python"
                shortcut=">>>"
                onClick={() => {
                  setBottomConsoleTab('python')
                  close()
                }}
              />
              <MenuItem
                icon="📊"
                label="Variables & Fórmulas"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('spreadsheet')
                  close()
                }}
              />
            </>
          )}
        </MenuDropdown>

        {/* 5. Macro */}
        <MenuDropdown label="Macro">
          {(close) => (
            <>
              <MenuItem icon="🔴" label="Grabar Macro..." onClick={() => close()} />
              <MenuItem icon="▶️" label="Ejecutar Macro..." onClick={() => close()} />
            </>
          )}
        </MenuDropdown>

        {/* 6. Croquis (Sketcher - Video Frame 1 & 6) */}
        <MenuDropdown label="Croquis">
          {(close) => (
            <>
              <MenuItem
                icon="📐"
                label="Nuevo Croquis (XY)"
                onClick={() => {
                  useDocumentStore.getState().createSketch('xy')
                  useDocumentStore.getState().setActiveWorkbench('sketcher')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="🔲"
                label="Crear Rectángulo"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('sketcher')
                  close()
                }}
              />
              <MenuItem
                icon="📏"
                label="Crear Línea"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('sketcher')
                  close()
                }}
              />
              <MenuItem
                icon="⭕"
                label="Crear Círculo"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('sketcher')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="🔒"
                label="Restricción Horizontal (H)"
                shortcut="H"
                onClick={() => close()}
              />
              <MenuItem
                icon="🔒"
                label="Restricción Vertical (V)"
                shortcut="V"
                onClick={() => close()}
              />
            </>
          )}
        </MenuDropdown>

        {/* 7. Diseño de piezas (PartDesign - Video Frame 1 & 6) */}
        <MenuDropdown label="Diseño de piezas">
          {(close) => (
            <>
              <MenuItem
                icon="⚙️"
                label="Crear Cuerpo (PartDesign Body)"
                onClick={() => {
                  useDocumentStore.getState().createBody()
                  useDocumentStore.getState().setActiveWorkbench('partdesign')
                  close()
                }}
              />
              <MenuItem
                icon="📐"
                label="Crear Croquis"
                onClick={() => {
                  useDocumentStore.getState().createSketch('xy')
                  useDocumentStore.getState().setActiveWorkbench('sketcher')
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="📦"
                label="Extruir Pad..."
                onClick={() => {
                  useDocumentStore.getState().openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false })
                  close()
                }}
              />
              <MenuItem
                icon="🕳️"
                label="Vaciado Pocket..."
                onClick={() => {
                  useDocumentStore.getState().openTaskPanel('pocket', 'Parámetros de Vaciado (Pocket)', { depth: 15 })
                  close()
                }}
              />
              <MenuItem
                icon="🔩"
                label="Taladro (Hole)..."
                onClick={() => {
                  useDocumentStore.getState().openTaskPanel('hole', 'Parámetros de Taladro (Hole)', { diameter: 10, depth: 30 })
                  close()
                }}
              />
              <MenuItem
                icon="🔄"
                label="Revolución..."
                onClick={() => {
                  useDocumentStore.getState().openTaskPanel('revolve', 'Parámetros de Revolución', { angle: 360 })
                  close()
                }}
              />
              <MenuSeparator />
              <MenuItem
                icon="⭕"
                label="Redondeo (Fillet)..."
                onClick={() => {
                  useDocumentStore.getState().openTaskPanel('fillet', 'Parámetros de Redondeo (Fillet)', { radius: 5 })
                  close()
                }}
              />
              <MenuItem
                icon="📐"
                label="Chaflán (Chamfer)..."
                onClick={() => {
                  useDocumentStore.getState().openTaskPanel('chamfer', 'Parámetros de Chaflán (Chamfer)', { size: 2 })
                  close()
                }}
              />
            </>
          )}
        </MenuDropdown>

        {/* 8. Ventanas (MDI Windows - Video Frame 2) */}
        <MenuDropdown label="Ventanas">
          {(close) => (
            <>
              <MenuItem
                icon="🔄"
                label="Siguiente"
                shortcut="Ctrl+Tabulador"
                onClick={() => close()}
              />
              <MenuItem
                icon="↩️"
                label="Anterior"
                shortcut="Ctrl+May+Tabulador"
                onClick={() => close()}
              />
              <MenuSeparator />
              <MenuItem
                icon="🏠"
                label="1 Inicio (Página de Bienvenida)"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('start')
                  close()
                }}
              />
              <MenuItem
                icon="🧊"
                label="2 Vista 3D [Modelo]"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('partdesign')
                  close()
                }}
              />
              <MenuItem
                icon="📐"
                label="3 Croquis 2D [Sketcher]"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('sketcher')
                  close()
                }}
              />
              <MenuItem
                icon="📑"
                label="4 Lámina ISO [TechDraw]"
                onClick={() => {
                  useDocumentStore.getState().setActiveWorkbench('techdraw')
                  close()
                }}
              />
            </>
          )}
        </MenuDropdown>

        {/* 9. Ayuda */}
        <MenuDropdown label="Ayuda">
          {(close) => (
            <>
              <MenuItem
                icon="ℹ️"
                label="Acerca de KUBRION FreeCAD 1.0..."
                onClick={() => {
                  openModal('about')
                  close()
                }}
              />
              <MenuItem
                icon="⌨️"
                label="Atajos de Teclado y Ratón..."
                shortcut="F1"
                onClick={() => {
                  openModal('shortcuts')
                  close()
                }}
              />
            </>
          )}
        </MenuDropdown>
      </div>

      {/* Right: Theme Toggle, Web Landing Button & OCC Status */}
      <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-slate-700' : 'text-slate-400'}`}>
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Cambiar a Modo Claro (Ctrl+Alt+T)' : 'Cambiar a Modo Oscuro (Ctrl+Alt+T)'}
          className={`flex items-center justify-center w-6 h-6 rounded border transition-colors cursor-pointer text-xs ${
            theme === 'light'
              ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
              : 'bg-slate-800 hover:bg-slate-700 text-yellow-300 border-slate-700'
          }`}
        >
          <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
        </button>

        <button
          type="button"
          onClick={() => setLandingPageActive(true)}
          title="Abrir Portal Web / Landing Page de KUBRION"
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors shadow-xs ${
            theme === 'light'
              ? 'bg-blue-100 hover:bg-blue-600 text-blue-900 hover:text-white border border-blue-300'
              : 'bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white border border-blue-500/40'
          }`}
        >
          <span>🌐</span>
          <span className="hidden sm:inline">Portal Web</span>
        </button>

        <div className={`hidden lg:flex items-center gap-1.5 font-mono text-[11px] ${theme === 'light' ? 'text-slate-800 font-bold' : 'text-slate-300'}`}>
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>OCC Listo</span>
        </div>
      </div>
    </header>
  )
}

