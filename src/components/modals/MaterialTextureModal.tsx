import { useState } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import {
  PBR_MATERIAL_PRESETS,
  COMMERCIAL_MELAMINE_CATALOG,
  commercialToPbrConfig,
  type CommercialMelamineItem,
} from '../../core/pbrTextures'
import type { PbrMaterialConfig } from '../../types/cad'

export function MaterialTextureModal() {
  const activeModal = useDocumentStore((s) => s.activeModal)
  const closeModal = useDocumentStore((s) => s.closeModal)
  const theme = useDocumentStore((s) => s.theme)
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const bodies = useDocumentStore((s) => s.bodies)
  const primitives = useDocumentStore((s) => s.primitives)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const applyMaterialToObject = useDocumentStore((s) => s.applyMaterialToObject)

  // Buscar si el ID corresponde a un panel específico dentro de algún mueble
  let targetPanel: any = null
  let parentCab: any = null
  if (selectedObjectId) {
    for (const c of cabinets) {
      const p = c.panels.find((panel) => panel.id === selectedObjectId)
      if (p) {
        targetPanel = p
        parentCab = c
        break
      }
    }
  }

  // Objeto seleccionado actualmente
  const selectedObj =
    bodies.find((b) => b.id === selectedObjectId) ||
    primitives.find((p) => p.id === selectedObjectId) ||
    cabinets.find((c) => c.id === selectedObjectId) ||
    (targetPanel ? { name: `${targetPanel.name} [${parentCab?.name}]`, id: selectedObjectId } : null) ||
    (cabinets[0] ? { name: `${cabinets[0].name} (Mueble Completo)`, id: cabinets[0].id } : null) ||
    (bodies[0] ? { name: `${bodies[0].name} (Cuerpo Sólido)`, id: bodies[0].id } : null)

  const isCabinetContext = Boolean(parentCab || cabinets.find((c) => c.id === selectedObjectId) || (cabinets.length > 0 && !bodies.find((b) => b.id === selectedObjectId)))
  const [applyToAllPanels, setApplyToAllPanels] = useState<boolean>(true)

  // Estado del material editable
  const [currentMaterial, setCurrentMaterial] = useState<PbrMaterialConfig>(PBR_MATERIAL_PRESETS[0])
  const [customAlbedoUrl, setCustomAlbedoUrl] = useState<string>('')
  const [customNormalUrl, setCustomNormalUrl] = useState<string>('')
  const [fileName, setFileName] = useState<string>('')

  // Filtros de marca y categoría comercial
  const [brandFilter, setBrandFilter] = useState<'all' | 'Egger' | 'Finsa' | 'other'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>('')

  if (activeModal !== 'materials') return null

  const handleSelectPreset = (preset: PbrMaterialConfig) => {
    setCurrentMaterial({ ...preset })
    setCustomAlbedoUrl('')
    setCustomNormalUrl('')
    setFileName('')
  }

  const handleSelectCommercial = (item: CommercialMelamineItem) => {
    const pbr = commercialToPbrConfig(item)
    setCurrentMaterial({ ...pbr })
    setCustomAlbedoUrl('')
    setCustomNormalUrl('')
    setFileName('')
  }

  // Cargar imagen local descargada (.jpg, .png)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'albedo' | 'normal') => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      if (type === 'albedo') {
        setCustomAlbedoUrl(dataUrl)
        setFileName(file.name)
        setCurrentMaterial((prev) => ({
          ...prev,
          name: `Personalizado (${file.name.replace(/\.[^/.]+$/, '')})`,
          mapUrl: dataUrl,
        }))
      } else {
        setCustomNormalUrl(dataUrl)
        setCurrentMaterial((prev) => ({
          ...prev,
          normalMapUrl: dataUrl,
        }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleApply = () => {
    const targetId = selectedObjectId || selectedObj?.id || ''
    if (!targetId) return
    applyMaterialToObject(targetId, currentMaterial, applyToAllPanels)
    closeModal()
  }

  const handleApplyWithPreset = (preset: PbrMaterialConfig) => {
    const targetId = selectedObjectId || selectedObj?.id || ''
    if (!targetId) return
    applyMaterialToObject(targetId, preset, applyToAllPanels)
    closeModal()
  }

  const handleApplyWithCommercial = (item: CommercialMelamineItem) => {
    const targetId = selectedObjectId || selectedObj?.id || ''
    if (!targetId) return
    const config = commercialToPbrConfig(item)
    applyMaterialToObject(targetId, config, applyToAllPanels)
    closeModal()
  }

  // Filtrado de melaminas comerciales
  const filteredMelamines = COMMERCIAL_MELAMINE_CATALOG.filter((item) => {
    if (brandFilter !== 'all' && item.brand !== brandFilter) return false
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.finish.toLowerCase().includes(q)
      )
    }
    return true
  })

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
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="Volver al espacio de trabajo 3D (Escape)"
          >
            <span className="text-sm">←</span>
            <span>Volver al Modelo 3D</span>
          </button>
          <div className="h-6 w-px bg-slate-700" />
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🪵</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-wide uppercase">
                  Catálogo de Melaminas Comerciales & Materiales PBR
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 font-bold">
                  Egger Feelwood + Finsa Studio/Duo
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Paletas oficiales fotorrealistas con poro sincrónico, micro-relieve táctil y renderizado físico.
              </p>
            </div>
          </div>
        </div>

        {/* Destino y Botón de Aplicación Rápida */}
        <div className="flex items-center gap-3">
          <div className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
            selectedObj
              ? isLight ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold' : 'bg-emerald-950/30 border-emerald-700/60 text-emerald-300 font-bold'
              : isLight ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-amber-950/30 border-amber-700/60 text-amber-300'
          }`}>
            <span>{selectedObj ? '🎯' : '⚠️'}</span>
            <span>{selectedObj ? selectedObj.name : 'Mueble Principal'}</span>
          </div>

          <button
            type="button"
            disabled={!selectedObj}
            onClick={handleApply}
            className={`px-5 py-2 rounded-xl font-black text-xs cursor-pointer shadow-lg transition-all flex items-center gap-1.5 ${
              selectedObj
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30 hover:scale-105 active:scale-95'
                : 'bg-slate-700 text-slate-400 opacity-50 cursor-not-allowed'
            }`}
          >
            <span>✓</span>
            <span>Aplicar '{currentMaterial.name}'</span>
          </button>

          <button
            type="button"
            onClick={closeModal}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors text-base ml-1"
            title="Cerrar catálogo (Escape)"
          >
            ✕
          </button>
        </div>
      </div>

      {/* ── CUERPO PRINCIPAL A PANTALLA COMPLETA ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
        {/* Panel Izquierdo: Inspector y Propiedades Físicas PBR (3.5 cols) */}
        <div className={`lg:col-span-4 xl:col-span-3 p-6 border-b lg:border-b-0 lg:border-r flex flex-col gap-4 overflow-y-auto ${
          isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#0e111a] border-slate-800/90 text-slate-100'
        }`}>
          {/* Tarjeta de Material Activo */}
          <div className={`p-4 rounded-xl border shadow-md ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#141724] border-slate-700/80'
          }`}>
            <span className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${
              isLight ? 'text-slate-500' : 'text-slate-400'
            }`}>
              Acabado Seleccionado Actualmente:
            </span>
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-lg border border-black/30 shadow-inner relative overflow-hidden shrink-0"
                style={{ backgroundColor: currentMaterial.color }}
              >
                {currentMaterial.mapUrl && (
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${currentMaterial.mapUrl})` }}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className={`font-black text-sm truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{currentMaterial.name}</h3>
                <span className={`text-xs font-mono font-bold block mt-0.5 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>
                  Rugosidad: {Math.round(currentMaterial.roughness * 100)}%
                </span>
              </div>
            </div>

            {isCabinetContext && (
              <label className={`flex items-center gap-2 cursor-pointer font-bold select-none text-xs mt-3 pt-3 border-t ${
                isLight ? 'border-slate-200 text-slate-700' : 'border-slate-800 text-slate-300'
              }`}>
                <input
                  type="checkbox"
                  checked={applyToAllPanels}
                  onChange={(e) => setApplyToAllPanels(e.target.checked)}
                  className="rounded accent-blue-600 w-4 h-4 cursor-pointer"
                />
                <span>Aplicar a todas las piezas del mueble</span>
              </label>
            )}
          </div>

          {/* Ajuste Fino de Propiedades Físicas */}
          <div className="space-y-4 pt-2">
            <div>
              <div className={`flex justify-between text-xs font-bold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <span>Rugosidad Superficial:</span>
                <span className={`font-mono ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>{Math.round(currentMaterial.roughness * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={currentMaterial.roughness}
                onChange={(e) => setCurrentMaterial({ ...currentMaterial, roughness: parseFloat(e.target.value) })}
                className={`w-full accent-blue-500 cursor-pointer h-2 rounded-lg ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                <span>0% (Espejo/Brillo)</span>
                <span>100% (Supermate Seda)</span>
              </div>
            </div>

            <div>
              <div className={`flex justify-between text-xs font-bold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <span>Metalicidad:</span>
                <span className={`font-mono ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>{Math.round(currentMaterial.metalness * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={currentMaterial.metalness}
                onChange={(e) => setCurrentMaterial({ ...currentMaterial, metalness: parseFloat(e.target.value) })}
                className={`w-full accent-blue-500 cursor-pointer h-2 rounded-lg ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                <span>0% (Madera/Dieléctrico)</span>
                <span>100% (Metal Puro)</span>
              </div>
            </div>

            <div>
              <div className={`flex justify-between text-xs font-bold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <span>Escala UV / Repetición (Tiling):</span>
                <span className={`font-mono ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>{currentMaterial.tileX || 1}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="16"
                step="1"
                value={currentMaterial.tileX || 1}
                onChange={(e) => {
                  const v = parseInt(e.target.value)
                  setCurrentMaterial({ ...currentMaterial, tileX: v, tileY: v })
                }}
                className={`w-full accent-blue-500 cursor-pointer h-2 rounded-lg ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Tono / Tintado Base:</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={currentMaterial.color}
                  onChange={(e) => setCurrentMaterial({ ...currentMaterial, color: e.target.value })}
                  className={`w-9 h-9 rounded-lg border cursor-pointer shrink-0 p-0.5 ${
                    isLight ? 'border-slate-300 bg-white' : 'border-slate-700 bg-slate-800'
                  }`}
                />
                <input
                  type="text"
                  value={currentMaterial.color}
                  onChange={(e) => setCurrentMaterial({ ...currentMaterial, color: e.target.value })}
                  className={`flex-1 px-3 py-1.5 rounded-lg border font-mono text-xs outline-hidden ${
                    isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-800 border-slate-700 text-white'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Carga de Textura Externa */}
          <div className={`p-4 rounded-xl border mt-auto space-y-2.5 ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-900/60'
          }`}>
            <span className={`text-xs font-bold block ${isLight ? 'text-blue-700' : 'text-sky-400'}`}>📁 Cargar Textura Externa (Poliigon / Archiproducts)</span>
            <label className={`flex items-center justify-center p-3 rounded-lg border border-dashed cursor-pointer transition-colors text-xs ${
              isLight ? 'border-slate-300 hover:border-blue-400 text-slate-600 hover:text-slate-900 bg-white' : 'border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white'
            }`}>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handleFileUpload(e, 'albedo')}
                className="hidden"
              />
              <span className="truncate">{fileName ? `✓ ${fileName}` : 'Seleccionar textura (.jpg, .png)...'}</span>
            </label>
          </div>
        </div>

        {/* Panel Derecho: Showroom y Catálogo de Muestras (8.5 cols) */}
        <div className={`lg:col-span-8 xl:col-span-9 p-6 flex flex-col min-h-0 overflow-hidden ${
          isLight ? 'bg-[#f8fafc] text-slate-800' : 'bg-[#0a0d14] text-slate-100'
        }`}>
          {/* Barra de Filtros y Búsqueda */}
          <div className={`flex flex-wrap items-center justify-between gap-3 pb-4 border-b shrink-0 ${
            isLight ? 'border-slate-200' : 'border-slate-800'
          }`}>
            {/* Pestañas de Marca */}
            <div className={`flex items-center gap-1.5 p-1 rounded-xl border ${
              isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#12151e] border-slate-800'
            }`}>
              <button
                type="button"
                onClick={() => setBrandFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  brandFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ⭐ Todas las Marcas
              </button>
              <button
                type="button"
                onClick={() => setBrandFilter('Egger')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  brandFilter === 'Egger'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🪵</span>
                <span>Egger Feelwood</span>
              </button>
              <button
                type="button"
                onClick={() => setBrandFilter('Finsa')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  brandFilter === 'Finsa'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🏛️</span>
                <span>Finsa Studio</span>
              </button>
              <button
                type="button"
                onClick={() => setBrandFilter('other')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  brandFilter === 'other'
                    ? isLight ? 'bg-slate-800 text-white shadow-xs' : 'bg-slate-700 text-white shadow-xs'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ⚙️ Metales / Lacas
              </button>
            </div>

            {/* Buscador */}
            <div className="relative w-72">
              <input
                type="text"
                placeholder="Buscar (H1180, 77V, Polar, Roble...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full px-3 py-1.5 pl-8 rounded-xl border text-xs outline-hidden focus:border-blue-500 ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-2xs'
                    : 'bg-[#12151e] border-slate-700 text-white'
                }`}
              />
              <span className="absolute left-2.5 top-2 text-slate-400 text-xs">🔍</span>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-2.5 top-1.5 cursor-pointer ${
                    isLight ? 'text-slate-400 hover:text-slate-800' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Chips de Categorías */}
          {brandFilter !== 'other' && (
            <div className={`flex items-center gap-2 py-3 border-b shrink-0 overflow-x-auto ${
              isLight ? 'border-slate-200' : 'border-slate-800/80'
            }`}>
              {[
                { id: 'all', label: 'Todos los acabados' },
                { id: 'maderas', label: '🪵 Maderas Sincronizadas' },
                { id: 'unicolores', label: '🎨 Unicolores Seda & Mate' },
                { id: 'textiles', label: '🧵 Textiles (Lino Cancún)' },
                { id: 'piedras', label: '🪨 Piedras & Hormigón Chicago' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-all border ${
                    categoryFilter === cat.id
                      ? 'bg-blue-600/20 border-blue-500 text-blue-500 dark:text-blue-400 shadow-xs'
                      : isLight
                      ? 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      : 'border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}

          {/* Grid de Melaminas Comerciales a Pantalla Completa */}
          <div className="flex-1 min-h-0 overflow-y-auto pt-4 pr-1">
            {brandFilter !== 'other' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 pb-8">
                {filteredMelamines.map((item) => {
                  const isSelected = currentMaterial.name.includes(item.code)
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectCommercial(item)}
                      onDoubleClick={() => handleApplyWithCommercial(item)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between gap-3 group ${
                        isSelected
                          ? isLight
                            ? 'border-blue-500 ring-2 ring-blue-400/50 bg-blue-50 shadow-md'
                            : 'border-blue-500 ring-2 ring-blue-500/50 bg-blue-950/30 shadow-lg shadow-blue-500/10'
                          : isLight
                          ? 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md'
                          : 'border-slate-800/90 hover:border-slate-700 bg-slate-900/50 hover:bg-slate-800/60'
                      }`}
                    >
                      <div>
                        {/* Muestra Fotorrealista de Gran Tamaño */}
                        <div
                          className="w-full h-28 rounded-lg border border-black/30 shadow-inner relative overflow-hidden mb-2.5 group-hover:scale-[1.02] transition-transform"
                          style={{ backgroundColor: item.color }}
                        >
                          <div
                            className="absolute inset-0 bg-cover bg-center"
                            style={{ backgroundImage: `url(${item.getTexture()})` }}
                          />
                          <div className="absolute top-2 left-2 flex items-center gap-1">
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs uppercase tracking-wider ${
                                item.brand === 'Egger'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-amber-600 text-white'
                              }`}
                            >
                              {item.brand}
                            </span>
                            <span className="text-[10px] font-mono font-bold bg-black/75 backdrop-blur-xs text-white px-1.5 py-0.5 rounded">
                              {item.code}
                            </span>
                          </div>
                        </div>

                        <h4 className={`font-bold text-xs truncate leading-snug ${isLight ? 'text-slate-900' : 'text-white'}`}>{item.name}</h4>
                        <span className={`text-[11px] block truncate mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{item.finish}</span>
                      </div>

                      <div className={`flex items-center justify-between pt-2 border-t text-[11px] ${
                        isLight ? 'border-slate-200' : 'border-slate-800'
                      }`}>
                        <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Rugosidad: {Math.round(item.roughness * 100)}%</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleApplyWithCommercial(item)
                          }}
                          className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
                        >
                          Aplicar
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* Metales y Materiales CSG / PartDesign */
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 pb-8">
                {PBR_MATERIAL_PRESETS.filter((p) => !p.name.includes('Egger') && !p.name.includes('Finsa')).map((preset) => (
                  <div
                    key={preset.name}
                    onClick={() => handleSelectPreset(preset)}
                    onDoubleClick={() => handleApplyWithPreset(preset)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                      currentMaterial.name === preset.name
                        ? isLight
                          ? 'border-blue-500 ring-2 ring-blue-400/50 bg-blue-50 shadow-md'
                          : 'border-blue-500 ring-2 ring-blue-500/50 bg-blue-950/30'
                        : isLight
                        ? 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md'
                        : 'border-slate-800 hover:border-slate-700 bg-slate-900/50'
                    }`}
                  >
                    <div>
                      <div
                        className="w-full h-24 rounded-lg border border-black/30 shadow-inner mb-2.5"
                        style={{ backgroundColor: preset.color }}
                      />
                      <h4 className={`font-bold text-xs truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{preset.name}</h4>
                    </div>
                    <div className={`flex items-center justify-between pt-2 border-t text-xs ${
                      isLight ? 'border-slate-200' : 'border-slate-800'
                    }`}>
                      <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Met: {Math.round(preset.metalness * 100)}%</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleApplyWithPreset(preset)
                        }}
                        className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer shadow-xs"
                      >
                        Aplicar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
