import { useDocumentStore } from '../../core/documentStore'

export function KeyboardShortcutsModal() {
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const theme = useDocumentStore((s) => s.theme)
  const navigationStyle = useDocumentStore((s) => s.navigationStyle)
  const setNavigationStyle = useDocumentStore((s) => s.setNavigationStyle)

  if (activeModal !== 'shortcuts') return null

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
        theme === 'light' ? 'bg-slate-100 text-slate-800' : 'bg-[#12141a] text-slate-100'
      } select-none animate-in fade-in duration-150`}
    >
      {/* ── BARRA SUPERIOR FULL PAGE ── */}
      <div
        className={`flex items-center justify-between px-6 py-3 border-b shrink-0 ${
          theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#181b24] border-slate-800'
        }`}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={closeModal}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="Volver al espacio de trabajo 3D (Escape)"
          >
            <span className="text-sm">←</span>
            <span>Volver al Modelo 3D</span>
          </button>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex items-center gap-3">
            <span className="text-2xl">⌨️</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Atajos de Teclado & Navegación del Ratón</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-600/20 text-blue-400 border border-blue-500/40 font-bold">
                  FreeCAD 1.0 & ISO Standards
                </span>
              </div>
              <p className="text-xs opacity-70">Referencia canónica de productividad para modelado 3D, ensamblajes y planos</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={closeModal}
            className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer text-sm font-bold ${
              theme === 'light' ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-slate-800 text-slate-400'
            }`}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs max-w-7xl mx-auto w-full">
        {/* SECCIÓN 1: MAPA DE RATÓN ACTIVO */}
        <div className={`p-4 rounded-xl border shadow-xs ${
          theme === 'light' ? 'bg-white border-blue-200' : 'bg-[#181b24] border-blue-900/40'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-base">🖱️</span>
              <span className="font-bold text-sm text-blue-600 dark:text-blue-400">
                Estilo de Navegación del Ratón Seleccionado: [{navigationStyle}]
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(['CAD', 'Blender', 'Touchpad'] as const).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setNavigationStyle(style)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    navigationStyle === style
                      ? 'bg-blue-600 text-white shadow-xs'
                      : theme === 'light' ? 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200' : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className={`p-3 rounded-lg border ${theme === 'light' ? 'bg-blue-50/50 border-blue-100' : 'bg-[#13151b] border-slate-800'}`}>
              <div className="font-bold text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1.5">
                <span>👆</span> Clic Izquierdo (Arrastrar)
              </div>
              <div className="opacity-80 leading-relaxed text-[11px]">
                Rotar / Orbitar alrededor del objeto 3D. Clic simple: Seleccionar piezas, paneles, caras y aristas.
              </div>
            </div>

            <div className={`p-3 rounded-lg border ${theme === 'light' ? 'bg-blue-50/50 border-blue-100' : 'bg-[#13151b] border-slate-800'}`}>
              <div className="font-bold text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1.5">
                <span>🔄</span> Rueda / Botón Central
              </div>
              <div className="opacity-80 leading-relaxed text-[11px]">
                {navigationStyle === 'Touchpad' ? 'Gesto 2 dedos: Zoom in / out' : 'Presionar y arrastrar: Rotar / Orbitar 3D. Girar rueda: Zoom progresivo.'}
              </div>
            </div>

            <div className={`p-3 rounded-lg border ${theme === 'light' ? 'bg-blue-50/50 border-blue-100' : 'bg-[#13151b] border-slate-800'}`}>
              <div className="font-bold text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1.5">
                <span>↔</span> Clic Derecho (Arrastrar)
              </div>
              <div className="opacity-80 leading-relaxed text-[11px]">
                Desplazamiento panorámico (Pan) unificado en 3D, Croquis 2D y Planos. Clic rápido: Menú contextual CAD.
              </div>
            </div>
          </div>
        </div>

        {/* SECCIÓN 2: ATAJOS DE TECLADO ORGANIZADOS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Vistas y Cámara */}
          <div className={`p-4 rounded-xl border shadow-xs ${theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'}`}>
            <h3 className="font-bold text-xs uppercase tracking-wider mb-3 text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
              <span>🎥</span> Vistas de Cámara
            </h3>
            <div className="space-y-2">
              {[
                { key: '0', desc: 'Vista Isométrica' },
                { key: '1', desc: 'Vista Frontal (XZ)' },
                { key: '2', desc: 'Vista Superior (XY)' },
                { key: '3', desc: 'Vista Lateral (YZ)' },
                { key: 'F', desc: 'Enfocar Seleccionado' },
                { key: 'F11', desc: 'Pantalla Completa' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-0.5">
                  <span className="opacity-85 text-[11px]">{item.desc}</span>
                  <kbd className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border shadow-2xs ${
                    theme === 'light' ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}>
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          {/* Espacios de Trabajo */}
          <div className={`p-4 rounded-xl border shadow-xs ${theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'}`}>
            <h3 className="font-bold text-xs uppercase tracking-wider mb-3 text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <span>📑</span> Bancos de Trabajo
            </h3>
            <div className="space-y-2">
              {[
                { key: 'Ctrl+Home', desc: 'Inicio Kubrion' },
                { key: 'Shift+S', desc: 'Croquis 2D (Sketcher)' },
                { key: 'Shift+T', desc: 'Planos (TechDraw)' },
                { key: 'Shift+V', desc: 'Hoja Variables (Spreadsheet)' },
                { key: 'Ctrl+B', desc: 'Panel Lateral (Árbol)' },
                { key: 'Ctrl+M', desc: 'Melaminas & Texturas' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-0.5">
                  <span className="opacity-85 text-[11px]">{item.desc}</span>
                  <kbd className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border shadow-2xs ${
                    theme === 'light' ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}>
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          {/* Operaciones de Modelado */}
          <div className={`p-4 rounded-xl border shadow-xs ${theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'}`}>
            <h3 className="font-bold text-xs uppercase tracking-wider mb-3 text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <span>⚙️</span> Operaciones 3D
            </h3>
            <div className="space-y-2">
              {[
                { key: 'Espacio', desc: 'Mostrar / Ocultar' },
                { key: 'Supr / Del', desc: 'Eliminar objeto' },
                { key: 'F2', desc: 'Renombrar objeto' },
                { key: 'W', desc: 'Gizmo Mover XYZ' },
                { key: 'E', desc: 'Gizmo Rotar XYZ' },
                { key: 'Ctrl+Z', desc: 'Deshacer operación' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-0.5">
                  <span className="opacity-85 text-[11px]">{item.desc}</span>
                  <kbd className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border shadow-2xs ${
                    theme === 'light' ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}>
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          {/* Mecánica de Precisión */}
          <div className={`p-4 rounded-xl border shadow-xs ${theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'}`}>
            <h3 className="font-bold text-xs uppercase tracking-wider mb-3 text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
              <span>🔩</span> Mecánica Avanzada
            </h3>
            <div className="space-y-2">
              {[
                { key: 'Shift+L', desc: 'Patrón Lineal' },
                { key: 'Shift+A', desc: 'Patrón Polar Circular' },
                { key: 'Shift+D', desc: 'Plano Datum Auxiliar' },
                { key: 'Shift+P', desc: 'Barrido Tubular 3D' },
                { key: 'Shift+M', desc: 'Simetría Espejo' },
                { key: 'Alt+P', desc: 'Presupuestador BOM' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-0.5">
                  <span className="opacity-85 text-[11px]">{item.desc}</span>
                  <kbd className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border shadow-2xs ${
                    theme === 'light' ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}>
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={`flex items-center justify-between px-6 py-2.5 border-t text-xs shrink-0 ${
        theme === 'light' ? 'bg-white border-slate-200 text-slate-600' : 'bg-[#14171f] border-slate-800 text-slate-400'
      }`}>
        <div className="flex items-center gap-3">
          <span>💡 Sugerencia: Puedes alternar el estilo de navegación en cualquier momento desde la barra inferior o con F1.</span>
        </div>
        <button
          type="button"
          onClick={closeModal}
          className="px-5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold cursor-pointer shadow-xs transition-colors"
        >
          Volver al Modelo 3D
        </button>
      </div>
    </div>
  )
}

