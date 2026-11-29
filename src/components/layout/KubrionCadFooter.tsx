import { useDocumentStore } from '../../core/documentStore'

export function KubrionCadFooter() {
  const theme = useDocumentStore((s) => s.theme)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const setLandingPageActive = useDocumentStore((s) => s.setLandingPageActive)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)

  return (
    <footer className={`h-6 w-full border-t px-3 flex items-center justify-between text-[11px] font-mono select-none shrink-0 z-40 transition-colors ${
      theme === 'light'
        ? 'bg-white border-slate-200 text-slate-600'
        : 'bg-[#0a0d14] border-slate-800/90 text-slate-400'
    }`}>
      {/* Left: Branding & Core Standards */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setLandingPageActive(true)
            setActiveWorkbench('start')
          }}
          className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
            theme === 'light' ? 'text-slate-800 hover:text-blue-600' : 'text-slate-300 hover:text-cyan-300'
          }`}
          title="Regresar a la Página de Inicio / Landing"
        >
          <img src="/favicon.svg" alt="Kubrion" className="w-3.5 h-3.5 object-contain" />
          <span className="font-bold">KUBRION CAD 1.0</span>
        </button>
        <span className="text-slate-400">•</span>
        <span className="hidden sm:inline">CreativeCR Studio</span>
        <span className="text-slate-400 hidden sm:inline">•</span>
        <span className="hidden md:inline">Estándar ISO-10303 STEP AP214</span>
      </div>

      {/* Center: Quick Workbench Tag */}
      <div className="hidden lg:flex items-center gap-1.5 text-[10px]">
        <span>Entorno:</span>
        <span className={`font-semibold uppercase ${theme === 'light' ? 'text-blue-600' : 'text-cyan-300'}`}>{activeWorkbench}</span>
      </div>

      {/* Right: Engine Status & Privacy Guarantee */}
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1 text-emerald-500 font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Kernel OCC Listo</span>
        </span>
        <span className="text-slate-400">•</span>
        <span className="hidden sm:inline">Tolerancia 0.001 mm</span>
        <span className="text-slate-400 hidden sm:inline">•</span>
        <span className={`font-bold ${theme === 'light' ? 'text-blue-600' : 'text-cyan-300'}`}>100% Local & Privado</span>
      </div>
    </footer>
  )
}

