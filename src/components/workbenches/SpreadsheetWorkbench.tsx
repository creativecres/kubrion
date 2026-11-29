import { useState } from 'react'
import { useDocumentStore } from '../../core/documentStore'

interface CellData {
  address: string
  label?: string
  value: string
  formula?: string
}

export function SpreadsheetWorkbench() {
  const bodies = useDocumentStore((s) => s.bodies)
  const updateFeature = useDocumentStore((s) => s.updateFeature)
  const createBody = useDocumentStore((s) => s.createBody)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const updateCabinet = useDocumentStore((s) => s.updateCabinet)
  const primitives = useDocumentStore((s) => s.primitives)
  const updatePrimitive = useDocumentStore((s) => s.updatePrimitive)
  const addLog = useDocumentStore((s) => s.addLog)

  const [selectedCell, setSelectedCell] = useState('B2')
  const [formulaInput, setFormulaInput] = useState('50')

  // Celdas iniciales con variables paramétricas de FreeCAD
  const [cells, setCells] = useState<Record<string, string>>({
    A1: 'Parámetro CAD',
    B1: 'Valor (mm)',
    C1: 'Alias / Expresión',
    D1: 'Descripción',

    A2: 'Pad_Espesor',
    B2: '50',
    C2: '=Pad_Length',
    D2: 'Longitud de extrusión 3D (PartDesign)',

    A3: 'Pad_Ancho',
    B3: '300',
    C3: '=Pad_Width',
    D3: 'Anchura base del cuerpo paramétrico',

    A4: 'Pad_Alto',
    B4: '200',
    C4: '=Pad_Height',
    D4: 'Altura base del cuerpo paramétrico',

    A5: 'Vaciado_Pocket',
    B5: '15',
    C5: '=Pocket_Depth',
    D5: 'Profundidad de corte / cajeado',

    A6: 'Taladro_Hole_Dia',
    B6: '10',
    C6: '=Hole_Diameter',
    D6: 'Diámetro de taladro cilíndrico',

    A7: 'Radio_Redondeo',
    B7: '5',
    C7: '=Fillet_Radius',
    D7: 'Radio de aristas redondeadas',

    A8: 'Ancho_Mueble',
    B8: '600',
    C8: '=Cabinet_Width',
    D8: 'Anchura módulo cocina (Cabinet)',

    A9: 'Alto_Mueble',
    B9: '720',
    C9: '=Cabinet_Height',
    D9: 'Altura módulo cocina (Cabinet)',

    A10: 'Fondo_Mueble',
    B10: '580',
    C10: '=Cabinet_Depth',
    D10: 'Profundidad módulo cocina',

    A11: 'Stock_Melamina_18mm',
    B11: '20',
    C11: '2440 x 1220 mm',
    D11: 'Láminas 18mm completas en almacén',

    A12: 'Stock_MDF_6mm',
    B12: '5',
    C12: '2440 x 1220 mm',
    D12: 'Tableros trasera 6mm en almacén',

    A13: 'Stock_Madera_Pino',
    B13: '12',
    C13: '1x8" x 4 varas',
    D13: 'Tablas aserradas pino en almacén',

    A14: 'Costo_Lámina_18mm',
    B14: '48.50',
    C14: 'USD / Lámina',
    D14: 'Precio compra tablero melamina',
  })

  const columns = ['A', 'B', 'C', 'D', 'E']
  const rows = Array.from({ length: 18 }, (_, i) => i + 1)

  const handleCellClick = (addr: string) => {
    setSelectedCell(addr)
    setFormulaInput(cells[addr] || '')
  }

  const handleFormulaChange = (val: string) => {
    setFormulaInput(val)
    setCells((prev) => ({ ...prev, [selectedCell]: val }))
  }

  // Vincular y recomputar parámetros en el modelo 3D activo
  const handleRecomputeModel = () => {
    const padL = parseFloat(cells['B2']) || 50
    const padW = parseFloat(cells['B3']) || 300
    const padH = parseFloat(cells['B4']) || 200
    const pocketD = parseFloat(cells['B5']) || 15
    const holeDia = parseFloat(cells['B6']) || 10
    const filletR = parseFloat(cells['B7']) || 5

    // Actualizar PartDesign Body activo
    let activeBody = bodies.find((b) => b.active) || bodies[0]
    if (!activeBody) {
      activeBody = createBody('Cuerpo_Parametrico')
    }
    if (activeBody) {
      const padFeat = activeBody.features.find((f) => f.type === 'pad')
      if (padFeat) {
        updateFeature(activeBody.id, padFeat.id, {
          parameters: { ...padFeat.parameters, length: padL, width: padW, height: padH },
        })
      } else {
        useDocumentStore.getState().addFeatureToActiveBody({
          id: `feat_pad_${Date.now()}`,
          name: `Pad_${padL}mm`,
          type: 'pad',
          parameters: { length: padL, width: padW, height: padH },
        })
      }

      const pocketFeat = activeBody.features.find((f) => f.type === 'pocket')
      if (pocketFeat) {
        updateFeature(activeBody.id, pocketFeat.id, {
          parameters: { ...pocketFeat.parameters, depth: pocketD },
        })
      }

      const holeFeat = activeBody.features.find((f) => f.type === 'hole')
      if (holeFeat) {
        updateFeature(activeBody.id, holeFeat.id, {
          parameters: { ...holeFeat.parameters, diameter: holeDia },
        })
      }

      const filletFeat = activeBody.features.find((f) => f.type === 'fillet')
      if (filletFeat) {
        updateFeature(activeBody.id, filletFeat.id, {
          parameters: { ...filletFeat.parameters, radius: filletR },
        })
      }
    }

    // Actualizar gabinetes si existen
    const cabW = parseFloat(cells['B8']) || 600
    const cabH = parseFloat(cells['B9']) || 720
    const cabD = parseFloat(cells['B10']) || 580
    if (cabinets.length > 0) {
      updateCabinet(cabinets[0].id, {
        width: cabW,
        height: cabH,
        depth: cabD,
      })
    }

    // Sincronizar Stock de Taller con el Optimizador de Corte (Panelizer)
    const melStock = parseInt(cells['B11']) || 20
    const mdfStock = parseInt(cells['B12']) || 5
    const maderaStock = parseInt(cells['B13']) || 12
    useDocumentStore.getState().updateWorkshopStock({
      melamina18Stock: melStock,
      mdf6Stock: mdfStock,
      maderaStock: maderaStock,
    })

    addLog('success', `Spreadsheet: Modelo 3D e Inventario de Taller sincronizados (Stock Melamina: ${melStock}, MDF: ${mdfStock}, Pino: ${maderaStock}).`)
  }

  return (
    <div className="flex flex-col w-full h-full bg-[#1b1f28] text-slate-200 select-none overflow-hidden font-sans">
      {/* Barra Superior de Herramientas de Spreadsheet */}
      <div className="flex h-9 items-center justify-between px-3 bg-[#181b22] border-b border-slate-800 text-xs shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold text-emerald-400">
            <span className="text-sm">📊</span>
            <span>Spreadsheet: Hoja de Parámetros FreeCAD</span>
          </div>

          <div className="h-4 border-r border-slate-700" />

          {/* Barra de Fórmulas fx */}
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-sky-400 bg-[#282d38] border border-slate-700 px-2 py-0.5 rounded text-[11px] min-w-[36px] text-center">
              {selectedCell}
            </span>
            <span className="font-mono text-emerald-400 font-bold">fx:</span>
            <input
              type="text"
              value={formulaInput}
              onChange={(e) => handleFormulaChange(e.target.value)}
              className="w-80 h-6 px-2 text-xs font-mono text-white bg-[#282d38] rounded border border-slate-700 focus:border-blue-500 outline-none"
              placeholder="Valor o fórmula (ej. =600*2)"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleRecomputeModel}
          className="flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer shadow-sm border border-emerald-400 text-xs transition-colors"
          title="Recomputar geometría 3D a partir de las variables de la hoja"
        >
          <span>🔄</span>
          <span>Recomputar Modelo 3D</span>
        </button>
      </div>

      {/* Tabla Interactiva de la Hoja de Cálculo */}
      <div className="flex-1 w-full h-full overflow-auto bg-[#14171f] p-2">
        <div className="inline-block min-w-full rounded border border-slate-700/80 shadow-xl overflow-hidden">
          <table className="min-w-full border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-[#1f242e] text-slate-400 border-b border-slate-700">
                <th className="w-12 py-1 px-2 border-r border-slate-700 font-bold text-center select-none bg-[#181b22]">
                  #
                </th>
                {columns.map((col) => (
                  <th
                    key={col}
                    className="py-1 px-3 border-r border-slate-700 font-bold text-slate-300 text-center uppercase tracking-wider"
                    style={{ width: col === 'A' ? '200px' : col === 'B' ? '120px' : col === 'C' ? '150px' : '260px' }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row} className="border-b border-slate-800/80 hover:bg-[#202531]/60 transition-colors">
                  {/* Número de fila */}
                  <td className="py-1 px-2 border-r border-slate-700/80 bg-[#181b22] text-slate-500 text-center font-bold select-none">
                    {row}
                  </td>
                  {columns.map((col) => {
                    const addr = `${col}${row}`
                    const isSelected = selectedCell === addr
                    const isHeader = row === 1
                    const isNumber = col === 'B' && row > 1

                    return (
                      <td
                        key={addr}
                        onClick={() => handleCellClick(addr)}
                        className={`py-1.5 px-2.5 border-r border-slate-800/80 cursor-pointer select-none transition-colors ${
                          isSelected
                            ? 'bg-blue-600/30 ring-2 ring-blue-500 text-white font-bold'
                            : isHeader
                            ? 'bg-[#1e232d] text-sky-400 font-bold'
                            : isNumber
                            ? 'text-right text-emerald-300 font-bold'
                            : 'text-slate-300'
                        }`}
                      >
                        {cells[addr] || ''}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

