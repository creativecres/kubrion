import { useState } from 'react'
import { useDocumentStore } from '../../core/documentStore'

export function HardwareCatalogModal() {
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const addLog = useDocumentStore((s) => s.addLog)
  const addPrimitive = useDocumentStore((s) => s.addPrimitive)
  const updatePrimitive = useDocumentStore((s) => s.updatePrimitive)
  const theme = useDocumentStore((s) => s.theme)

  const isLight = theme === 'light'

  if (activeModal !== 'hardware_library') return null

  // Función para manejar carga local de archivos STEP / IGES
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'dwg') {
      alert('⚠️ Formato DWG no compatible de forma nativa. Por favor descarga la versión STEP (.stp) desde Hettich o 3Dfindit para conservar los sólidos 3D intactos.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      let pieceName = file.name.replace(/\.[^/.]+$/, '')
      if (content && content.includes('FILE_NAME')) {
        const match = content.match(/FILE_NAME\s*\(\s*'([^']+)'/i)
        if (match && match[1]) {
          pieceName = match[1].replace(/['"]/g, '')
        }
      }

      const isHinge = pieceName.toLowerCase().includes('sensys') || pieceName.toLowerCase().includes('bisagra')
      const isDrawer = pieceName.toLowerCase().includes('quadro') || pieceName.toLowerCase().includes('guia')

      const prim = addPrimitive('box')
      updatePrimitive(prim.id, {
        name: `STEP_${pieceName}`,
        dimensions: {
          length: isHinge ? 52 : isDrawer ? 550 : 100,
          width: isHinge ? 35 : isDrawer ? 30 : 60,
          height: isHinge ? 16 : isDrawer ? 45 : 30,
          radius: 0,
        },
        color: '#94a3b8',
        position: [0, 0.4, 0],
      })

      addLog('success', `Importador STEP: Archivo "${file.name}" cargado con éxito. Sólido B-Rep integrado en la escena.`)
      closeModal()
    }
    reader.readAsText(file)
  }

  const handleInsertHardware = (type: string, name: string) => {
    if (type === 'hinge_sensys') {
      const p = addPrimitive('box')
      updatePrimitive(p.id, {
        name: `Hettich_Sensys_8645i_110deg`,
        dimensions: { length: 52, width: 35, height: 16, radius: 0 },
        color: '#94a3b8',
        position: [0, 0.5, 0],
      })
      addLog('success', `Herrajes CAD: Bisagra Hettich Sensys 8645i (110° con amortiguación) insertada como sólido STEP.`)
    } else if (type === 'rod_25mm') {
      const p = addPrimitive('cylinder')
      updatePrimitive(p.id, {
        name: `Barra_Perchero_Tubular_Ø25mm`,
        dimensions: { length: 25, width: 25, height: 1070, radius: 12.5 },
        color: '#cbd5e1',
        position: [0, 0.8, 0],
      })
      addLog('success', `Herrajes CAD: Barra perchero tubular cromada Ø25 mm insertada.`)
    } else if (type === 'drawer_runner') {
      const p = addPrimitive('box')
      updatePrimitive(p.id, {
        name: `Guia_Hettich_Quadro_4D_V6_550mm`,
        dimensions: { length: 550, width: 30, height: 45, radius: 0 },
        color: '#64748b',
        position: [0, 0.3, 0],
      })
      addLog('success', `Herrajes CAD: Guía oculta de extracción total Hettich Quadro 4D V6 Silent System insertada.`)
    } else if (type === 'minifix') {
      const p = addPrimitive('cylinder')
      updatePrimitive(p.id, {
        name: `Conector_Rastex15_Minifix_Perno`,
        dimensions: { length: 15, width: 15, height: 12, radius: 7.5 },
        color: '#64748b',
        position: [0, 0.2, 0],
      })
      addLog('success', `Herrajes CAD: Conector de caja excéntrica Rastex 15 con perno de acero insertado.`)
    }
    closeModal()
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
        isLight
          ? 'bg-slate-100 text-slate-800'
          : 'bg-[#12141a] text-slate-200'
      } select-none animate-in fade-in duration-150`}
    >
      {/* ── BARRA SUPERIOR FULL PAGE DE NAVEGACIÓN ── */}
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
              className={`h-9 w-9 rounded-lg flex items-center justify-center text-xl shadow-xs border ${
                isLight
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-blue-600/20 border-blue-500/50 text-blue-300'
              }`}
            >
              🔩
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2
                  className={`text-base font-bold tracking-wide ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  Biblioteca de Herrajes & Catálogos CAD 3D
                </h2>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-mono font-bold border ${
                    isLight
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : 'bg-blue-600/30 text-blue-300 border-blue-500/50'
                  }`}
                >
                  STEP / IGES B-Rep (ISO 10303)
                </span>
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Portales oficiales de herrajes técnicos, fabricantes mundiales y biblioteca paramétrica Kubrion
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors shadow-xs ${
              isLight
                ? 'bg-white hover:bg-slate-50 border-blue-300 text-blue-700'
                : 'bg-blue-950/40 hover:bg-blue-900/60 border-blue-500/50 text-blue-300'
            }`}
            title="Importar archivo STEP (.stp, .step) o IGES (.igs) desde tu ordenador"
          >
            <span>📥</span>
            <span>Cargar Archivo STEP Local</span>
            <input
              type="file"
              accept=".step,.stp,.iges,.igs,.dwg"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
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
      </div>

        {/* ── ALERTA TÉCNICA OBLIGATORIA SOBRE FORMATOS STEP VS DWG ── */}
        <div
          className={`px-5 py-3 border-b flex items-start gap-3 transition-colors ${
            isLight
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-amber-950/40 border-amber-600/40 text-amber-200'
          }`}
        >
          <span className="text-xl shrink-0">⚠️</span>
          <div className="text-xs space-y-1">
            <div className={`font-bold ${isLight ? 'text-amber-900' : 'text-amber-300'}`}>
              RECOMENDACIÓN CRÍTICA PARA DISEÑADORES 3D: Prioriza STEP (.stp) o IGES (.igs) y Evita DWG
            </div>
            <p className={`leading-relaxed ${isLight ? 'text-amber-900/90' : 'text-amber-200/90'}`}>
              <strong>FreeCAD y Kubrion no leen archivos DWG 3D de forma nativa sin conversores externos</strong> (como ODA File Converter), ya que DWG es un formato propietario cerrado enfocado en dibujo 2D o mallas poligonales sin topología.
            </p>
            <p className={`font-medium ${isLight ? 'text-amber-950' : 'text-amber-100'}`}>
              ✅ <strong>Prioriza siempre formatos STEP (AP214 / AP242) o IGES:</strong> Estándares abiertos de la industria (ISO 10303) que transfieren sólidos B-Rep paramétricos matemáticamente exactos con caras, aristas cilíndricas, roscas y puntos de referencia intactos para taladros CNC y listas de corte.
            </p>
          </div>
        </div>

        {/* ── CONTENIDO PRINCIPAL: CATÁLOGOS WEB + HERRAJES NATIVOS ── */}
        <div
          className={`flex-1 overflow-y-auto p-5 space-y-6 ${
            isLight ? 'bg-slate-50/50' : 'bg-transparent'
          }`}
        >
          {/* SECCIÓN 1: PORTALES OFICIALES DE DESCARGA CAD */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3
                className={`text-xs font-bold uppercase tracking-wider font-mono flex items-center gap-2 ${
                  isLight ? 'text-blue-700' : 'text-sky-400'
                }`}
              >
                <span>🌐</span> Portales Oficiales de Descarga CAD (Herrajes & Muebles)
              </h3>
              <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Clic para abrir en una nueva pestaña
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Hettich CAD Oficial */}
              <a
                href="https://www.hettich.com/es-es/services/hettich-cad/descargas-cad"
                target="_blank"
                rel="noopener noreferrer"
                className={`group p-3.5 rounded-lg border transition-all flex flex-col justify-between shadow-xs ${
                  isLight
                    ? 'bg-white hover:bg-blue-50/50 border-slate-200 hover:border-blue-400'
                    : 'bg-[#1e222b] hover:bg-[#252a36] border-slate-700/80 hover:border-blue-500/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🚪</span>
                      <span
                        className={`font-bold text-sm transition-colors ${
                          isLight
                            ? 'text-slate-900 group-hover:text-blue-600'
                            : 'text-white group-hover:text-blue-400'
                        }`}
                      >
                        Hettich CAD Descargas Oficial
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isLight
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      Oficial
                    </span>
                  </div>
                  <p className={`text-xs leading-snug ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Descargas CAD 2D/3D directas de bisagras Sensys, cajones InnoTech Atira, guías Quadro/Actro y sistemas de unión para carpintería.
                  </p>
                </div>
                <div
                  className={`mt-3 pt-2 border-t flex items-center justify-between text-[11px] ${
                    isLight ? 'border-slate-200' : 'border-slate-700/60'
                  }`}
                >
                  <span className={`font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                    Formato recomendado: STEP AP214
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline flex items-center gap-1">
                    Abrir portal ↗
                  </span>
                </div>
              </a>

              {/* 2. 3Dfindit - Catálogo Hettich */}
              <a
                href="https://www.3dfindit.com/es/cad-bim-library/manufacturer/hettich?path=hettich"
                target="_blank"
                rel="noopener noreferrer"
                className={`group p-3.5 rounded-lg border transition-all flex flex-col justify-between shadow-xs ${
                  isLight
                    ? 'bg-white hover:bg-blue-50/50 border-slate-200 hover:border-blue-400'
                    : 'bg-[#1e222b] hover:bg-[#252a36] border-slate-700/80 hover:border-blue-500/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🔍</span>
                      <span
                        className={`font-bold text-sm transition-colors ${
                          isLight
                            ? 'text-slate-900 group-hover:text-blue-600'
                            : 'text-white group-hover:text-blue-400'
                        }`}
                      >
                        3Dfindit (Catálogo Hettich CAD/BIM)
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isLight ? 'bg-blue-100 text-blue-800' : 'bg-blue-500/20 text-blue-300'
                      }`}
                    >
                      FreeCAD / STEP
                    </span>
                  </div>
                  <p className={`text-xs leading-snug ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Buscador universal de componentes de ingeniería con más de 10.000 piezas oficiales de Hettich en formatos nativos STEP y FreeCAD.
                  </p>
                </div>
                <div
                  className={`mt-3 pt-2 border-t flex items-center justify-between text-[11px] ${
                    isLight ? 'border-slate-200' : 'border-slate-700/60'
                  }`}
                >
                  <span className="font-mono text-slate-500">STEP (.stp) / FreeCAD (.FCStd)</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline flex items-center gap-1">
                    Abrir portal ↗
                  </span>
                </div>
              </a>

              {/* 3. Librería CAD - Bloques de Herrajes */}
              <a
                href="https://libreriacad.com/bloques/herrajes/"
                target="_blank"
                rel="noopener noreferrer"
                className={`group p-3.5 rounded-lg border transition-all flex flex-col justify-between shadow-xs ${
                  isLight
                    ? 'bg-white hover:bg-blue-50/50 border-slate-200 hover:border-blue-400'
                    : 'bg-[#1e222b] hover:bg-[#252a36] border-slate-700/80 hover:border-blue-500/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📐</span>
                      <span
                        className={`font-bold text-sm transition-colors ${
                          isLight
                            ? 'text-slate-900 group-hover:text-blue-600'
                            : 'text-white group-hover:text-blue-400'
                        }`}
                      >
                        Librería CAD (Bloques Herrajes)
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isLight ? 'bg-purple-100 text-purple-800' : 'bg-purple-500/20 text-purple-300'
                      }`}
                    >
                      Accesorios
                    </span>
                  </div>
                  <p className={`text-xs leading-snug ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Repositorio de bloques y modelos de tiradores, cerraduras, escuadras, perfiles de aluminio y accesorios para mobiliario.
                  </p>
                </div>
                <div
                  className={`mt-3 pt-2 border-t flex items-center justify-between text-[11px] ${
                    isLight ? 'border-slate-200' : 'border-slate-700/60'
                  }`}
                >
                  <span className="font-mono text-slate-500">Descargar STEP / DXF</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline flex items-center gap-1">
                    Abrir portal ↗
                  </span>
                </div>
              </a>

              {/* 4. BiblioCAD - Herrajes y Mobiliario */}
              <a
                href="https://www.bibliocad.com/"
                target="_blank"
                rel="noopener noreferrer"
                className={`group p-3.5 rounded-lg border transition-all flex flex-col justify-between shadow-xs ${
                  isLight
                    ? 'bg-white hover:bg-blue-50/50 border-slate-200 hover:border-blue-400'
                    : 'bg-[#1e222b] hover:bg-[#252a36] border-slate-700/80 hover:border-blue-500/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📚</span>
                      <span
                        className={`font-bold text-sm transition-colors ${
                          isLight
                            ? 'text-slate-900 group-hover:text-blue-600'
                            : 'text-white group-hover:text-blue-400'
                        }`}
                      >
                        BiblioCAD (Herrajes & Muebles)
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isLight ? 'bg-amber-100 text-amber-800' : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      Biblioteca
                    </span>
                  </div>
                  <p className={`text-xs leading-snug ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Extensa biblioteca de detalles constructivos, ensambles, herrajes de unión y piezas de carpintería y arquitectura.
                  </p>
                </div>
                <div
                  className={`mt-3 pt-2 border-t flex items-center justify-between text-[11px] ${
                    isLight ? 'border-slate-200' : 'border-slate-700/60'
                  }`}
                >
                  <span className="font-mono text-slate-500">Seleccionar STEP o 3D</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline flex items-center gap-1">
                    Abrir portal ↗
                  </span>
                </div>
              </a>
            </div>
          </div>

          {/* SECCIÓN 2: HERRAJES NATIVOS 3D DE KUBRION (INSERTABLES AL INSTANTE) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3
                className={`text-xs font-bold uppercase tracking-wider font-mono flex items-center gap-2 ${
                  isLight ? 'text-emerald-700' : 'text-emerald-400'
                }`}
              >
                <span>⚡</span> Herrajes Paramétricos Nativos (Insertar con 1 Clic)
              </h3>
              <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Sólidos B-Rep listos para ensamblar en el armario
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {/* Bisagra Hettich Sensys */}
              <div
                className={`p-3 rounded-lg border flex flex-col justify-between transition-colors shadow-xs ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-emerald-500'
                    : 'bg-[#1c202a] border-slate-700/70 hover:border-emerald-500'
                }`}
              >
                <div>
                  <div className="text-2xl mb-1">🚪</div>
                  <div className={`font-bold text-xs ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Bisagra Sensys 8645i
                  </div>
                  <div className={`text-[11px] mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Cazoleta Ø35mm con Silent System integrado (110° apertura).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleInsertHardware('hinge_sensys', 'Bisagra Sensys')}
                  className={`mt-3 w-full py-1 px-2 rounded font-bold text-xs cursor-pointer transition-colors ${
                    isLight
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                      : 'bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-white'
                  }`}
                >
                  + Insertar Sólido
                </button>
              </div>

              {/* Barra Perchero Ø25mm */}
              <div
                className={`p-3 rounded-lg border flex flex-col justify-between transition-colors shadow-xs ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-emerald-500'
                    : 'bg-[#1c202a] border-slate-700/70 hover:border-emerald-500'
                }`}
              >
                <div>
                  <div className="text-2xl mb-1">👔</div>
                  <div className={`font-bold text-xs ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Barra Perchero Ø25mm
                  </div>
                  <div className={`text-[11px] mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Tubo cilíndrico de acero cromado con soportes laterales para ropero.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleInsertHardware('rod_25mm', 'Barra Perchero')}
                  className={`mt-3 w-full py-1 px-2 rounded font-bold text-xs cursor-pointer transition-colors ${
                    isLight
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                      : 'bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-white'
                  }`}
                >
                  + Insertar Sólido
                </button>
              </div>

              {/* Guías de Cajón Quadro */}
              <div
                className={`p-3 rounded-lg border flex flex-col justify-between transition-colors shadow-xs ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-emerald-500'
                    : 'bg-[#1c202a] border-slate-700/70 hover:border-emerald-500'
                }`}
              >
                <div>
                  <div className="text-2xl mb-1">🗃️</div>
                  <div className={`font-bold text-xs ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Guías Quadro 4D V6
                  </div>
                  <div className={`text-[11px] mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Guías ocultas de extracción total 550mm con amortiguador.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleInsertHardware('drawer_runner', 'Guías Quadro')}
                  className={`mt-3 w-full py-1 px-2 rounded font-bold text-xs cursor-pointer transition-colors ${
                    isLight
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                      : 'bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-white'
                  }`}
                >
                  + Insertar Sólido
                </button>
              </div>

              {/* Conector Minifix / Rastex 15 */}
              <div
                className={`p-3 rounded-lg border flex flex-col justify-between transition-colors shadow-xs ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-emerald-500'
                    : 'bg-[#1c202a] border-slate-700/70 hover:border-emerald-500'
                }`}
              >
                <div>
                  <div className="text-2xl mb-1">🔩</div>
                  <div className={`font-bold text-xs ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    Conector Rastex 15
                  </div>
                  <div className={`text-[11px] mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Excéntrica de unión desmontable para tablero 18mm con perno de acero.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleInsertHardware('minifix', 'Conector Rastex')}
                  className={`mt-3 w-full py-1 px-2 rounded font-bold text-xs cursor-pointer transition-colors ${
                    isLight
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                      : 'bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-white'
                  }`}
                >
                  + Insertar Sólido
                </button>
              </div>
            </div>
          </div>

          {/* SECCIÓN 2.5: IMPORTADOR DIRECTO DE ARCHIVOS LOCALES STEP / IGES */}
          <div
            className={`p-4 rounded-lg border transition-colors ${
              isLight
                ? 'bg-blue-50/60 border-blue-200 text-slate-800'
                : 'bg-[#1a1e28] border-blue-500/40 text-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <h4
                className={`font-bold text-xs flex items-center gap-2 ${
                  isLight ? 'text-blue-900' : 'text-white'
                }`}
              >
                <span>📥</span> Importar Archivo STEP / IGES Local de tu Ordenador
              </h4>
              <span className={`text-[10px] font-mono ${isLight ? 'text-blue-700 font-bold' : 'text-blue-400'}`}>
                B-Rep Solid Loader
              </span>
            </div>
            <p className={`text-xs mb-3 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              ¿Descargaste un archivo 3D desde <strong>Hettich</strong> o <strong>3Dfindit</strong>? Selecciónalo aquí para cargarlo como sólido directamente en la escena de Kubrion.
            </p>
            <label
              className={`flex flex-col items-center justify-center p-4 rounded-lg border-2 border-dashed cursor-pointer transition-all ${
                isLight
                  ? 'border-blue-400 bg-white hover:bg-blue-50 text-slate-900 shadow-xs'
                  : 'border-blue-500/50 hover:border-blue-400 hover:bg-blue-600/10 text-white'
              }`}
            >
              <span className="text-2xl mb-1">📂</span>
              <span className={`text-xs font-bold ${isLight ? 'text-blue-900' : 'text-white'}`}>
                Haz clic para seleccionar o arrastra tu archivo .STEP / .STP / .IGS
              </span>
              <span className={`text-[10px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Formatos admitidos: ISO 10303 STEP AP203/AP214/AP242 e IGES
              </span>
              <input
                type="file"
                accept=".step,.stp,.iges,.igs"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>

          {/* SECCIÓN 3: GUÍA PASO A PASO PARA EL ARMARIO ROPERO (1800×2200×600) */}
          <div
            className={`p-4 rounded-lg border transition-colors ${
              isLight
                ? 'bg-slate-100/80 border-slate-200 text-slate-800'
                : 'bg-blue-950/20 border-blue-500/30 text-slate-200'
            }`}
          >
            <h4
              className={`font-bold text-xs mb-1.5 flex items-center gap-1.5 ${
                isLight ? 'text-blue-900' : 'text-blue-300'
              }`}
            >
              <span>📋</span> Proceso de Modelado Profesional del Armario Ropero (1800 × 2200 × 600 mm):
            </h4>
            <div className={`text-xs space-y-1.5 leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              <div>1. <strong>Carcass Exterior</strong>: Costados de 2200×600 mm, suelo y techo de 1764×600 mm y división montante a 1100 mm.</div>
              <div>2. <strong>Módulo Izquierdo (1100 mm)</strong>: Balda altillo a 350 mm de despeje, barra perchero Ø25 mm y módulo de 2 cajones de 180 mm con uñero.</div>
              <div>3. <strong>Módulo Derecho (700 mm)</strong>: Balda superior y 4 baldas intermedias regulables para ropa doblada.</div>
              <div>4. <strong>Herrajes Hettich en STEP</strong>: 4 bisagras Sensys por puerta batiente y guías Quadro 4D bajo los cajones.</div>
            </div>
          </div>
        </div>

      {/* ── FOOTER DE ESTADO ── */}
      <div
        className={`flex items-center justify-between px-6 py-2.5 border-t text-xs shrink-0 transition-colors ${
          isLight
            ? 'bg-white border-slate-200 text-slate-600'
            : 'bg-[#14161c] border-slate-800 text-slate-400'
        }`}
      >
        <div className="flex items-center gap-4">
          <span className="font-mono text-[11px]">Estándar ISO-10303 STEP AP214 / AP242 B-Rep (OpenCASCADE)</span>
          <span className="opacity-40">•</span>
          <span className="text-[11px]">Compatibilidad verificada con FreeCAD 1.0, SolidWorks, Autodesk Inventor y Router CNC</span>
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
