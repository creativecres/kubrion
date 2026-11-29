import { useDocumentStore } from '../../core/documentStore'
import type { WorkbenchId } from '../../types/cad'

export function FreeCadStartPage() {
  const theme = useDocumentStore((s) => s.theme)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const setLandingPageActive = useDocumentStore((s) => s.setLandingPageActive)
  const newDocument = useDocumentStore((s) => s.newDocument)
  const createBody = useDocumentStore((s) => s.createBody)
  const createSketch = useDocumentStore((s) => s.createSketch)
  const addPrimitive = useDocumentStore((s) => s.addPrimitive)
  const addCabinet = useDocumentStore((s) => s.addCabinet)
  const addLog = useDocumentStore((s) => s.addLog)

  const handleCreateParametricBody = () => {
    newDocument()
    createBody()
    createSketch('xy')
    setActiveWorkbench('sketcher')
    addLog('success', 'Kubrion: Creado nuevo cuerpo paramétrico con croquis en plano XY.')
  }

  const handleCreateAssembly = () => {
    newDocument()
    createBody('Soporte_Base')
    setActiveWorkbench('assembly')
    addLog('info', 'Kubrion Assembly: Iniciado entorno de ensamblaje mecánico.')
  }

  const handleCreateDraft2D = () => {
    newDocument()
    setActiveWorkbench('techdraw')
    addLog('info', 'Kubrion TechDraw: Abierto entorno de planos técnicos 2D normalizados.')
  }

  const handleCreateBim = () => {
    newDocument()
    setActiveWorkbench('cabinet')
    addCabinet('base', 600)
    addLog('info', 'Kubrion Cabinet: Iniciado proyecto de mobiliario y carpintería paramétrica.')
  }

  const handleCreateCam = () => {
    newDocument()
    createBody('Pieza_Mecanizado')
    setActiveWorkbench('cam')
    addLog('info', 'Kubrion CAM: Entorno de trayectorias CNC y código G preparado.')
  }

  const handleCreateMesh = () => {
    newDocument()
    setActiveWorkbench('mesh')
    addLog('info', 'Kubrion Mesh: Preparación de mallas 3D para impresión FDM/SLA.')
  }

  const handleCreateEmpty = () => {
    newDocument()
    setActiveWorkbench('partdesign')
    addLog('info', 'Kubrion: Documento limpio preparado para modelado.')
  }

  return (
    <div className={`w-full h-full overflow-y-auto p-6 select-none font-sans transition-colors ${
      theme === 'light' ? 'bg-[#f8fafc] text-slate-900' : 'bg-[#141720] text-slate-100'
    }`}>
      <div className="max-w-5xl mx-auto flex flex-col gap-8 pb-12">
        {/* ── CABECERA PRINCIPAL CON BRANDING OFICIAL DE KUBRION ── */}
        <div className={`relative overflow-hidden rounded-xl border p-6 shadow-xl ${
          theme === 'light'
            ? 'bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-cyan-50/80 border-blue-200'
            : 'bg-gradient-to-r from-[#181d28] via-[#1a2233] to-[#121622] border-blue-500/30 shadow-2xl'
        }`}>
          <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Emblema / Logotipo 3D Oficial de Kubrion */}
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-cyan-500 p-0.5 shadow-lg shadow-blue-500/30 flex items-center justify-center shrink-0">
                <div className="w-full h-full bg-[#131722] rounded-[10px] flex items-center justify-center p-1.5">
                  <img src="/favicon.svg" alt="Kubrion 3D Emblem" className="w-full h-full object-contain drop-shadow-md" />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-sans">
                    KUBRION <span className="text-cyan-400">CAD Engine</span>
                  </h1>
                  <span className="text-[10px] font-mono font-bold bg-blue-600/30 border border-blue-400/50 text-cyan-300 px-2 py-0.5 rounded-full">
                    v1.0.4 Release
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  Suite completa de ingeniería CAD/CAM, modelado sólido paramétrico y planos técnicos 2D. 
                  Arquitectura 100% interoperable con el estándar <strong>FreeCAD 1.0 & OpenCASCADE</strong>.
                </p>
              </div>
            </div>

            {/* Acciones Rápidas del Banner */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLandingPageActive(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs cursor-pointer transition-colors shadow-sm"
                title="Abrir la Landing Page y Portal Oficial de KUBRION"
              >
                <span>🌐</span>
                <span>Portal Web / Landing</span>
              </button>

              <button
                type="button"
                onClick={handleCreateParametricBody}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-blue-600/30 transition-all hover:scale-105"
              >
                <span>➕</span>
                <span>Nuevo Modelo 3D</span>
              </button>
            </div>
          </div>

          {/* Selector Rápido de Configuración Inicial (Idiomas, Unidades y Navegación) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-4 border-t border-slate-700/60 text-xs">
            <div className="bg-[#11141c]/90 px-3 py-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block mb-1">Idioma del Sistema</span>
              <div className="flex items-center justify-between text-slate-200 font-semibold">
                <span>🇪🇸 Español (Predeterminado)</span>
                <span className="text-emerald-400 text-[10px]">● Activo</span>
              </div>
            </div>

            <div className="bg-[#11141c]/90 px-3 py-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block mb-1">Sistema de Unidades</span>
              <div className="flex items-center justify-between text-slate-200 font-mono font-bold">
                <span className="text-cyan-300">Estándar ISO (mm, kg, s, °)</span>
                <span className="text-slate-400 text-[10px]">Precisión 0.01</span>
              </div>
            </div>

            <div className="bg-[#11141c]/90 px-3 py-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block mb-1">Navegación Ratón 3D</span>
              <div className="flex items-center justify-between text-slate-200 font-semibold">
                <span className="text-sky-300">Estilo CAD (Botón Central / Shift)</span>
                <span className="text-slate-400 text-[10px]">FreeCAD / OpenCASCADE</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── MAPA VISUAL DEL FLUJO DE TRABAJO PARAMÉTRICO DE KUBRION ── */}
        <div className="bg-[#171b24] border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs uppercase font-extrabold tracking-wider text-slate-400 font-mono">
              Flujo de Trabajo Paramétrico Integrado (De la Idea a la Fabricación):
            </h2>
            <span className="text-[11px] text-slate-500 font-mono">FreeCAD Workflows 1.0</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-[#1e2330] p-2.5 rounded-lg border border-slate-700/70 flex flex-col items-center">
              <span className="text-lg mb-1">📐</span>
              <strong className="text-cyan-300">1. Croquis 2D</strong>
              <p className="text-[10px] text-slate-400 mt-0.5">Boceto acotado con restricciones métricas</p>
            </div>
            <div className="bg-[#1e2330] p-2.5 rounded-lg border border-slate-700/70 flex flex-col items-center">
              <span className="text-lg mb-1">⚙️</span>
              <strong className="text-blue-300">2. PartDesign</strong>
              <p className="text-[10px] text-slate-400 mt-0.5">Extrusión (Pad), vaciado y redondeos 3D</p>
            </div>
            <div className="bg-[#1e2330] p-2.5 rounded-lg border border-slate-700/70 flex flex-col items-center">
              <span className="text-lg mb-1">📑</span>
              <strong className="text-emerald-300">3. TechDraw</strong>
              <p className="text-[10px] text-slate-400 mt-0.5">Planos técnicos ISO normalizados</p>
            </div>
            <div className="bg-[#1e2330] p-2.5 rounded-lg border border-slate-700/70 flex flex-col items-center">
              <span className="text-lg mb-1">🛠️</span>
              <strong className="text-amber-300">4. CAM & Fabricación</strong>
              <p className="text-[10px] text-slate-400 mt-0.5">Código G CNC, STL e impresión 3D</p>
            </div>
          </div>
        </div>

        {/* ── SECCIÓN 1: PLANTILLAS DE NUEVO ARCHIVO POR BANCO ── */}
        <div>
          <h2 className="text-base font-bold text-slate-100 mb-3 flex items-center gap-2">
            <span>📄</span>
            <span>Comenzar Nuevo Proyecto por Especialidad</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {/* 1. PartDesign */}
            <button
              type="button"
              onClick={handleCreateParametricBody}
              className="flex items-start gap-3 p-3.5 bg-[#1a1e27] hover:bg-[#222733] border border-slate-700/80 hover:border-blue-500 rounded-lg text-left cursor-pointer transition-all shadow-md group"
            >
              <div className="w-10 h-10 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center shrink-0 text-xl group-hover:scale-105 transition-transform">
                <img src="/freecad-icons/PartDesign_Body.svg" alt="" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-blue-400">Pieza Paramétrica (PartDesign)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Crea un sólido a partir de un boceto 2D mediante operaciones de extrusión y cajeado.
                </p>
              </div>
            </button>

            {/* 2. Ensamblaje */}
            <button
              type="button"
              onClick={handleCreateAssembly}
              className="flex items-start gap-3 p-3.5 bg-[#1a1e27] hover:bg-[#222733] border border-slate-700/80 hover:border-blue-500 rounded-lg text-left cursor-pointer transition-all shadow-md group"
            >
              <div className="w-10 h-10 rounded-lg bg-amber-600/20 border border-amber-500/40 flex items-center justify-center shrink-0 text-xl group-hover:scale-105 transition-transform">
                <img src="/freecad-icons/Assembly_CreateJointFixed.svg" alt="" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-amber-400">Ensamblaje Mecánico (Assembly)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Acoplamiento multicuerpo con juntas fijas, de revolución y deslizantes cinemáticas.
                </p>
              </div>
            </button>

            {/* 3. TechDraw */}
            <button
              type="button"
              onClick={handleCreateDraft2D}
              className="flex items-start gap-3 p-3.5 bg-[#1a1e27] hover:bg-[#222733] border border-slate-700/80 hover:border-blue-500 rounded-lg text-left cursor-pointer transition-all shadow-md group"
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center shrink-0 text-xl group-hover:scale-105 transition-transform">
                <img src="/freecad-icons/TechDraw_PageDefault.svg" alt="" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-emerald-400">Plano de Fabricación (TechDraw)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Generación de planos técnicos ISO normalizados con cotas milimétricas para taller.
                </p>
              </div>
            </button>

            {/* 4. Carpintería / Gabinetes */}
            <button
              type="button"
              onClick={handleCreateBim}
              className="flex items-start gap-3 p-3.5 bg-[#1a1e27] hover:bg-[#222733] border border-slate-700/80 hover:border-blue-500 rounded-lg text-left cursor-pointer transition-all shadow-md group"
            >
              <div className="w-10 h-10 rounded-lg bg-orange-600/20 border border-orange-500/40 flex items-center justify-center shrink-0 text-xl group-hover:scale-105 transition-transform">
                <span>🗄️</span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-orange-400">Carpintería & Gabinetes</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Módulos de cocina paramétricos con despiece automático y listas de corte (Cut List).
                </p>
              </div>
            </button>

            {/* 5. Mecanizado CAM */}
            <button
              type="button"
              onClick={handleCreateCam}
              className="flex items-start gap-3 p-3.5 bg-[#1a1e27] hover:bg-[#222733] border border-slate-700/80 hover:border-blue-500 rounded-lg text-left cursor-pointer transition-all shadow-md group"
            >
              <div className="w-10 h-10 rounded-lg bg-red-600/20 border border-red-500/40 flex items-center justify-center shrink-0 text-xl group-hover:scale-105 transition-transform">
                <img src="/freecad-icons/CAM_Job.svg" alt="" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-red-400">Mecanizado CNC (CAM / Path)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Generación de trayectorias de fresado, cajeado 3D y código G para máquinas CNC.
                </p>
              </div>
            </button>

            {/* 6. Mallas 3D & Impresión */}
            <button
              type="button"
              onClick={handleCreateMesh}
              className="flex items-start gap-3 p-3.5 bg-[#1a1e27] hover:bg-[#222733] border border-slate-700/80 hover:border-blue-500 rounded-lg text-left cursor-pointer transition-all shadow-md group"
            >
              <div className="w-10 h-10 rounded-lg bg-purple-600/20 border border-purple-500/40 flex items-center justify-center shrink-0 text-xl group-hover:scale-105 transition-transform">
                <img src="/freecad-icons/MeshWorkbench.svg" alt="" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-purple-400">Impresión 3D & Mallas (Mesh)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Triangulación, reparación de aristas y exportación STL limpia para laminadores.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* ── SECCIÓN 2: EJEMPLOS CANÓNICOS TOTALMENTE CARGABLES ── */}
        <div>
          <h2 className="text-base font-bold text-slate-100 mb-3 flex items-center gap-2">
            <span>📦</span>
            <span>Archivos y Ejemplos Canónicos de Kubrion</span>
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {[
              { name: 'Pieza_PartDesign.FCStd', size: '49.3 kB', type: 'partdesign', icon: '⚙️' },
              { name: 'Cocina_Base_600.FCStd', size: '120.4 kB', type: 'cabinet', icon: '🗄️' },
              { name: 'Mecanismo_Assembly.FCStd', size: '173.6 kB', type: 'assembly', icon: '🚜' },
              { name: 'Plano_ISO_A4.FCStd', size: '35.0 kB', type: 'techdraw', icon: '📑' },
              { name: 'Parametros_Globales.FCStd', size: '18.2 kB', type: 'spreadsheet', icon: '📊' },
              { name: 'Mesa_Primitivas_CSG.FCStd', size: '42.1 kB', type: 'part', icon: '🧊' },
            ].map((ex) => (
              <div
                key={ex.name}
                onClick={() => {
                  newDocument()
                  setActiveWorkbench(ex.type as WorkbenchId)
                  if (ex.type === 'part') addPrimitive('box')
                  if (ex.type === 'cabinet') addCabinet('base', 600)
                  addLog('success', `Kubrion: Cargado archivo de ejemplo '${ex.name}'.`)
                }}
                className="flex flex-col items-center p-3 bg-[#171b24] hover:bg-[#202532] border border-slate-800 hover:border-blue-500/70 rounded-lg cursor-pointer transition-all text-center group shadow-xs"
              >
                <div className="w-12 h-12 rounded-lg bg-[#1f2430] border border-slate-700/80 flex items-center justify-center text-2xl mb-2 group-hover:scale-110 transition-transform">
                  {ex.icon}
                </div>
                <span className="text-xs font-semibold text-slate-200 group-hover:text-blue-400 truncate w-full">
                  {ex.name}
                </span>
                <span className="text-[10px] text-slate-500 font-mono mt-0.5">{ex.size}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

