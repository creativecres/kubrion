import { useState, useRef } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import { renderBridge } from '../../core/renderBridge'
import { cyclesBridge } from '../../core/cyclesBridge'
import type { RenderLightingPreset } from '../../types/cad'

export function RenderOutputModal() {
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const theme = useDocumentStore((s) => s.theme)
  const addLog = useDocumentStore((s) => s.addLog)
  const cabinets = useDocumentStore((s) => s.cabinets)

  const renderLightingPreset = useDocumentStore((s) => s.renderLightingPreset)
  const setRenderLightingPreset = useDocumentStore((s) => s.setRenderLightingPreset)
  const renderExposure = useDocumentStore((s) => s.renderExposure)
  const setRenderExposure = useDocumentStore((s) => s.setRenderExposure)
  const customHdrName = useDocumentStore((s) => s.customHdrName)

  const [engine, setEngine] = useState<'pbr' | 'pathtracer' | 'cycles'>('pbr')
  const [resolution, setResolution] = useState<'1080p' | '2k' | '4k' | '8k'>('1080p')
  const [bgType, setBgType] = useState<'studio' | 'white' | 'transparent'>('studio')
  const [targetSamples, setTargetSamples] = useState<number>(60)
  const [cyclesSamples, setCyclesSamples] = useState<number>(128)
  const [cyclesDenoise, setCyclesDenoise] = useState<boolean>(true)
  const [copiedCyclesCmd, setCopiedCyclesCmd] = useState<boolean>(false)

  const [isRendering, setIsRendering] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentSample, setCurrentSample] = useState(0)
  const [renderedImage, setRenderedImage] = useState<string | null>(null)
  const [renderStats, setRenderStats] = useState<{ timeMs: number; width: number; height: number; engine: string } | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)

  if (activeModal !== 'render_output') return null

  const getDimensions = () => {
    switch (resolution) {
      case '8k':
        return { w: 7680, h: 4320 }
      case '4k':
        return { w: 3840, h: 2160 }
      case '2k':
        return { w: 2560, h: 1440 }
      case '1080p':
      default:
        return { w: 1920, h: 1080 }
    }
  }

  const handleStartRender = async () => {
    if (engine === 'cycles') {
      cyclesBridge.downloadCyclesPackage(cabinets, {
        resolution,
        samples: cyclesSamples,
        useDenoising: cyclesDenoise,
        lightingPreset: renderLightingPreset,
        exposure: renderExposure,
        includeFloor: bgType !== 'transparent',
      })
      addLog('success', `Cycles: Paquete de producción exportado para resolución ${resolution.toUpperCase()} (${cyclesSamples} samples).`)
      return
    }

    const { w, h } = getDimensions()
    setIsRendering(true)
    setProgress(0)
    setCurrentSample(0)
    setRenderedImage(null)

    const startTime = performance.now()
    abortControllerRef.current = new AbortController()

    try {
      let resultDataUrl = ''

      if (engine === 'pbr') {
        setProgress(40)
        resultDataUrl = await renderBridge.renderPbrSnapshot(
          w,
          h,
          bgType,
          renderLightingPreset,
          renderExposure
        )
        setProgress(100)
        addLog('success', `Render PBR completado en ${w}×${h} px.`)
      } else {
        addLog('info', `Iniciando GPU Path Tracing (${targetSamples} muestras en ${w}×${h} px)...`)
        resultDataUrl = await renderBridge.renderGpuPathTracing(
          w,
          h,
          targetSamples,
          renderLightingPreset,
          renderExposure,
          (pct, sample) => {
            setProgress(pct)
            setCurrentSample(sample)
          },
          abortControllerRef.current.signal
        )
        addLog('success', `GPU Path Tracing completado con éxito (${targetSamples} muestras).`)
      }

      const totalTime = Math.round(performance.now() - startTime)
      setRenderedImage(resultDataUrl)
      setRenderStats({
        timeMs: totalTime,
        width: w,
        height: h,
        engine: engine === 'pbr' ? 'Estudio WebGL PBR' : 'GPU Path Tracer (Raytracing)',
      })
    } catch (err: any) {
      if (err.message && err.message.includes('cancelado')) {
        addLog('info', 'Renderizado cancelado por el usuario.')
      } else {
        console.error('Error durante el renderizado:', err)
        addLog('error', `Error al renderizar: ${err.message || err}`)
      }
    } finally {
      setIsRendering(false)
      abortControllerRef.current = null
    }
  }

  const handleCancelRender = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
  }

  const handleDownload = () => {
    if (!renderedImage) return
    const link = document.createElement('a')
    const dateStr = new Date().toISOString().slice(0, 10)
    link.download = `kubrion_render_${resolution}_${dateStr}.png`
    link.href = renderedImage
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    addLog('success', 'Imagen descargada correctamente en formato PNG.')
  }

  const isLight = theme === 'light'

  return (
    <div className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
      isLight ? 'bg-slate-100 text-slate-800' : 'bg-[#0a0d14] text-slate-100'
    } select-none animate-in fade-in duration-150`}>
      {/* ── BARRA SUPERIOR DE NAVEGACIÓN A PANTALLA COMPLETA ── */}
      <div className={`flex items-center justify-between px-6 py-3 border-b shrink-0 ${
        isLight ? 'bg-white border-slate-300 shadow-xs' : 'bg-[#12151e] border-slate-800'
      }`}>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={closeModal}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-600/10 hover:bg-cyan-600 text-cyan-400 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="Volver al espacio de trabajo 3D (Escape)"
          >
            <span className="text-sm">←</span>
            <span>Volver al Modelo 3D</span>
          </button>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📸</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-wide uppercase">
                  Estudio de Renderizado Fotorrealista KUBRION
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold">
                  WebGL ACES + GPU Path Tracer + Cycles 4.x
                </span>
              </div>
              <p className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Iluminación de estudio físico con cajas de luz (softboxes), ciclorama infinito y trazado de rayos por GPU.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={closeModal}
          className={`p-1.5 rounded-lg cursor-pointer transition-colors text-base ${
            isLight ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200' : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
          title="Cerrar ventana (Escape)"
        >
          ✕
        </button>
      </div>

      {/* ── CUERPO PRINCIPAL A PANTALLA COMPLETA ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
        {/* Panel Izquierdo: Configuración Profesional (4 cols en pantallas grandes) */}
        <div className={`lg:col-span-5 xl:col-span-4 p-6 border-b lg:border-b-0 lg:border-r flex flex-col gap-4 overflow-y-auto ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#12151e] border-slate-800'
        }`}>
            {/* 1. Selección de Motor */}
            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                1. Motor de Renderizado
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setEngine('pbr')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    engine === 'pbr'
                      ? 'border-blue-500 bg-blue-600/20 text-blue-400 dark:text-white shadow-md shadow-blue-500/20'
                      : isLight
                      ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                      : 'border-slate-800 bg-[#161a26] text-slate-300 hover:border-slate-700 hover:bg-[#1c2130]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <span>⚡</span>
                    <span>Estudio PBR</span>
                  </div>
                  <div className={`text-[10px] mt-1 leading-snug ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Rápido (&lt;1s). IBL HDRI, sombras de contacto y tone mapping ACES.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEngine('pathtracer')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    engine === 'pathtracer'
                      ? 'border-cyan-400 bg-cyan-600/20 text-cyan-400 dark:text-white shadow-md shadow-cyan-500/20'
                      : isLight
                      ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                      : 'border-slate-800 bg-[#161a26] text-slate-300 hover:border-slate-700 hover:bg-[#1c2130]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <span>💎</span>
                    <span>three-gpu-pathtracer</span>
                  </div>
                  <div className={`text-[10px] mt-1 leading-snug ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Raytracing en navegador. 6 rebotes GI físicos en tu GPU sin software externo.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEngine('cycles')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    engine === 'cycles'
                      ? 'border-amber-500 bg-amber-600/20 text-amber-500 dark:text-white shadow-md shadow-amber-500/20'
                      : isLight
                      ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                      : 'border-slate-800 bg-[#161a26] text-slate-300 hover:border-slate-700 hover:bg-[#1c2130]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <span>🟠</span>
                    <span>Blender Cycles</span>
                  </div>
                  <div className={`text-[10px] mt-1 leading-snug ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Producción catálogo. OptiX RTX, Intel OIDN AI Denoise y biseles milimétricos.
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Presets de Iluminación de Estudio */}
            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                2. Ambiente de Iluminación de Estudio
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'studio_softbox', label: 'Estudio Softbox', desc: '3 Cajas de luz, neutro.', icon: '💡' },
                  { id: 'commercial_white', label: 'Catálogo Blanco', desc: 'Blanco puro estilo Apple/IKEA.', icon: '⚪' },
                  { id: 'dark_contrast', label: 'Dark Studio', desc: 'Contraste para metales y lacas.', icon: '🖤' },
                  { id: 'warm_workshop', label: 'Taller Cálido', desc: 'Madera y luz dorada 3500K.', icon: '🪵' },
                  ...(customHdrName
                    ? [{ id: 'custom_hdr', label: customHdrName, desc: 'Entorno HDRI externo cargado.', icon: '🌅' }]
                    : []),
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRenderLightingPreset(item.id as RenderLightingPreset)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                      renderLightingPreset === item.id
                        ? 'border-cyan-400 bg-cyan-600/20 text-cyan-400 dark:text-white shadow-xs font-bold'
                        : isLight
                        ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                        : 'border-slate-800 bg-[#161a26] text-slate-300 hover:border-slate-700 hover:bg-[#1c2130]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                    <div className={`text-[10px] mt-0.5 leading-tight ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Exposición Fotográfica (EV) */}
            <div>
              <div className={`flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-1.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <span>3. Exposición Cámara (EV):</span>
                <span className="text-cyan-500 dark:text-cyan-400 font-mono text-xs">{renderExposure.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.8"
                max="1.6"
                step="0.05"
                value={renderExposure}
                onChange={(e) => setRenderExposure(Number(e.target.value))}
                className={`w-full accent-cyan-400 cursor-pointer h-1.5 rounded-lg ${isLight ? 'bg-slate-200' : 'bg-slate-750'}`}
              />
              <div className={`flex justify-between text-[10px] mt-0.5 font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                <span>0.80 (Íntimo)</span>
                <span>1.15 (Equilibrado ACES)</span>
                <span>1.60 (Luminoso)</span>
              </div>
            </div>

            {/* 4. Resolución */}
            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                4. Resolución de Imagen
              </label>
              <div className={`grid ${engine === 'cycles' ? 'grid-cols-4' : 'grid-cols-3'} gap-2`}>
                {[
                  { id: '1080p', label: '1080p', res: '1920×1080', desc: 'Full HD' },
                  { id: '2k', label: '2K QHD', res: '2560×1440', desc: 'Alta nitidez' },
                  { id: '4k', label: '4K UHD', res: '3840×2160', desc: 'Catálogo' },
                  ...(engine === 'cycles'
                    ? [{ id: '8k', label: '8K Print', res: '7680×4320', desc: 'Gran formato' }]
                    : []),
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setResolution(item.id as any)}
                    className={`py-2 px-1.5 rounded-lg border text-center cursor-pointer transition-all ${
                      resolution === item.id
                        ? engine === 'cycles'
                          ? 'border-amber-500 bg-amber-600/20 text-amber-500 dark:text-white font-bold'
                          : 'border-blue-500 bg-blue-600/20 text-blue-500 dark:text-white font-bold'
                        : isLight
                        ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                        : 'border-slate-800 bg-[#161a26] text-slate-300 hover:border-slate-700 hover:bg-[#1c2130]'
                    }`}
                  >
                    <div className="text-xs font-bold">{item.label}</div>
                    <div className={`text-[9px] font-mono mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{item.res}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Fondo de Escena */}
            {engine !== 'pathtracer' && (
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  5. Fondo de Recorte
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'studio', label: 'Ciclorama', icon: '📷' },
                    { id: 'white', label: 'Blanco Puro', icon: '⚪' },
                    { id: 'transparent', label: 'Transparente', icon: '🏁' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setBgType(item.id as any)}
                      className={`py-2 px-2 rounded-lg border text-center cursor-pointer transition-all ${
                        bgType === item.id
                          ? engine === 'cycles'
                            ? 'border-amber-500 bg-amber-600/20 text-amber-500 dark:text-white font-bold'
                            : 'border-blue-500 bg-blue-600/20 text-blue-500 dark:text-white font-bold'
                          : isLight
                          ? 'border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-slate-100'
                          : 'border-slate-800 bg-[#161a26] text-slate-300 hover:border-slate-700 hover:bg-[#1c2130]'
                      }`}
                    >
                      <div className="text-sm mb-0.5">{item.icon}</div>
                      <div className="text-[11px] font-semibold">{item.label}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Muestras de Path Tracing (WebGL in-browser) */}
            {engine === 'pathtracer' && (
              <div>
                <div className={`flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}>
                  <span>5. Muestras (*Samples*):</span>
                  <span className={`font-mono text-sm ${isLight ? 'text-blue-600 font-bold' : 'text-cyan-400'}`}>{targetSamples}</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="160"
                  step="10"
                  value={targetSamples}
                  onChange={(e) => setTargetSamples(Number(e.target.value))}
                  className={`w-full accent-cyan-400 cursor-pointer h-1.5 rounded-lg ${isLight ? 'bg-slate-200' : 'bg-slate-700'}`}
                />
                <div className={`flex justify-between text-[10px] mt-1 font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  <span>20 (Rápido)</span>
                  <span>60 (Equilibrado)</span>
                  <span>160 (Ultra Fidelidad)</span>
                </div>
              </div>
            )}

            {/* 7. Configuración de Blender Cycles (Producción) */}
            {engine === 'cycles' && (
              <div className={`space-y-3 p-3.5 rounded-xl border ${
                isLight ? 'bg-amber-50/80 border-amber-200 text-amber-950' : 'bg-amber-950/20 border-amber-800/40 text-amber-300'
              }`}>
                <div className={`flex items-center justify-between text-xs font-bold uppercase tracking-wider ${
                  isLight ? 'text-amber-900' : 'text-amber-300'
                }`}>
                  <span>5. Muestras Cycles:</span>
                  <span className="font-mono">{cyclesSamples}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[64, 128, 256, 512].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setCyclesSamples(s)}
                      className={`py-1.5 rounded-lg border text-center font-mono text-xs cursor-pointer ${
                        cyclesSamples === s
                          ? isLight ? 'border-amber-500 bg-amber-500/20 text-amber-900 font-bold shadow-xs' : 'border-amber-400 bg-amber-500/20 text-white font-bold'
                          : isLight ? 'border-amber-200 bg-white text-amber-900 hover:bg-amber-100' : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <div className={`flex items-center justify-between pt-1 border-t ${
                  isLight ? 'border-amber-200' : 'border-amber-800/30'
                }`}>
                  <div className={`text-xs font-medium ${isLight ? 'text-amber-900' : 'text-slate-300'}`}>
                    <span>Intel OpenImageDenoise (IA):</span>
                    <span className={`block text-[10px] ${isLight ? 'text-amber-700' : 'text-slate-400'}`}>Elimina el ruido sin perder nitidez</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={cyclesDenoise}
                    onChange={(e) => setCyclesDenoise(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* Botón de Ejecución */}
            <div className="mt-auto pt-2">
              {engine === 'cycles' ? (
                <button
                  type="button"
                  onClick={handleStartRender}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 hover:from-amber-500 hover:to-orange-400 text-white font-black text-sm cursor-pointer shadow-lg shadow-amber-600/30 transition-all flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>📦</span>
                  <span>Descargar Paquete Blender Cycles ({resolution.toUpperCase()})</span>
                </button>
              ) : !isRendering ? (
                <button
                  type="button"
                  onClick={handleStartRender}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-black text-sm cursor-pointer shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>🚀</span>
                  <span>Procesar Render ({resolution.toUpperCase()})</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className={`font-bold animate-pulse ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>
                      {engine === 'pathtracer'
                        ? `Trazando rayos... Muestra ${currentSample}/${targetSamples}`
                        : 'Renderizando fotograma PBR con ACES Filmic...'}
                    </span>
                    <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{progress}%</span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden border ${isLight ? 'bg-slate-200 border-slate-300' : 'bg-slate-800 border-slate-700'}`}>
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelRender}
                    className="w-full py-2 rounded-lg bg-red-600/30 hover:bg-red-600 text-red-700 dark:text-red-200 hover:text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Detener Render
                  </button>
                </div>
              )}
            </div>
          </div>

        {/* Panel Derecho: Previsualización y Descarga (8 cols en pantallas grandes) */}
        <div className={`lg:col-span-7 xl:col-span-8 p-6 flex flex-col items-center justify-center overflow-hidden relative ${
          isLight ? 'bg-slate-100 text-slate-800' : 'bg-[#090b10] text-slate-100'
        }`}>
            {engine === 'cycles' ? (
              <div className={`w-full h-full flex flex-col justify-between p-4 rounded-xl border ${
                isLight
                  ? 'border-amber-200 bg-gradient-to-b from-amber-50/70 to-white text-slate-800 shadow-sm'
                  : 'border-amber-900/40 bg-gradient-to-b from-[#181410] to-[#0d0f15] text-slate-300'
              }`}>
                <div className="space-y-4">
                  <div className={`flex items-center gap-2.5 pb-3 border-b ${
                    isLight ? 'border-amber-200' : 'border-amber-900/40'
                  }`}>
                    <span className="text-3xl">🟠</span>
                    <div>
                      <h3 className={`text-sm font-bold ${isLight ? 'text-amber-900' : 'text-amber-200'}`}>
                        Motor de Producción Blender Cycles (Open Source)
                      </h3>
                      <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        Aceleración por GPU nativa (NVIDIA RTX / OptiX, AMD HIP, Apple Metal)
                      </p>
                    </div>
                  </div>

                  <div className={`space-y-2 text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <p className="leading-relaxed">
                      KUBRION genera un script Python automatizado y autónomo que construye tu escena 3D idéntica en Blender con materiales Principled BSDF, biselado de aristas milimétrico (1.2 mm), luces softbox calibradas en Watts y denoiser por IA Intel OIDN.
                    </p>

                    <div className={`p-3 rounded-lg border space-y-1.5 font-mono text-[11px] ${
                      isLight ? 'bg-white border-slate-300 shadow-2xs' : 'bg-black/60 border-slate-800'
                    }`}>
                      <div className={`font-bold flex items-center justify-between ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>
                        <span>Comando de Ejecución Rápida (Headless):</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText('blender -b -P kubrion_cycles_render.py')
                            setCopiedCyclesCmd(true)
                            setTimeout(() => setCopiedCyclesCmd(false), 2000)
                          }}
                          className={`px-2 py-0.5 rounded cursor-pointer text-[10px] ${
                            isLight
                              ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                              : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300'
                          }`}
                        >
                          {copiedCyclesCmd ? '✓ Copiado' : 'Copiar'}
                        </button>
                      </div>
                      <div className={`p-2 rounded select-all border ${
                        isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-800 text-slate-200'
                      }`}>
                        blender -b -P kubrion_cycles_render.py
                      </div>
                      <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                        * Ejecuta el render en segundo plano aprovechando el 100% de tus núcleos RT sin abrir la interfaz.
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 text-[11px]">
                      <div className={`p-2.5 rounded-lg border ${
                        isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-900/60 border-slate-800'
                      }`}>
                        <span className={`font-bold block mb-0.5 ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>✨ Calidad de Catálogo:</span>
                        <span className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          Vetas de madera con micro-relieve, lacados con barniz Clearcoat y herrajes metálicos reales.
                        </span>
                      </div>
                      <div className={`p-2.5 rounded-lg border ${
                        isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-900/60 border-slate-800'
                      }`}>
                        <span className={`font-bold block mb-0.5 ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>⚡ Intel OIDN AI:</span>
                        <span className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          Filtrado de ruido neuronal multicapa con preservación de aristas y texturas finas.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`pt-4 border-t flex items-center justify-between text-xs ${
                  isLight ? 'border-amber-200 text-slate-600' : 'border-amber-900/30 text-slate-400'
                }`}>
                  <span>Compatible con Blender 3.6 LTS, 4.0, 4.1 y 4.2+</span>
                  <span className={`font-bold ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>100% Libre y sin licencias</span>
                </div>
              </div>
            ) : renderedImage ? (
              <div className="w-full h-full flex flex-col">
                <div className={`flex-1 min-h-[300px] w-full relative rounded-xl overflow-hidden border flex items-center justify-center [background-size:16px_16px] ${
                  isLight
                    ? 'border-slate-300 bg-white bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] shadow-xs'
                    : 'border-slate-800 bg-[radial-gradient(#1e2433_1px,transparent_1px)]'
                }`}>
                  <img
                    src={renderedImage}
                    alt="Render fotorrealista Kubrion"
                    className="max-h-full max-w-full object-contain rounded drop-shadow-2xl"
                  />
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded bg-black/70 backdrop-blur-md border border-slate-700 text-[10px] font-mono text-cyan-400 font-bold">
                    {resolution.toUpperCase()}
                  </div>
                </div>

                <div className={`flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t ${
                  isLight ? 'border-slate-200' : 'border-slate-800'
                }`}>
                  <div className="text-xs space-y-0.5">
                    {renderStats && (
                      <div className={`font-mono text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        Resolución: <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{renderStats.width}×{renderStats.height} px</span> | Tiempo:{' '}
                        <span className={`font-bold ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>{(renderStats.timeMs / 1000).toFixed(1)}s</span> | Motor:{' '}
                        <span className="text-emerald-500 font-bold">{renderStats.engine}</span>
                      </div>
                    )}
                    <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                      Formato PNG sin compresión con mapeo de tonos ACES Filmic.
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownload}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2 hover:scale-105 active:scale-95"
                  >
                    <span>💾</span>
                    <span>Descargar Imagen PNG</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center p-8 max-w-md">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl shadow-inner border ${
                  isLight ? 'bg-white border-slate-200 text-slate-700 shadow-slate-200' : 'bg-slate-800/60 border-slate-700/60 text-slate-300'
                }`}>
                  🎬
                </div>
                <h3 className={`text-sm font-bold mb-1 ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>
                  Visor de Previsualización de Render
                </h3>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Configura el motor, el preset de iluminación y la resolución deseada. Haz clic en{' '}
                  <strong className={isLight ? 'text-blue-600' : 'text-cyan-400'}>Procesar Render</strong> para generar tu imagen fotorrealista.
                </p>
                <div className={`mt-5 p-3 rounded-xl border text-[11px] text-left font-mono ${
                  isLight ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-cyan-950/20 border-cyan-800/40 text-cyan-300'
                }`}>
                  ✨ Incluye: Cajas de luz difusas de estudio, ciclorama continuo, sombras de contacto suaves y curva tonal fílmica ACES.
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  )
}
