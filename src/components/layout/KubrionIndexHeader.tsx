import { useDocumentStore, WORKBENCHES } from '../../core/documentStore'

export function KubrionIndexHeader() {
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const landingPageActive = useDocumentStore((s) => s.landingPageActive)
  const setLandingPageActive = useDocumentStore((s) => s.setLandingPageActive)
  const theme = useDocumentStore((s) => s.theme)
  const toggleTheme = useDocumentStore((s) => s.toggleTheme)
  const newDocument = useDocumentStore((s) => s.newDocument)
  const createBody = useDocumentStore((s) => s.createBody)
  const createSketch = useDocumentStore((s) => s.createSketch)
  const addLog = useDocumentStore((s) => s.addLog)

  const isInicio = landingPageActive

  const handleNavTo = (tab: 'start' | '3d' | 'sketcher' | 'techdraw' | 'spreadsheet') => {
    if (tab === 'start') {
      setLandingPageActive(true)
      setActiveWorkbench('start')
    } else {
      setLandingPageActive(false)
      if (tab === '3d') {
        if (activeWorkbench === 'sketcher' || activeWorkbench === 'techdraw' || activeWorkbench === 'spreadsheet' || activeWorkbench === 'start') {
          setActiveWorkbench('cabinet')
        }
      } else if (tab === 'sketcher') {
        const store = useDocumentStore.getState()
        if (store.sketches.length === 0) {
          store.createSketch('xy')
        } else if (!store.activeSketchId) {
          store.setActiveSketchId(store.sketches[0].id)
        }
        setActiveWorkbench('sketcher')
      } else if (tab === 'techdraw') {
        setActiveWorkbench('techdraw')
      } else if (tab === 'spreadsheet') {
        setActiveWorkbench('spreadsheet')
      }
    }
  }

  const handleNewModel = () => {
    newDocument()
    createBody()
    createSketch('xy')
    setActiveWorkbench('sketcher')
    setLandingPageActive(false)
    addLog('success', 'Kubrion: Creado nuevo cuerpo paramétrico con croquis en plano XY.')
  }

  const currentWbMeta = WORKBENCHES.find((w) => w.id === activeWorkbench)

  return (
    <header className={`h-14 w-full backdrop-blur-md border-b px-3 sm:px-6 flex items-center justify-between shrink-0 z-50 shadow-md select-none transition-colors ${theme === 'light'
      ? 'bg-white/95 border-slate-200 text-slate-800'
      : 'bg-[#0d111a]/95 border-slate-800 text-slate-200'
      }`}>
      {/* 1. Left: Brand & Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => handleNavTo('start')}
          className="flex items-center gap-2.5 cursor-pointer text-left group"
          title="Ir a Inicio / Portal Web de KUBRION"
        >
          <div className={`w-8 h-8 rounded-xl p-0.5 shadow-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${theme === 'light'
            ? 'bg-gradient-to-br from-blue-600 to-indigo-600 shadow-blue-500/20'
            : 'bg-gradient-to-br from-blue-500 via-indigo-600 to-cyan-400 shadow-blue-500/30'
            }`}>
            <div className={`w-full h-full rounded-[10px] flex items-center justify-center p-1 ${theme === 'light' ? 'bg-white' : 'bg-[#0d111a]'
              }`}>
              <img src="/favicon.svg" alt="Kubrion 3D Logo" className="w-full h-full object-contain" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`text-lg font-black tracking-wider transition-colors ${theme === 'light'
                ? 'text-slate-900 group-hover:text-blue-600'
                : 'text-white group-hover:text-cyan-300'
                }`}>
                KUBRION
              </span>
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${theme === 'light'
                ? 'bg-blue-100 text-blue-700 border-blue-300'
                : 'bg-blue-500/20 text-cyan-300 border-blue-400/30'
                }`}>
                1.0
              </span>
            </div>
            <span className={`hidden md:block text-[9px] font-mono -mt-0.5 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'
              }`}>
              CAD Paramétrico 3D
            </span>
          </div>
        </button>
      </div>

      {/* 2. Center: Pestañas de Navegación Universales entre Vistas */}
      <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-1">
        {/* Pestaña: Inicio / Landing */}
        <button
          type="button"
          onClick={() => handleNavTo('start')}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${isInicio
            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/40'
            : theme === 'light'
              ? 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
            }`}
        >
          <span>🏠</span>
          <span className="hidden sm:inline">Inicio</span>
        </button>

        {/* Pestaña: Vista 3D [Modelo] */}
        <button
          type="button"
          onClick={() => handleNavTo('3d')}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${!isInicio && activeWorkbench !== 'sketcher' && activeWorkbench !== 'techdraw' && activeWorkbench !== 'spreadsheet'
            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/40'
            : theme === 'light'
              ? 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
            }`}
        >
          <span>🧊</span>
          <span><span className="hidden sm:inline">Vista </span>3D</span>
        </button>

        {/* Pestaña: Croquis 2D [Sketcher] */}
        <button
          type="button"
          onClick={() => handleNavTo('sketcher')}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${!isInicio && activeWorkbench === 'sketcher'
            ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/40'
            : theme === 'light'
              ? 'text-slate-700 hover:text-cyan-700 hover:bg-slate-100'
              : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/80'
            }`}
        >
          <span>📐</span>
          <span>Croquis<span className="hidden md:inline"> 2D</span></span>
        </button>

        {/* Pestaña: Planos 2D [TechDraw] */}
        <button
          type="button"
          onClick={() => handleNavTo('techdraw')}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${!isInicio && activeWorkbench === 'techdraw'
            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/40'
            : theme === 'light'
              ? 'text-slate-700 hover:text-emerald-700 hover:bg-slate-100'
              : 'text-slate-300 hover:text-emerald-300 hover:bg-slate-800/80'
            }`}
        >
          <span>📑</span>
          <span>Planos<span className="hidden md:inline"> 2D</span></span>
        </button>

        {/* Pestaña: Variables [Spreadsheet] */}
        <button
          type="button"
          onClick={() => handleNavTo('spreadsheet')}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${!isInicio && activeWorkbench === 'spreadsheet'
            ? 'bg-amber-600 text-white shadow-md shadow-amber-600/40'
            : theme === 'light'
              ? 'text-slate-700 hover:text-amber-700 hover:bg-slate-100'
              : 'text-slate-300 hover:text-amber-300 hover:bg-slate-800/80'
            }`}
        >
          <span>📊</span>
          <span className="hidden sm:inline">Variables</span>
        </button>
      </nav>

      {/* 3. Right: Quick Actions & Status */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border ${theme === 'light'
          ? 'bg-slate-100 border-slate-300 text-slate-800 font-semibold'
          : 'bg-slate-800/80 border-slate-700/80 text-slate-300'
          }`}>
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {isInicio ? 'Kernel OCC Listo' : `Banco: ${currentWbMeta?.name || activeWorkbench}`}
          </span>
        </div>

        {/* Botón de Sincronización de Modo Oscuro / Modo Claro */}
        <button
          type="button"
          onClick={toggleTheme}
          className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all shadow-xs ${theme === 'dark'
            ? 'bg-slate-800/90 border-slate-700 text-yellow-300 hover:bg-slate-700'
            : 'bg-amber-100/80 border-amber-300 text-amber-900 hover:bg-amber-200'
            }`}
          title={theme === 'dark' ? 'Cambiar a Modo Claro (Sincronizado Software + Landing)' : 'Cambiar a Modo Oscuro (Sincronizado Software + Landing)'}
          aria-label={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
        >
          <span className="text-sm">{theme === 'dark' ? '🌙' : '☀️'}</span>
          <span className="hidden md:inline font-mono text-[11px] font-bold">
            {theme === 'dark' ? 'Oscuro' : 'Claro'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleNewModel}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-sm"
          title="Crear Nuevo Modelo 3D"
        >
          <span>➕</span>
          <span className="hidden lg:inline">Nuevo Modelo</span>
        </button>
      </div>
    </header>
  )
}
