import { useState } from 'react'
import { useDocumentStore } from '../../core/documentStore'

export function FreeCadBottomConsole() {
  const theme = useDocumentStore((s) => s.theme)
  const bottomConsoleOpen = useDocumentStore((s) => s.bottomConsoleOpen)
  const setBottomConsoleOpen = useDocumentStore((s) => s.setBottomConsoleOpen)
  const bottomConsoleTab = useDocumentStore((s) => s.bottomConsoleTab)
  const setBottomConsoleTab = useDocumentStore((s) => s.setBottomConsoleTab)
  const logs = useDocumentStore((s) => s.logs)
  const pythonHistory = useDocumentStore((s) => s.pythonHistory)
  const executePython = useDocumentStore((s) => s.executePython)
  const addLog = useDocumentStore((s) => s.addLog)
  const navigationStyle = useDocumentStore((s) => s.navigationStyle)
  const setNavigationStyle = useDocumentStore((s) => s.setNavigationStyle)

  const [pyInput, setPyInput] = useState('')
  const [navMenuOpen, setNavMenuOpen] = useState(false)

  const handlePythonSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!pyInput.trim()) return
    executePython(pyInput)
    setPyInput('')
  }

  const handleNavStyleChange = (style: typeof navigationStyle) => {
    setNavigationStyle(style)
    setNavMenuOpen(false)
  }

  return (
    <div className={`flex flex-col w-full border-t text-xs font-mono select-none shrink-0 z-30 transition-colors ${theme === 'light' ? 'bg-[#f8fafc] border-slate-300' : 'bg-[#14171f] border-slate-800'
      }`}>
      {/* ── CONSOLA EXPANDIDA (VISTA DE INFORME Y CONSOLA DE PYTHON) ── */}
      {bottomConsoleOpen && (
        <div className={`h-44 w-full flex flex-col border-b ${theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#14171f] border-slate-800'
          }`}>
          {/* Header de la consola */}
          <div className={`flex h-7 items-center justify-between px-2 border-b ${theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-[#1b1f28] border-slate-800'
            }`}>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setBottomConsoleTab('reports')}
                className={`px-3 py-1 font-bold text-xs cursor-pointer border-b-2 transition-colors ${bottomConsoleTab === 'reports'
                    ? 'border-blue-500 text-blue-500 bg-blue-50 dark:bg-[#232731] dark:text-blue-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
              >
                📋 Vista de Informe
              </button>
              <button
                type="button"
                onClick={() => setBottomConsoleTab('python')}
                className={`px-3 py-1 font-bold text-xs cursor-pointer border-b-2 transition-colors ${bottomConsoleTab === 'python'
                    ? 'border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-[#232731] dark:text-emerald-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
              >
                🐍 Consola de Python (&gt;&gt;&gt;)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setBottomConsoleOpen(false)}
              className="text-slate-400 hover:text-white px-2 py-0.5 rounded hover:bg-slate-700 cursor-pointer text-xs"
              title="Minimizar panel inferior"
            >
              ▼ Minimizar
            </button>
          </div>

          {/* Contenido de informe o intérprete de Python */}
          <div className="flex-1 overflow-y-auto p-2 text-[11px] space-y-1">
            {bottomConsoleTab === 'reports' ? (
              logs.map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
                  <span
                    className={`font-semibold ${log.level === 'error'
                        ? 'text-red-400'
                        : log.level === 'warn'
                          ? 'text-amber-400'
                          : log.level === 'success'
                            ? 'text-emerald-400'
                            : 'text-blue-300'
                      }`}
                  >
                    {log.message}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex flex-col h-full">
                <div className="flex-1 overflow-y-auto space-y-1 mb-2">
                  {pythonHistory.map((line, idx) => (
                    <div
                      key={idx}
                      className={line.startsWith('>>>') ? 'text-emerald-300 font-bold' : 'text-slate-300'}
                    >
                      {line}
                    </div>
                  ))}
                </div>

                {/* Input de comandos Python */}
                <form onSubmit={handlePythonSubmit} className="flex items-center gap-1.5 pt-1 border-t border-slate-800">
                  <span className="text-emerald-400 font-bold">&gt;&gt;&gt;</span>
                  <input
                    type="text"
                    value={pyInput}
                    onChange={(e) => setPyInput(e.target.value)}
                    placeholder="Escriba código Python (ej. App.ActiveDocument.addObject('Part::Box','Cubo') o Part.makeBox(200,100,50))"
                    className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer text-[11px]"
                  >
                    Ejecutar
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── BARRA DE ESTADO PERMANENTE DE FREECAD (STATUS BAR - MANUAL CAP. 1.2.3.2 Y 1.2.4.2) ── */}
      <div className={`flex h-6 w-full items-center justify-between px-2 border-t text-[11px] ${theme === 'light' ? 'bg-[#f8fafc] border-slate-300 text-slate-700' : 'bg-[#181b22] border-slate-800 text-slate-400'
        }`}>
        {/* Izquierda: Toggle de Consola + Último Log */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setBottomConsoleOpen(!bottomConsoleOpen)}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded cursor-pointer ${theme === 'light' ? 'hover:bg-slate-200 text-slate-800' : 'hover:bg-slate-700 text-slate-300 hover:text-white'
              }`}
            title="Alternar Consola de Reportes y Python"
          >
            <span>{bottomConsoleOpen ? '▼' : '▲'}</span>
            <span className="font-semibold hidden sm:inline">Consola</span>
            <span className="text-emerald-500 font-mono text-[10px]">&gt;&gt;&gt;</span>
          </button>

          <span className="text-slate-400">|</span>

          {logs.length > 0 && (
            <span className={`truncate max-w-[140px] sm:max-w-[220px] md:max-w-[340px] ${theme === 'light' ? 'text-slate-800 font-medium' : 'text-slate-300'}`}>
              {logs[logs.length - 1].message}
            </span>
          )}
        </div>

        {/* Derecha: Coordenadas CAD, Selector de Modo de Navegación, Unidades, Kernel */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Coordenadas 3D canónicas del puntero */}
          <div className={`font-mono hidden lg:flex items-center gap-2 ${theme === 'light' ? 'text-slate-700' : 'text-slate-300'}`}>
            <span>x: <strong className="text-red-500 font-bold">0.00</strong> mm</span>
            <span>y: <strong className="text-emerald-600 font-bold">0.00</strong> mm</span>
            <span>z: <strong className="text-blue-600 font-bold">0.00</strong> mm</span>
          </div>

          <span className="text-slate-400">|</span>

          {/* Selector Desplegable de Estilo de Navegación del Ratón (Manual Cap. 1.2.4.2 Pág. 37) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNavMenuOpen(!navMenuOpen)}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded font-bold border cursor-pointer ${theme === 'light'
                  ? 'bg-white hover:bg-slate-100 text-blue-700 border-slate-300'
                  : 'bg-[#232731] hover:bg-[#2b303c] text-sky-400 border-slate-700/80'
                }`}
              title="Estilo de navegación con ratón (Manual Pág. 37)"
            >
              <span>🖱️ [{navigationStyle}]</span>
              <span className="text-[9px]">▼</span>
            </button>

            {navMenuOpen && (
              <div className={`absolute bottom-full right-0 mb-1 w-48 rounded-md border shadow-2xl py-1 z-50 text-[11px] ${theme === 'light'
                  ? 'bg-white border-slate-300 text-slate-800 shadow-xl'
                  : 'bg-[#1e222b] border-slate-700 text-slate-200'
                }`}>
                <div className={`px-2 py-0.5 text-[9px] uppercase font-bold border-b mb-0.5 ${theme === 'light' ? 'text-slate-500 border-slate-200' : 'text-slate-500 border-slate-700/60'
                  }`}>
                  Estilos de Navegación 3D:
                </div>
                {(['CAD', 'Blender', 'Touchpad', 'OpenCascade'] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => handleNavStyleChange(style)}
                    className={`w-full text-left px-2 py-1.5 hover:bg-blue-600 hover:text-white cursor-pointer flex items-center justify-between transition-colors ${navigationStyle === style
                        ? theme === 'light'
                          ? 'bg-blue-100 text-blue-900 font-bold'
                          : 'bg-blue-600/30 text-sky-300 font-bold'
                        : ''
                      }`}
                  >
                    <span>{style} {style === 'CAD' && '(Estándar)'}</span>
                    {navigationStyle === style && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="text-slate-600">|</span>

          {/* Unidades */}
          <span className="text-sky-400 font-bold font-mono">mm</span>

          <span className="text-slate-600">|</span>

          {/* Estado de OpenCASCADE */}
          <div className="flex items-center gap-1.5 font-bold text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="hidden sm:inline">Listo</span>
          </div>
        </div>
      </div>
    </div>
  )
}
