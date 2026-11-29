import { useDocumentStore } from '../../core/documentStore'

export function AboutKubrionModal() {
  const theme = useDocumentStore((s) => s.theme)
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)

  const isLight = theme === 'light'
  if (activeModal !== 'about') return null

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
        isLight ? 'bg-slate-100 text-slate-800' : 'bg-[#12141a] text-slate-100'
      } select-none animate-in fade-in duration-150`}
    >
      {/* ── BARRA SUPERIOR FULL PAGE ── */}
      <div
        className={`flex items-center justify-between px-6 py-3 border-b shrink-0 ${
          isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#181b24] border-slate-800'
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
            <div
              className={`h-9 w-9 rounded-lg border flex items-center justify-center text-2xl ${
                isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-blue-600/20 border-blue-500/40 text-blue-300'
              }`}
            >
              ⚙️
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold tracking-wide">KUBRION CAD</h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-600/20 text-blue-400 border border-blue-500/40 font-bold">
                  FreeCAD 1.0 Web & Desktop Engine v2.0
                </span>
              </div>
              <p className="text-xs opacity-70">
                Plataforma de Ingeniería Mecánica Paramétrica, Fabricación Digital & Mobiliario de Precisión
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={closeModal}
          className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer text-sm font-bold ${
            isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-slate-800 text-slate-400'
          }`}
        >
          ✕
        </button>
      </div>

      {/* ── CUERPO PRINCIPAL FULL PAGE ── */}
      <div className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
        {/* Banner de Bienvenida y Propósito */}
        <div
          className={`p-6 rounded-2xl border shadow-sm ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
          }`}
        >
          <h3 className="text-lg font-bold mb-2 text-blue-600 dark:text-blue-400">
            Ingeniería Paramétrica de Alto Rendimiento sin Barreras
          </h3>
          <p className="text-xs leading-relaxed opacity-85">
            <strong>KUBRION</strong> es una plataforma de diseño CAD paramétrico 3D de alta precisión que combina la potencia matemática de los núcleos de sólidos B-Rep con la agilidad moderna de la web y el rendimiento nativo de escritorio mediante Tauri v2. Diseñada específicamente para proyectos de mecánica avanzada, carpintería técnica, simulación cinemática y fabricación industrial directa a máquinas CNC.
          </p>
        </div>

        {/* Cuadrícula de Especificaciones de Arquitectura */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* 1. Núcleo Geométrico */}
          <div
            className={`p-4 rounded-xl border shadow-xs ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 text-sm font-bold text-sky-500">
              <span>📐</span>
              <h4>Núcleo Geométrico B-Rep</h4>
            </div>
            <ul className="text-xs space-y-1.5 opacity-80">
              <li>• Motor OpenCASCADE / WebAssembly B-Rep</li>
              <li>• Operaciones booleanas exactas (Fuse, Cut, Common)</li>
              <li>• Grafo de dependencias paramétricas DAG sin ciclos</li>
              <li>• Tolerancia geométrica de modelado: 0.001 mm</li>
            </ul>
          </div>

          {/* 2. Motor de Visualización */}
          <div
            className={`p-4 rounded-xl border shadow-xs ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 text-sm font-bold text-emerald-500">
              <span>✨</span>
              <h4>Motor Fotorrealista Three.js</h4>
            </div>
            <ul className="text-xs space-y-1.5 opacity-80">
              <li>• Pipeline WebGL / WebGPU con sombreado PBR físico</li>
              <li>• Pathtracer progresivo por GPU (rebotes de luz GI)</li>
              <li>• Texturizado comercial con mapas de relieve y rugosidad</li>
              <li>• Exportación en alta resolución (1080p, 2K, 4K, 8K)</li>
            </ul>
          </div>

          {/* 3. Integración de Producción */}
          <div
            className={`p-4 rounded-xl border shadow-xs ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 text-sm font-bold text-amber-500">
              <span>🏭</span>
              <h4>Producción & Nesting CNC</h4>
            </div>
            <ul className="text-xs space-y-1.5 opacity-80">
              <li>• Optimizador 2D de corte (Panelizer) con empaquetado ávido</li>
              <li>• Exportador DXF para Router CNC (Biesse, Homag, Vectric)</li>
              <li>• Generación de código G-Code normalizado (ISO 6983)</li>
              <li>• Despiece y listas de corte automáticas en Excel y CSV</li>
            </ul>
          </div>

          {/* 4. Estándares Abiertos */}
          <div
            className={`p-4 rounded-xl border shadow-xs ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 text-sm font-bold text-purple-500">
              <span>🌐</span>
              <h4>Formatos & Estándares ISO</h4>
            </div>
            <ul className="text-xs space-y-1.5 opacity-80">
              <li>• ISO 10303 STEP (AP214 / AP242) Sólidos B-Rep</li>
              <li>• FreeCAD nativo (.FCStd) y Macros ejecutables Python</li>
              <li>• AutoCAD DXF R12 / AC1015 con capas normalizadas</li>
              <li>• ISO 128 / ISO 5456 Planos Técnicos TechDraw en SVG/PDF</li>
            </ul>
          </div>

          {/* 5. Catálogos Comerciales */}
          <div
            className={`p-4 rounded-xl border shadow-xs ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 text-sm font-bold text-rose-500">
              <span>🎨</span>
              <h4>Catálogos de Fabricantes</h4>
            </div>
            <ul className="text-xs space-y-1.5 opacity-80">
              <li>• Egger Decorative Collection (Roble Gladstone, Halifax)</li>
              <li>• Finsa Gama Dúo & Studio (Roble Aurora, Denver)</li>
              <li>• Herrajes Hettich (Bisagras Sensys, Guías Quadro)</li>
              <li>• Perfiles normalizados de acero y aluminio para bastidores</li>
            </ul>
          </div>

          {/* 6. Plataforma de Ejecución */}
          <div
            className={`p-4 rounded-xl border shadow-xs ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#181b24] border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 mb-2 text-sm font-bold text-indigo-500">
              <span>💻</span>
              <h4>Entorno de Ejecución Multiplataforma</h4>
            </div>
            <ul className="text-xs space-y-1.5 opacity-80">
              <li>• Web: PWA 100% offline sin servidores remotos requeridos</li>
              <li>• Escritorio: Binarios nativos ultraligeros con Tauri v2</li>
              <li>• Sistemas soportados: Windows 10/11, macOS (ARM/Intel), Linux</li>
              <li>• Almacenamiento local persistente cifrado</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── FOOTER DE INFORMACIÓN ── */}
      <div
        className={`flex items-center justify-between px-6 py-2.5 border-t text-xs shrink-0 ${
          isLight ? 'bg-white border-slate-200 text-slate-500' : 'bg-[#14171f] border-slate-800 text-slate-400'
        }`}
      >
        <div className="flex items-center gap-3">
          <span>KUBRION CAD • CreativeCR Workstation 44</span>
          <span className="opacity-40">•</span>
          <span>Desarrollado bajo licencia LGPL 2.1+ compatible con el ecosistema FreeCAD</span>
        </div>
        <button
          type="button"
          onClick={closeModal}
          className="px-5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer transition-colors shadow-xs"
        >
          Volver al Modelo 3D
        </button>
      </div>
    </div>
  )
}
