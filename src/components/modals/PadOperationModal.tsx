import { useState } from 'react'
import { useDocumentStore } from '../../core/documentStore'

export function PadOperationModal() {
  const theme = useDocumentStore((s) => s.theme)
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const addFeatureToActiveBody = useDocumentStore((s) => s.addFeatureToActiveBody)
  const addPrimitive = useDocumentStore((s) => s.addPrimitive)

  const isLight = theme === 'light'
  const [lengthMm, setLengthMm] = useState(50)
  const [symmetric, setSymmetric] = useState(false)

  if (activeModal !== 'pad') return null

  const handleApply = () => {
    addFeatureToActiveBody({
      id: `pad_${Date.now()}`,
      name: `Pad_Solido_${lengthMm}mm`,
      type: 'pad',
      parameters: { length: lengthMm, symmetric },
    })
    // Creación visual en el motor 3D
    addPrimitive('box')
    closeModal()
  }

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-xs select-none ${isLight ? 'bg-slate-900/40' : 'bg-black/60'
      }`}>
      <div className={`w-80 rounded-lg shadow-2xl p-4 text-xs animate-in zoom-in-95 duration-100 font-sans border ${isLight
        ? 'bg-white border-slate-300 text-slate-800 shadow-slate-400/30'
        : 'bg-[#1e222b] border-blue-500/50 text-slate-200'
        }`}>
        {/* Header */}
        <div className={`flex items-center gap-2 border-b pb-2 mb-3 font-bold text-sm ${isLight ? 'border-slate-200 text-slate-900' : 'border-slate-700 text-white'
          }`}>
          <img src="/freecad-icons/PartDesign_Pad.svg" alt="Pad" className="w-5 h-5" onError={(e) => { e.currentTarget.style.display = 'none' }} />
          <span>Parámetros de Pad (Extrusión 3D)</span>
        </div>

        {/* Form Fields */}
        <div className="space-y-3 font-mono">
          <div>
            <label className={`block mb-1 text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Tipo de Extrusión:</label>
            <select className={`w-full rounded px-2 py-1 border ${isLight ? 'bg-slate-50 border-slate-300 text-slate-800' : 'bg-[#181b22] border-slate-700 text-white'
              }`}>
              <option>Cota fija (Dimensión)</option>
              <option>Hasta la última cara</option>
              <option>Hasta la primera cara</option>
            </select>
          </div>

          <div>
            <label className={`block mb-1 text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Longitud (Espesor):</label>
            <div className={`flex items-center rounded border overflow-hidden ${isLight ? 'border-slate-300 bg-white' : 'border-slate-700 bg-[#181b22]'
              }`}>
              <input
                type="number"
                value={lengthMm}
                onChange={(e) => setLengthMm(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className={`w-full px-2 py-1 font-bold focus:outline-none ${isLight ? 'text-slate-900 bg-white' : 'text-white bg-[#181b22]'
                  }`}
              />
              <span className={`px-2 text-[10px] ${isLight ? 'text-slate-600 bg-slate-100' : 'text-slate-400 bg-slate-800'
                }`}>mm</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="sym"
              checked={symmetric}
              onChange={(e) => setSymmetric(e.target.checked)}
              className="rounded accent-blue-600 cursor-pointer"
            />
            <label htmlFor="sym" className={`cursor-pointer text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'
              }`}>
              Simétrico al plano del croquis
            </label>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className={`flex items-center justify-end gap-2 mt-5 pt-3 border-t ${isLight ? 'border-slate-200' : 'border-slate-700'
          }`}>
          <button
            type="button"
            onClick={closeModal}
            className={`px-3 py-1 rounded font-semibold cursor-pointer border ${isLight
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
              : 'bg-[#282d38] hover:bg-slate-700 text-slate-300 border-transparent'
              }`}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-4 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer shadow-sm"
          >
            Aceptar (OK)
          </button>
        </div>
      </div>
    </div>
  )
}

