import { useState, useMemo } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import {
  calculateProjectBudget,
  exportBudgetToCsv,
  DEFAULT_BUDGET_RATES,
  type BudgetConfigRates,
} from '../../core/costEstimator'

export function CostBudgetModal() {
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const theme = useDocumentStore((s) => s.theme)
  const addLog = useDocumentStore((s) => s.addLog)

  const [activeTab, setActiveTab] = useState<'summary' | 'boards' | 'edges' | 'hardware' | 'rates'>('summary')
  const [rates, setRates] = useState<BudgetConfigRates>({ ...DEFAULT_BUDGET_RATES })

  const isLight = theme === 'light'

  // Reporte reactivo recalculado automáticamente
  const report = useMemo(() => {
    return calculateProjectBudget(cabinets, rates)
  }, [cabinets, rates])

  if (activeModal !== 'cost_budget') return null

  const handleDownloadCsv = () => {
    const csvContent = exportBudgetToCsv(report)
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `Presupuesto_KUBRION_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    addLog('success', 'Presupuesto: Archivo CSV descargado con éxito para Excel/ERP.')
  }

  const handlePrint = () => {
    window.print()
    addLog('info', 'Presupuesto: Enviando presupuesto comercial a impresora / PDF.')
  }

  const handleResetRates = () => {
    setRates({ ...DEFAULT_BUDGET_RATES })
    addLog('info', 'Presupuesto: Tarifas de precios restauradas a los valores estándar de taller.')
  }

  return (
    <div className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
      isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#0a0d14] text-slate-100'
    } select-none animate-in fade-in duration-150`}>
      {/* ── BARRA SUPERIOR DE NAVEGACIÓN A PANTALLA COMPLETA ── */}
      <div className={`flex items-center justify-between px-6 py-3 border-b shrink-0 ${
        isLight ? 'bg-white border-slate-300 shadow-xs' : 'bg-[#12151e] border-slate-800'
      }`}>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={closeModal}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="Volver al espacio de trabajo 3D (Escape)"
          >
            <span className="text-sm">←</span>
            <span>Volver al Modelo 3D</span>
          </button>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">💶</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-wide uppercase">
                  Presupuesto & Escandallo de Costes (BOM)
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 font-bold">
                  {report.cabinetsCount} {report.cabinetsCount === 1 ? 'módulo' : 'módulos'} ({report.panelsCount} piezas)
                </span>
              </div>
              <p className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Cálculo en tiempo real de tableros industriales, cantos, herrajes Hettich/Blum, mano de obra CNC y márgenes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 font-bold text-xs cursor-pointer transition-colors shadow-xs"
            title="Descargar desglose completo en formato CSV para Excel"
          >
            <span>📥</span>
            <span>Descargar CSV Excel</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-xs"
            title="Imprimir o exportar presupuesto en PDF formal"
          >
            <span>🖨️</span>
            <span>Imprimir PDF Formal</span>
          </button>
          <button
            type="button"
            onClick={closeModal}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer text-base ml-2 ${
              isLight ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Cerrar ventana (Escape)"
          >
            ✕
          </button>
        </div>
      </div>

      {/* ── BARRA DE PESTAÑAS ── */}
      <div className={`flex items-center justify-between px-6 py-2.5 border-b shrink-0 gap-2 ${
        isLight ? 'bg-slate-200/60 border-slate-300' : 'bg-[#161a24] border-slate-800'
      }`}>
        <div className="flex items-center gap-2">
          {[
            { id: 'summary', label: 'Resumen Ejecutivo & PVP', icon: '📋' },
            { id: 'boards', label: `Tableros de Melamina (${report.boards.length})`, icon: '🪵' },
            { id: 'edges', label: `Cantos PVC (${report.edgeBandings.length})`, icon: '📏' },
            { id: 'hardware', label: `Herrajes & Conectores (${report.hardware.length})`, icon: '🔩' },
            { id: 'rates', label: 'Configuración de Tarifas & Taller', icon: '⚙️' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : isLight
                  ? 'text-slate-600 hover:bg-white hover:text-slate-900'
                  : 'text-slate-300 hover:bg-[#1f2433] hover:text-white'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>Coste Base: <strong className={isLight ? 'text-slate-900' : 'text-white'}>{report.subtotalCost.toFixed(2)} €</strong></span>
          <span className="opacity-40">•</span>
          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>PVP Final: <strong className="text-emerald-500 text-sm font-black">{report.totalCustomerPrice.toFixed(2)} €</strong></span>
        </div>
      </div>

      {/* ── CONTENIDO PRINCIPAL A PANTALLA COMPLETA (MAXIMIZADO) ── */}
      <div className="flex-1 min-h-0 overflow-y-auto p-6 md:p-8 max-w-7xl w-full mx-auto">
          {/* ── 1. RESUMEN & PVP ── */}
          {activeTab === 'summary' && (
            <div className="flex flex-col gap-6">
              {/* Tarjetas de Métricas Principales */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                  isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#121622] border-slate-800'
                }`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Tableros Melamina</span>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-amber-500">
                      {report.boards.reduce((acc, b) => acc + b.sheetsNeeded, 0)} uds
                    </span>
                    <span className={`block text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {report.totalNetSurfaceM2} m² netos ({report.boardsCost.toFixed(2)} €)
                    </span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                  isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#121622] border-slate-800'
                }`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Cantos PVC</span>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-sky-400">
                      {report.totalLinearEdgeM} m
                    </span>
                    <span className={`block text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      Con 10% merma ({report.edgeBandingCost.toFixed(2)} €)
                    </span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                  isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#121622] border-slate-800'
                }`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Herrajes Técnicos</span>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-teal-400">
                      {report.hardware.reduce((acc, h) => acc + h.quantity, 0)} uds
                    </span>
                    <span className={`block text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      Hettich / Blum ({report.hardwareCost.toFixed(2)} €)
                    </span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                  isLight
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950 shadow-xs'
                    : 'border-emerald-500/50 bg-[#0e1f1a] text-emerald-200'
                }`}>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">PVP Final Cliente</span>
                  <div className="mt-2">
                    <span className="text-3xl font-black text-emerald-600 dark:text-emerald-300">
                      {report.totalCustomerPrice.toFixed(2)} €
                    </span>
                    <span className="block text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-0.5 font-medium">
                      {rates.applyTax ? `IVA ${report.taxPercent}% incluido` : 'Base imponible (sin IVA)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Desglose Gráfico de Distribución del Coste */}
              <div className={`p-5 rounded-xl border ${isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#121622] border-slate-800'}`}>
                <h3 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Distribución de Costes de Fabricación & Margen
                </h3>
                {/* Barra porcentual */}
                <div className={`w-full h-4 rounded-full overflow-hidden flex text-[10px] font-bold text-white text-center leading-4 select-none ${
                  isLight ? 'bg-slate-200' : 'bg-slate-800'
                }`}>
                  <div
                    style={{ width: `${Math.round((report.boardsCost / report.basePrice) * 100)}%` }}
                    className="bg-amber-600 transition-all"
                    title={`Tableros: ${report.boardsCost.toFixed(2)} €`}
                  />
                  <div
                    style={{ width: `${Math.round((report.edgeBandingCost / report.basePrice) * 100)}%` }}
                    className="bg-sky-600 transition-all"
                    title={`Cantos: ${report.edgeBandingCost.toFixed(2)} €`}
                  />
                  <div
                    style={{ width: `${Math.round((report.hardwareCost / report.basePrice) * 100)}%` }}
                    className="bg-teal-600 transition-all"
                    title={`Herrajes: ${report.hardwareCost.toFixed(2)} €`}
                  />
                  <div
                    style={{ width: `${Math.round((report.laborCost / report.basePrice) * 100)}%` }}
                    className="bg-indigo-600 transition-all"
                    title={`Mano de Obra CNC: ${report.laborCost.toFixed(2)} €`}
                  />
                  <div
                    style={{ width: `${Math.round((report.profitAmount / report.basePrice) * 100)}%` }}
                    className="bg-emerald-600 transition-all"
                    title={`Beneficio Comercial: ${report.profitAmount.toFixed(2)} €`}
                  />
                </div>

                <div className={`flex flex-wrap items-center justify-between text-xs mt-3 gap-2 font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" />
                    <span>Tableros ({report.boardsCost.toFixed(2)} €)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-sky-600 inline-block" />
                    <span>Cantos ({report.edgeBandingCost.toFixed(2)} €)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-teal-600 inline-block" />
                    <span>Herrajes ({report.hardwareCost.toFixed(2)} €)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block" />
                    <span>Mano de obra CNC ({report.laborCost.toFixed(2)} €)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block font-bold text-emerald-400" />
                    <span className="font-bold text-emerald-500 dark:text-emerald-400">Margen ({report.profitAmount.toFixed(2)} €)</span>
                  </div>
                </div>
              </div>

              {/* Ajuste Rápido de Margen Comercial e IVA */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border flex flex-col justify-between ${
                  isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#121622] border-slate-800'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold uppercase tracking-wider ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      Margen Comercial sobre Coste:
                    </span>
                    <span className="text-sm font-black text-emerald-500 dark:text-emerald-400 font-mono">
                      {rates.markupPercent}% (+{report.profitAmount.toFixed(2)} €)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="80"
                    step="5"
                    value={rates.markupPercent}
                    onChange={(e) => setRates({ ...rates, markupPercent: Number(e.target.value) })}
                    className={`w-full accent-emerald-500 cursor-pointer h-2 rounded-lg mt-3 ${isLight ? 'bg-slate-200' : 'bg-slate-750'}`}
                  />
                  <div className={`flex justify-between text-[10px] font-mono mt-1 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                    <span>10% (Coste estricto)</span>
                    <span>35% (Recomendado)</span>
                    <span>80% (Alta gama)</span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex items-center justify-between ${
                  isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#121622] border-slate-800'
                }`}>
                  <div>
                    <span className={`text-xs font-bold uppercase tracking-wider block ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      Régimen de Impuestos (IVA 21%):
                    </span>
                    <span className={`text-sm font-black mt-1 block ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      {rates.applyTax ? `+${report.taxAmount.toFixed(2)} € IVA` : 'Exento / Presupuesto B2B'}
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rates.applyTax}
                      onChange={(e) => setRates({ ...rates, applyTax: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ── 2. TABLEROS & MELAMINAS ── */}
          {activeTab === 'boards' && (
            <div className="flex flex-col gap-4">
              <div className={`flex items-center justify-between text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <span>Tableros de formato industrial estándar (2800 × 2070 mm = 5.80 m² brutos).</span>
                <span className="font-bold text-amber-500">Total: {report.boardsCost.toFixed(2)} €</span>
              </div>
              <div className={`border rounded-xl overflow-hidden ${isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#121622]'}`}>
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={`border-b font-bold ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-[#181c28] text-slate-300 border-slate-800'}`}>
                    <tr>
                      <th className="py-2.5 px-3">Material / Acabado Comercial</th>
                      <th className="py-2.5 px-3">Marca</th>
                      <th className="py-2.5 px-3">Grosor</th>
                      <th className="py-2.5 px-3">Piezas</th>
                      <th className="py-2.5 px-3">Sup. Neta</th>
                      <th className="py-2.5 px-3">Tableros Necesarios</th>
                      <th className="py-2.5 px-3">Precio / Tablero</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/80'}`}>
                    {report.boards.map((b) => (
                      <tr key={b.id} className={`transition-colors ${isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/40'}`}>
                        <td className={`py-2.5 px-3 font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{b.name}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            b.brand === 'Egger' ? (isLight ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-amber-950/60 text-amber-400 border border-amber-800/50') :
                            b.brand === 'Finsa' ? (isLight ? 'bg-sky-100 text-sky-800 border border-sky-300' : 'bg-sky-950/60 text-sky-400 border border-sky-800/50') :
                            isLight ? 'bg-slate-100 text-slate-700 border border-slate-300' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {b.brand}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono">{b.thickness} mm</td>
                        <td className="py-2.5 px-3 font-mono">{b.panelsCount}</td>
                        <td className="py-2.5 px-3 font-mono">{b.totalAreaM2} m²</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-amber-400">
                          {b.sheetsNeeded} tableros
                        </td>
                        <td className="py-2.5 px-3 font-mono">{b.pricePerSheet.toFixed(2)} €</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-400">
                          {b.totalCost.toFixed(2)} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── 3. CANTOS PVC ── */}
          {activeTab === 'edges' && (
            <div className="flex flex-col gap-4">
              <div className={`flex items-center justify-between text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <span>Cantos termoplásticos de PVC con cola termofusible aplicados en canteadora industrial.</span>
                <span className="font-bold text-sky-400">Total: {report.edgeBandingCost.toFixed(2)} €</span>
              </div>
              <div className={`border rounded-xl overflow-hidden ${isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#121622]'}`}>
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={`border-b font-bold ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-[#181c28] text-slate-300 border-slate-800'}`}>
                    <tr>
                      <th className="py-2.5 px-3">Denominación del Canto</th>
                      <th className="py-2.5 px-3">Espesor</th>
                      <th className="py-2.5 px-3">Metros Lineales (con merma 10%)</th>
                      <th className="py-2.5 px-3">Precio / Metro</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/80'}`}>
                    {report.edgeBandings.map((e) => (
                      <tr key={e.id} className={`transition-colors ${isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/40'}`}>
                        <td className={`py-2.5 px-3 font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{e.name}</td>
                        <td className="py-2.5 px-3 font-mono">{e.thickness}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-sky-400">{e.lengthMeters} m</td>
                        <td className="py-2.5 px-3 font-mono">{e.pricePerMeter.toFixed(2)} €/m</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-400">
                          {e.totalCost.toFixed(2)} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── 4. HERRAJES & CONECTORES ── */}
          {activeTab === 'hardware' && (
            <div className="flex flex-col gap-4">
              <div className={`flex items-center justify-between text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <span>Herrajes de unión mecánica, guías amortiguadas y bisagras Hettich / Blum.</span>
                <span className="font-bold text-teal-400">Total: {report.hardwareCost.toFixed(2)} €</span>
              </div>
              <div className={`border rounded-xl overflow-hidden ${isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#121622]'}`}>
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={`border-b font-bold ${isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-[#181c28] text-slate-300 border-slate-800'}`}>
                    <tr>
                      <th className="py-2.5 px-3">Descripción Técnica</th>
                      <th className="py-2.5 px-3">Referencia / Estándar</th>
                      <th className="py-2.5 px-3">Cantidad</th>
                      <th className="py-2.5 px-3">Unidad</th>
                      <th className="py-2.5 px-3">Precio Unitario</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/80'}`}>
                    {report.hardware.map((h) => (
                      <tr key={h.id} className={`transition-colors ${isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/40'}`}>
                        <td className={`py-2.5 px-3 font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{h.name}</td>
                        <td className={`py-2.5 px-3 text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{h.brandReference || '—'}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-teal-400">{h.quantity}</td>
                        <td className={`py-2.5 px-3 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{h.unit}</td>
                        <td className="py-2.5 px-3 font-mono">{h.unitPrice.toFixed(2)} €</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-400">
                          {h.totalCost.toFixed(2)} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── 5. TARIFAS & MANO DE OBRA ── */}
          {activeTab === 'rates' && (
            <div className="flex flex-col gap-5 max-w-2xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-sm font-bold uppercase tracking-wider ${isLight ? 'text-slate-900' : 'text-white'}`}>Configuración de Precios de Taller</h3>
                  <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Modifica los precios base según tus proveedores habituales de madera y ferretería.</p>
                </div>
                <button
                  type="button"
                  onClick={handleResetRates}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                    isLight
                      ? 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700 shadow-xs'
                      : 'border-slate-700 bg-[#161a24] hover:bg-[#1f2433] text-slate-300 hover:text-white'
                  }`}
                >
                  Restaurar por defecto
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Tablero Egger Feelwood (€/ud):</label>
                  <input
                    type="number"
                    step="1"
                    value={rates.eggerSheetPrice}
                    onChange={(e) => setRates({ ...rates, eggerSheetPrice: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Tablero Finsa Studio (€/ud):</label>
                  <input
                    type="number"
                    step="1"
                    value={rates.finsaSheetPrice}
                    onChange={(e) => setRates({ ...rates, finsaSheetPrice: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Tablero Melamina Estándar (€/ud):</label>
                  <input
                    type="number"
                    step="1"
                    value={rates.standardSheetPrice}
                    onChange={(e) => setRates({ ...rates, standardSheetPrice: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Canto PVC (€/m):</label>
                  <input
                    type="number"
                    step="0.05"
                    value={rates.edgeBandingPricePerM}
                    onChange={(e) => setRates({ ...rates, edgeBandingPricePerM: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Bisagra Sensys con freno (€/ud):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={rates.softCloseHingePrice}
                    onChange={(e) => setRates({ ...rates, softCloseHingePrice: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Juego Guías Cajón Freno (€/par):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={rates.drawerRunnerPairPrice}
                    onChange={(e) => setRates({ ...rates, drawerRunnerPairPrice: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Mano de Obra & Mecanizado CNC por Módulo (€/módulo):</label>
                  <input
                    type="number"
                    step="5"
                    value={rates.laborRatePerCabinet}
                    onChange={(e) => setRates({ ...rates, laborRatePerCabinet: Number(e.target.value) })}
                    className={`w-full px-3 py-2 rounded-lg font-mono text-xs outline-hidden border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 shadow-xs focus:border-emerald-500'
                        : 'bg-[#121622] border-slate-700 text-white focus:border-emerald-500'
                    }`}
                  />
                  <p className={`text-[11px] mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Incluye corte en seccionadora / CNC nesting, canteado y premontaje en taller de carpintería.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pie de Página con Resumen Final */}
        <div className={`flex items-center justify-between px-6 py-3 border-t text-xs shrink-0 ${
          isLight ? 'border-slate-200 bg-white text-slate-700' : 'border-slate-800 bg-[#12151e] text-slate-300'
        }`}>
          <div className="flex items-center gap-4">
            <span>Materiales: <strong className={`font-mono ${isLight ? 'text-slate-900' : 'text-white'}`}>{report.totalMaterialsCost.toFixed(2)} €</strong></span>
            <span className="opacity-40">+</span>
            <span>Taller CNC: <strong className={`font-mono ${isLight ? 'text-slate-900' : 'text-white'}`}>{report.laborCost.toFixed(2)} €</strong></span>
            <span className="opacity-40">+</span>
            <span>Margen ({report.markupPercent}%): <strong className="text-emerald-500 dark:text-emerald-400 font-mono">+{report.profitAmount.toFixed(2)} €</strong></span>
          </div>

          <div className="flex items-center gap-3">
            <span className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>PVP TOTAL:</span>
            <span className="text-xl font-black text-emerald-500 dark:text-emerald-400 font-mono">
              {report.totalCustomerPrice.toFixed(2)} €
            </span>
          </div>
        </div>
      </div>
  )
}

