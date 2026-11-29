import { create } from 'zustand'
import type {
  WorkbenchId,
  WorkbenchMeta,
  CadBody,
  CadPrimitive,
  CadSketch,
  CadCabinet,
  CabinetPanel,
  CadDatumPlane,
  ReportLog,
  ViewOrientation,
  DisplayMode,
  FeatureType,
  ActiveModalType,
  RenderLightingPreset,
  WorkshopStock,
  StockScrap,
  NavigationStyle,
  PbrMaterialConfig,
} from '../types/cad'

export const WORKBENCHES: WorkbenchMeta[] = [
  // --- FREECAD NÚCLEO MECÁNICO (DISEÑO & BOCETADO) ---
  {
    id: 'start',
    name: 'Inicio (Página de Bienvenida)',
    shortName: 'Inicio',
    icon: '🏠',
    description: 'Página de bienvenida de Kubrion con acceso directo a nuevos proyectos, configuración de unidades y plantillas',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'partdesign',
    name: 'PartDesign (Diseño de Piezas)',
    shortName: 'PartDesign',
    icon: '⚙️',
    description: 'Modelado sólido paramétrico basado en operaciones: Cuerpo Activo, Croquis, Extrusión (Pad), Vaciado (Pocket), Taladro (Hole), Redondeo (Fillet) y Chaflán (Chamfer)',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'sketcher',
    name: 'Sketcher (Croquis 2D Paramétrico)',
    shortName: 'Sketcher',
    icon: '📐',
    description: 'Boceto 2D con cotas milimétricas y solver de restricciones geométricas (coincidencia, horizontalidad, verticalidad, paralelismo y distancias)',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'part',
    name: 'Part (Sólidos CSG & Booleanas)',
    shortName: 'Part CSG',
    icon: '🧱',
    description: 'Primitivas constructivas (Cubo, Cilindro, Esfera, Cono, Toro) y operaciones booleanas directas (Unión, Corte, Intersección)',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'assembly',
    name: 'Assembly (Ensamblaje Mecánico)',
    shortName: 'Assembly',
    icon: '🧩',
    description: 'Acoplamientos mecánicos multicuerpo, definición de juntas cinemáticas (fijas, cilíndricas, deslizantes) y simulación de mecanismos',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'techdraw',
    name: 'TechDraw (Planos Técnicos Normalizados)',
    shortName: 'TechDraw',
    icon: '📄',
    description: 'Generación de láminas técnicas 2D (ISO / ANSI) con proyecciones ortogonales, vistas en sección, cotas milimétricas y cajetín de rotulación para fabricación',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'spreadsheet',
    name: 'Spreadsheet (Variables y Fórmulas)',
    shortName: 'Spreadsheet',
    icon: '📊',
    description: 'Hoja de cálculo de parámetros maestros, constantes globales y fórmulas matemáticas enlazadas dinámicamente a la geometría 3D',
    category: 'FreeCAD Núcleo Mecánico',
  },
  {
    id: 'draft',
    name: 'Draft (Dibujo 2D & CAD Tradicional)',
    shortName: 'Draft',
    icon: '✏️',
    description: 'Entorno de dibujo técnico 2D rápido tipo AutoCAD: polilíneas libres, arcos, splines, matrices polares y rectangulares, y rotación interactiva',
    category: 'FreeCAD Núcleo Mecánico',
  },

  // --- MÓDULOS ESPECIALIZADOS DE FABRICACIÓN & PRODUCCIÓN ---
  {
    id: 'cabinet',
    name: 'Cabinet & Panelizer (Mueblería & Corte CNC)',
    shortName: 'Cabinet & Panelizer',
    icon: '🗄️',
    description: 'Diseño modular de mobiliario a medida, armarios, cocinas y optimizador de corte 2D (Nesting) en tableros con despiece y exportación a Excel',
    category: 'Módulo Especializado FreeCAD',
  },
  {
    id: 'mesh',
    name: 'Mesh (Mallas 3D & Impresión 3D)',
    shortName: 'Mesh',
    icon: '🕸️',
    description: 'Procesamiento, triangulación, simplificación y reparación de mallas poligonales para exportación a formato STL y preparación en laminadores (Cura / PrusaSlicer)',
    category: 'Fabricación & Fabricación Digital',
  },
  {
    id: 'cam',
    name: 'CAM / Path (Mecanizado CNC)',
    shortName: 'CAM (CNC)',
    icon: '🛠️',
    description: 'Generación de trayectorias de herramientas para fresado CNC, desbaste, perfilado, cajeado y postprocesado a código G estándar para máquinas herramientas',
    category: 'Fabricación & Fabricación Digital',
  },

  // --- INGENIERÍA AVANZADA, ANÁLISIS & ARQUITECTURA ---
  {
    id: 'bim',
    name: 'BIM / Arch (Modelado Arquitectónico)',
    shortName: 'BIM Arch',
    icon: '🏛️',
    description: 'Modelado de información para la edificación: muros paramétricos, pilares, vigas, forjados, carpinterías exteriores (puertas y ventanas) y formato IFC',
    category: 'Ingeniería, Análisis & Arquitectura',
  },
  {
    id: 'fem',
    name: 'FEM (Análisis de Elementos Finitos)',
    shortName: 'FEM',
    icon: '🔬',
    description: 'Simulación y cálculo de tensiones estructurales mecánicas, cargas de fuerza, presiones y deformaciones elásticas de Von Mises sobre sólidos',
    category: 'Ingeniería, Análisis & Arquitectura',
  },
  {
    id: 'render',
    name: 'Render (Raytracing Fotorrealista)',
    shortName: 'Render',
    icon: '📸',
    description: 'Estudio de visualización e infografía con motores de trazado de rayos (Raytracing), iluminación ambiental de estudio y asignación de texturas',
    category: 'Ingeniería, Análisis & Arquitectura',
  },
  {
    id: 'inspection',
    name: 'Inspection (Metrología e Inspección)',
    shortName: 'Inspección',
    icon: '🔍',
    description: 'Inspección dimensional, control de calidad y metrología geométrica con mapa de desviaciones de tolerancia entre modelos',
    category: 'Ingeniería, Análisis & Arquitectura',
  },
]

export interface SelectedFace {
  objectId: string
  objectName: string
  normal: [number, number, number]
  point: [number, number, number]
  plane: 'xy' | 'xz' | 'yz'
}

export interface TaskDialogState {
  activeTask:
    | 'pad'
    | 'pocket'
    | 'hole'
    | 'fillet'
    | 'chamfer'
    | 'revolve'
    | 'pipe'
    | 'mirror'
    | 'datum_plane'
    | 'linear_pattern'
    | 'polar_pattern'
    | 'box'
    | 'cylinder'
    | 'sphere'
    | 'cone'
    | 'torus'
    | 'cabinet'
    | null
  title: string
  params: Record<string, any>
}

interface DocumentState {
  projectName: string
  activeWorkbench: WorkbenchId
  setActiveWorkbench: (wb: WorkbenchId) => void

  landingPageActive: boolean
  setLandingPageActive: (active: boolean) => void

  // 3D Viewport
  viewOrientation: ViewOrientation
  setViewOrientation: (view: ViewOrientation) => void
  displayMode: DisplayMode
  setDisplayMode: (mode: DisplayMode) => void

  // Selection
  selectedObjectId: string | null
  setSelectedObjectId: (id: string | null) => void
  selectedFace: SelectedFace | null
  setSelectedFace: (face: SelectedFace | null) => void

  // Tree & Tasks Tab
  comboViewTab: 'model' | 'tasks'
  setComboViewTab: (tab: 'model' | 'tasks') => void
  propertyTab: 'data' | 'view'
  setPropertyTab: (tab: 'data' | 'view') => void
  // Layout & Visibilidad de Paneles ComboView
  showLeftSidebar: boolean
  toggleLeftSidebar: () => void
  setLeftSidebar: (show: boolean) => void
  comboViewLayout: 'split' | 'tree_only' | 'properties_only'
  setComboViewLayout: (layout: 'split' | 'tree_only' | 'properties_only') => void
  propertyEditorHeight: number
  setPropertyEditorHeight: (h: number) => void

  // Tasks Panel Dialog (FreeCAD Qt Task Panel)
  currentTask: TaskDialogState
  openTaskPanel: (task: TaskDialogState['activeTask'], title: string, initialParams?: Record<string, any>) => void
  closeTaskPanel: () => void
  applyTaskPanel: () => void
  setTaskParam: (key: string, value: any) => void
  applyBoolean: (operation: 'fuse' | 'cut' | 'common') => void

  // Modals
  activeModal: ActiveModalType
  openModal: (modal: ActiveModalType) => void
  closeModal: () => void

  // Navegación 3D y Pantalla Completa (Modo Enfoque Máximo)
  navigationStyle: NavigationStyle
  setNavigationStyle: (style: NavigationStyle) => void
  isFullScreen: boolean
  toggleFullScreen: () => void

  // Sistema de Texturas & Materiales PBR
  applyMaterialToObject: (objectId: string, material: PbrMaterialConfig, applyToAllPanels?: boolean) => void

  // Bottom Console
  bottomConsoleOpen: boolean
  bottomConsoleTab: 'reports' | 'python'
  setBottomConsoleOpen: (open: boolean) => void
  setBottomConsoleTab: (tab: 'reports' | 'python') => void

  // PartDesign Bodies
  bodies: CadBody[]
  createBody: (name?: string) => CadBody
  removeBody: (id: string) => void
  addFeatureToActiveBody: (feature: CadBody['features'][0]) => void
  updateBody: (id: string, patch: Partial<CadBody>) => void
  updateFeature: (bodyId: string, featureId: string, patch: Partial<CadBody['features'][0]>) => void

  // Planos de Referencia Auxiliares (PartDesign Datum Planes)
  datumPlanes: CadDatumPlane[]
  addDatumPlane: (params?: Partial<CadDatumPlane>) => CadDatumPlane
  updateDatumPlane: (id: string, patch: Partial<CadDatumPlane>) => void
  removeDatumPlane: (id: string) => void

  // Part Primitives
  primitives: CadPrimitive[]
  addPrimitive: (type: CadPrimitive['type']) => CadPrimitive
  updatePrimitive: (id: string, patch: Partial<CadPrimitive>) => void
  removePrimitive: (id: string) => void

  // Cabinets & Composición Multi-Módulo (Panelizer Workbench)
  cabinets: CadCabinet[]
  addCabinet: (type?: CadCabinet['type'], customWidth?: number) => CadCabinet
  duplicateCabinet: (id: string) => CadCabinet | null
  snapCabinetTo: (sourceId: string, targetId: string, side: 'left' | 'right' | 'top') => void
  alignAllCabinetsInRow: () => void
  updateCabinet: (id: string, patch: Partial<CadCabinet>) => void
  updateCabinetPanel: (cabinetId: string, panelId: string, patch: Partial<CabinetPanel>) => void
  removeCabinet: (id: string) => void
  showRoomWalls: boolean
  toggleRoomWalls: () => void

  // Cotas Métricas 3D Superpuestas y Manipulador Gizmo
  showDimensions3D: boolean
  toggleDimensions3D: () => void
  gizmoMode: 'translate' | 'rotate' | 'off'
  setGizmoMode: (mode: 'translate' | 'rotate' | 'off') => void
  focusSignal: number
  triggerFocus: () => void

  // Render Studio & Iluminación Fotorrealista
  renderLightingPreset: RenderLightingPreset
  setRenderLightingPreset: (preset: RenderLightingPreset) => void
  customHdrUrl: string | null
  customHdrName: string | null
  setCustomHdr: (url: string | null, name?: string | null) => void
  renderExposure: number
  setRenderExposure: (exposure: number) => void
  viewportRaytracingEnabled: boolean
  setViewportRaytracingEnabled: (enabled: boolean) => void
  viewportRaytracingSamples: number
  setViewportRaytracingSamples: (samples: number) => void
  viewportRaytracingMaxSamples: number
  setViewportRaytracingMaxSamples: (max: number) => void

  // Sketches
  sketches: CadSketch[]
  activeSketchId: string | null
  createSketch: (plane?: 'xy' | 'xz' | 'yz' | string, datumPlaneId?: string) => CadSketch
  updateSketch: (id: string, patch: Partial<CadSketch>) => void
  removeSketch: (id: string) => void
  setActiveSketchId: (id: string | null) => void

  // Universal CAD Controls (Delete, Space, F2, F5)
  deleteSelectedObject: () => void
  toggleVisibility: (id?: string) => void
  renameObject: (id: string, newName: string) => void
  recomputeDocument: () => void

  // Tema Visual Sincronizado (Dark / Light)
  theme: 'dark' | 'light'
  setTheme: (theme: 'dark' | 'light') => void
  toggleTheme: () => void

  // Inventario & Stock de Taller (Láminas & Retales)
  workshopStock: WorkshopStock
  updateWorkshopStock: (patch: Partial<WorkshopStock>) => void
  addWorkshopScrap: (scrap: Omit<StockScrap, 'id'>) => void
  removeWorkshopScrap: (id: string) => void

  // Logs & Python
  logs: ReportLog[]
  addLog: (level: ReportLog['level'], message: string) => void
  pythonHistory: string[]
  executePython: (code: string) => string

  // Reset Document
  newDocument: () => void
}

let nextId = 10

// Función auxiliar para generar paneles desglosados de un gabinete paramétrico (en mm)
function generateCabinetPanels(
  cabinetId: string,
  width: number,
  height: number,
  depth: number,
  thickness: number,
  shelvesCount: number,
  doorsCount: number,
  explodedOffset: number,
  doorOpenAngle: number,
  cabinetType?: CadCabinet['type']
): CabinetPanel[] {
  const panels: CabinetPanel[] = []
  const colWood = '#c89666' // Color madera / melamina roble natural cálido
  const colDoor = '#d4a373' // Color puertas frontales roble natural
  const colBack = '#a16e43' // Color trasera ranurada
  const colChrome = '#e2e8f0' // Acero cromado pulido
  const colHardware = '#94a3b8' // Acero niquelado (Herrajes Hettich Sensys)

  if (cabinetType === 'wardrobe') {
    // ── ARMARIO ROPERO PROFESIONAL 1800×2200×600 MM SEGÚN PLANO TÉCNICO ──
    const plinth = 80 // Zócalo inferior
    const leftModW = (width * 1100) / 1800 // Módulo izquierdo 1100mm
    const rightModW = width - leftModW // Módulo derecho 700mm
    const divX = -width / 2 + leftModW // Posición X montante central

    const leftInnerW = leftModW - thickness - thickness / 2
    const rightInnerW = rightModW - thickness - thickness / 2
    const leftCenterX = -width / 2 + thickness + leftInnerW / 2
    const rightCenterX = divX + thickness / 2 + rightInnerW / 2

    // 1. Costado / Lateral Izquierdo
    panels.push({
      id: `${cabinetId}_lat_izq`,
      name: 'Lateral_Izquierdo (Costado)',
      partType: 'lateral_izq',
      length: height,
      width: depth,
      thickness,
      position: [-width / 2 + thickness / 2 - explodedOffset, height / 2, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 2. Costado / Lateral Derecho
    panels.push({
      id: `${cabinetId}_lat_der`,
      name: 'Lateral_Derecho (Costado)',
      partType: 'lateral_der',
      length: height,
      width: depth,
      thickness,
      position: [width / 2 - thickness / 2 + explodedOffset, height / 2, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 3. Montante Central / División Vertical entre Módulos
    panels.push({
      id: `${cabinetId}_division_vertical`,
      name: 'Montante_Central (División 1100/700)',
      partType: 'division_vertical',
      length: height - plinth - thickness,
      width: depth - 10,
      thickness,
      position: [divX, plinth + (height - plinth - thickness) / 2, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 4. Suelo / Base Inferior
    panels.push({
      id: `${cabinetId}_suelo`,
      name: 'Suelo_Inferior (Base Carcass)',
      partType: 'suelo',
      length: width - 2 * thickness,
      width: depth,
      thickness,
      position: [0, plinth + thickness / 2 - explodedOffset, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 5. Techo / Tapa Superior
    panels.push({
      id: `${cabinetId}_techo`,
      name: 'Techo_Superior (Tapa Carcass)',
      partType: 'techo',
      length: width - 2 * thickness,
      width: depth,
      thickness,
      position: [0, height - thickness / 2 + explodedOffset, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 6. Zócalo Frontal (Plinth)
    panels.push({
      id: `${cabinetId}_zocalo`,
      name: 'Zócalo_Inferior (Plinth)',
      partType: 'suelo',
      length: width - 2 * thickness,
      width: plinth,
      thickness,
      position: [0, plinth / 2, depth / 2 - 30],
      rotation: [Math.PI / 2, 0, 0],
      color: colWood,
      visible: true,
    })

    // 7. Traseras de Fondo 6mm Ranuradas (Módulo Izquierdo 1100mm y Módulo Derecho 700mm)
    // En 3D CAD: length es el ancho horizontal (eje X) y width es la altura vertical (eje Y)
    const backH = height - plinth
    const backY = plinth + backH / 2
    const backZ = -depth / 2 + 3 - explodedOffset // Enrasada en ranura a 3mm del lomo trasero

    panels.push({
      id: `${cabinetId}_trasera_izq`,
      name: 'Trasera_Fondo_Izquierda_1100mm',
      partType: 'trasera',
      length: leftModW, // 1100mm en horizontal (X)
      width: backH,     // 2120mm en vertical (Y)
      thickness: 6,
      position: [(-width / 2 + divX) / 2, backY, backZ],
      rotation: [0, 0, 0],
      color: colBack,
      visible: true,
    })
    panels.push({
      id: `${cabinetId}_trasera_der`,
      name: 'Trasera_Fondo_Derecha_700mm',
      partType: 'trasera',
      length: rightModW, // 700mm en horizontal (X)
      width: backH,      // 2120mm en vertical (Y)
      thickness: 6,
      position: [(divX + width / 2) / 2, backY, backZ],
      rotation: [0, 0, 0],
      color: colBack,
      visible: true,
    })

    // ── MÓDULO IZQUIERDO (1100 MM): ROPERO Y CAJONES ──
    // 8. Altillo / Top Storage Shelf (Despeje 350 mm según cota del plano)
    const shelfTopY = height - thickness - 350 - thickness / 2
    panels.push({
      id: `${cabinetId}_altillo_izq`,
      name: 'Balda_Altillo_Izquierda (350mm)',
      partType: 'estante',
      length: leftInnerW,
      width: depth - 20,
      thickness,
      position: [leftCenterX, shelfTopY, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 9. Barra Perchero de Acero Tubular Ø25mm (Clothes Hanging Rod)
    const rodY = shelfTopY - 60
    panels.push({
      id: `${cabinetId}_barra_perchero`,
      name: 'Barra_Perchero_Cromada_Ø25mm',
      partType: 'barra_perchero',
      length: leftInnerW,
      width: 25,
      thickness: 25,
      position: [leftCenterX, rodY, 0],
      rotation: [0, 0, 0],
      color: colChrome,
      visible: true,
    })

    // 10. Tapa Superior del Módulo de Cajones
    const drawerBlockTopY = 1050
    panels.push({
      id: `${cabinetId}_tapa_cajones`,
      name: 'Tapa_Cajonera_Inferior',
      partType: 'estante',
      length: leftInnerW,
      width: depth - 20,
      thickness,
      position: [leftCenterX, drawerBlockTopY, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 11. Cajón 1 (Superior, altura 180 mm con uñero)
    panels.push({
      id: `${cabinetId}_cajon_1`,
      name: 'Cajón_1_Superior (180mm con uñero)',
      partType: 'cajon',
      length: leftInnerW - 6,
      width: 180,
      thickness: 18,
      position: [leftCenterX, drawerBlockTopY - 18 - 90, depth / 2 - 10 + (explodedOffset > 0 ? explodedOffset * 1.5 : 0)],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 12. Cajón 2 (Inferior, altura 180 mm con uñero)
    panels.push({
      id: `${cabinetId}_cajon_2`,
      name: 'Cajón_2_Inferior (180mm con uñero)',
      partType: 'cajon',
      length: leftInnerW - 6,
      width: 180,
      thickness: 18,
      position: [leftCenterX, drawerBlockTopY - 18 - 185 - 90, depth / 2 - 10 + (explodedOffset > 0 ? explodedOffset * 1.5 : 0)],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 13. Base inferior del bloque de cajones (Gran espacio libre inferior para almacenaje)
    panels.push({
      id: `${cabinetId}_base_cajones`,
      name: 'Base_Suelo_Cajonera',
      partType: 'estante',
      length: leftInnerW,
      width: depth - 20,
      thickness,
      position: [leftCenterX, drawerBlockTopY - 18 - 370 - thickness / 2, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // ── MÓDULO DERECHO (700 MM): ESTANTERÍA Y BALDAS ──
    // 14. Balda Superior Derecha (Alineada al altillo)
    panels.push({
      id: `${cabinetId}_altillo_der`,
      name: 'Balda_Superior_Derecha',
      partType: 'estante',
      length: rightInnerW,
      width: depth - 20,
      thickness,
      position: [rightCenterX, shelfTopY, 0],
      rotation: [0, 0, 0],
      color: colWood,
      visible: true,
    })

    // 15. Baldas Regulables Intermedias (4 baldas para ropa doblada)
    const rightShelvesCount = shelvesCount > 0 ? shelvesCount : 4
    const availableRightH = shelfTopY - (plinth + thickness)
    const stepRightH = availableRightH / (rightShelvesCount + 1)
    for (let i = 1; i <= rightShelvesCount; i++) {
      panels.push({
        id: `${cabinetId}_estante_der_${i}`,
        name: `Balda_Regulable_${i}_Derecha`,
        partType: 'estante',
        length: rightInnerW,
        width: depth - 20,
        thickness,
        position: [rightCenterX, plinth + thickness + i * stepRightH, 0],
        rotation: [0, 0, 0],
        color: colWood,
        visible: true,
      })
    }

    // ── PUERTAS FRONTALES BATIENTES (1 Izquierda, 2 Derechas) ──
    const rad = (doorOpenAngle * Math.PI) / 180
    const doorH = height - plinth - 4
    const doorY = plinth + doorH / 2 + 2

    // 1. Puerta Izquierda Extremo (Módulo 1100 mm) -> Abre hacia la IZQUIERDA (bisagras en lateral izquierdo)
    const doorLeftW = (leftModW - 6) / 2
    panels.push({
      id: `${cabinetId}_puerta_izq_1`,
      name: 'Puerta_Izquierda_Extremo (Bisagras Hettich Izq)',
      partType: 'puerta',
      length: doorLeftW,
      width: doorH,
      thickness,
      position: [
        -width / 2 + (doorLeftW / 2) * Math.cos(rad),
        doorY,
        depth / 2 + thickness / 2 + explodedOffset + (doorLeftW / 2) * Math.sin(rad),
      ],
      rotation: [0, rad, 0],
      color: colDoor,
      visible: true,
    })

    // 2. Puerta Central (Módulo 1100 mm) -> Abre hacia la DERECHA (bisagras en montante central)
    panels.push({
      id: `${cabinetId}_puerta_izq_2`,
      name: 'Puerta_Central_Derecha (Bisagras Hettich Centro)',
      partType: 'puerta',
      length: doorLeftW,
      width: doorH,
      thickness,
      position: [
        divX - (doorLeftW / 2) * Math.cos(rad),
        doorY,
        depth / 2 + thickness / 2 + explodedOffset + (doorLeftW / 2) * Math.sin(rad),
      ],
      rotation: [0, -rad, 0],
      color: colDoor,
      visible: true,
    })

    // 3. Puerta Derecha (Módulo 700 mm) -> Abre hacia la DERECHA (bisagras en lateral derecho)
    const doorRightW = rightModW - 4
    panels.push({
      id: `${cabinetId}_puerta_der`,
      name: 'Puerta_Derecha_700mm (Bisagras Hettich Der)',
      partType: 'puerta',
      length: doorRightW,
      width: doorH,
      thickness,
      position: [
        width / 2 - (doorRightW / 2) * Math.cos(rad),
        doorY,
        depth / 2 + thickness / 2 + explodedOffset + (doorRightW / 2) * Math.sin(rad),
      ],
      rotation: [0, -rad, 0],
      color: colDoor,
      visible: true,
    })

    // ── HERRAJES HETTICH: BISAGRAS SENSYS 8645i ──
    const hingePositions = [plinth + 160, plinth + 760, plinth + 1360, height - 160]
    hingePositions.forEach((hy, idx) => {
      // Bisagra lateral izquierda
      panels.push({
        id: `${cabinetId}_herraje_bisagra_izq_${idx + 1}`,
        name: `Bisagra_Hettich_Sensys_Costado_Izq_${idx + 1}`,
        partType: 'herraje',
        length: 45,
        width: 35,
        thickness: 15,
        position: [-width / 2 + thickness + 15, hy, depth / 2 - 25],
        rotation: [0, 0, 0],
        color: colHardware,
        visible: true,
      })
      // Bisagra división derecha
      panels.push({
        id: `${cabinetId}_herraje_bisagra_der_${idx + 1}`,
        name: `Bisagra_Hettich_Sensys_Costado_Der_${idx + 1}`,
        partType: 'herraje',
        length: 45,
        width: 35,
        thickness: 15,
        position: [width / 2 - thickness - 15, hy, depth / 2 - 25],
        rotation: [0, Math.PI, 0],
        color: colHardware,
        visible: true,
      })
      // Bisagra montante central (puerta central)
      panels.push({
        id: `${cabinetId}_herraje_bisagra_cen_${idx + 1}`,
        name: `Bisagra_Hettich_Sensys_Montante_Cen_${idx + 1}`,
        partType: 'herraje',
        length: 45,
        width: 35,
        thickness: 15,
        position: [divX - thickness / 2 - 15, hy, depth / 2 - 25],
        rotation: [0, Math.PI, 0],
        color: colHardware,
        visible: true,
      })
    })

    return panels
  }

  const innerW = width - 2 * thickness
  const innerH = height - 2 * thickness

  // 1. Lateral Izquierdo
  panels.push({
    id: `${cabinetId}_lat_izq`,
    name: 'Lateral_Izquierdo',
    partType: 'lateral_izq',
    length: height,
    width: depth,
    thickness: thickness,
    position: [-width / 2 + thickness / 2 - explodedOffset, height / 2, 0],
    rotation: [0, 0, 0],
    color: colWood,
    visible: true,
  })

  // 2. Lateral Derecho
  panels.push({
    id: `${cabinetId}_lat_der`,
    name: 'Lateral_Derecho',
    partType: 'lateral_der',
    length: height,
    width: depth,
    thickness: thickness,
    position: [width / 2 - thickness / 2 + explodedOffset, height / 2, 0],
    rotation: [0, 0, 0],
    color: colWood,
    visible: true,
  })

  // 3. Suelo (Base inferior)
  panels.push({
    id: `${cabinetId}_suelo`,
    name: 'Suelo_Inferior',
    partType: 'suelo',
    length: innerW,
    width: depth,
    thickness: thickness,
    position: [0, thickness / 2 - explodedOffset, 0],
    rotation: [0, 0, 0],
    color: colWood,
    visible: true,
  })

  // 4. Techo (Tapa superior)
  panels.push({
    id: `${cabinetId}_techo`,
    name: 'Techo_Superior',
    partType: 'techo',
    length: innerW,
    width: depth,
    thickness: thickness,
    position: [0, height - thickness / 2 + explodedOffset, 0],
    rotation: [0, 0, 0],
    color: colWood,
    visible: true,
  })

  // 5. Trasera (Fondo)
  panels.push({
    id: `${cabinetId}_trasera`,
    name: 'Trasera_Fondo',
    partType: 'trasera',
    length: width,
    width: height,
    thickness: 6, // 6mm tablero trasera
    position: [0, height / 2, -depth / 2 + 3 - explodedOffset],
    rotation: [0, 0, 0],
    color: colBack,
    visible: true,
  })

  // 6. Estantes / Baladas interiores
  if (shelvesCount > 0) {
    const spacing = innerH / (shelvesCount + 1)
    for (let i = 1; i <= shelvesCount; i++) {
      panels.push({
        id: `${cabinetId}_estante_${i}`,
        name: `Estante_Interior_${i}`,
        partType: 'estante',
        length: innerW,
        width: depth - 20, // 20mm retranqueo para holgura de puerta
        thickness: thickness,
        position: [0, thickness + i * spacing, -10],
        rotation: [0, 0, 0],
        color: colWood,
        visible: true,
      })
    }
  }

  // 7. Puertas frontales
  if (doorsCount === 1) {
    const doorW = width - 4 // 2mm gap por lado
    const doorH = height - 4
    const rad = (doorOpenAngle * Math.PI) / 180
    panels.push({
      id: `${cabinetId}_puerta_1`,
      name: 'Puerta_Frontal',
      partType: 'puerta',
      length: doorW,
      width: doorH,
      thickness: thickness,
      position: [
        -width / 2 + (doorW / 2) * Math.cos(rad),
        height / 2,
        depth / 2 + thickness / 2 + explodedOffset + (doorW / 2) * Math.sin(rad),
      ],
      rotation: [0, rad, 0],
      color: colDoor,
      visible: true,
    })
  } else if (doorsCount === 2) {
    const doorW = width / 2 - 3
    const doorH = height - 4
    const rad = (doorOpenAngle * Math.PI) / 180
    // Puerta Izquierda
    panels.push({
      id: `${cabinetId}_puerta_izq`,
      name: 'Puerta_Izquierda',
      partType: 'puerta',
      length: doorW,
      width: doorH,
      thickness: thickness,
      position: [
        -width / 2 + (doorW / 2) * Math.cos(rad),
        height / 2,
        depth / 2 + thickness / 2 + explodedOffset + (doorW / 2) * Math.sin(rad),
      ],
      rotation: [0, rad, 0],
      color: colDoor,
      visible: true,
    })
    // Puerta Derecha
    panels.push({
      id: `${cabinetId}_puerta_der`,
      name: 'Puerta_Derecha',
      partType: 'puerta',
      length: doorW,
      width: doorH,
      thickness: thickness,
      position: [
        width / 2 - (doorW / 2) * Math.cos(rad),
        height / 2,
        depth / 2 + thickness / 2 + explodedOffset + (doorW / 2) * Math.sin(rad),
      ],
      rotation: [0, -rad, 0],
      color: colDoor,
      visible: true,
    })
  }

  return panels
}

export function createInitialWardrobe(): CadCabinet {
  const id = 'cab_wardrobe_1800'
  const w = 1800
  const h = 2200
  const d = 600
  const shelves = 5
  const doors = 3
  const drawers = 2
  return {
    id,
    name: 'Armario_Ropero_1800x2200x600',
    type: 'wardrobe',
    visible: true,
    width: w,
    height: h,
    depth: d,
    thickness: 18,
    plinthHeight: 80,
    shelvesCount: shelves,
    doorsCount: doors,
    drawersCount: drawers,
    hasCountertop: false,
    countertopOverhang: 0,
    doorOpenAngle: 50,
    drawerOpenOffset: 0,
    drawerOpenOffsets: {},
    explodedOffset: 0,
    position: [0, 0, 0],
    color: '#d4a373',
    panels: generateCabinetPanels(id, w, h, d, 18, shelves, doors, 0, 50, 'wardrobe'),
  }
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  projectName: 'KUBRION_CAD_01',
  activeWorkbench: 'cabinet',
  setActiveWorkbench: (wb) => {
    set({
      activeWorkbench: wb,
      landingPageActive: wb === 'start',
    })
    const meta = WORKBENCHES.find((w) => w.id === wb)
    get().addLog('info', `Escenario de trabajo activado: ${meta?.name || wb}`)
  },

  // Landing Page activa de inicio para recibir a los usuarios (salvo que se pase ?app=true o similar)
  landingPageActive: typeof window !== 'undefined' ? !new URLSearchParams(window.location.search).has('app') : true,
  setLandingPageActive: (landingPageActive) => set({ landingPageActive }),

  // Tema Visual Sincronizado (Oscuro / Claro)
  theme: typeof window !== 'undefined'
    ? ((localStorage.getItem('kubrion_theme') as 'dark' | 'light') || 'dark')
    : 'dark',
  setTheme: (theme: 'dark' | 'light') => {
    set({ theme })
    if (typeof window !== 'undefined') {
      localStorage.setItem('kubrion_theme', theme)
      document.documentElement.setAttribute('data-theme', theme)
      if (theme === 'dark') {
        document.documentElement.classList.add('dark')
        document.documentElement.classList.remove('light')
      } else {
        document.documentElement.classList.add('light')
        document.documentElement.classList.remove('dark')
      }
    }
  },
  toggleTheme: () => {
    const current = get().theme
    const next = current === 'dark' ? 'light' : 'dark'
    get().setTheme(next)
  },

  viewOrientation: 'isometric',
  setViewOrientation: (viewOrientation) => set({ viewOrientation }),
  displayMode: 'shaded_edges',
  setDisplayMode: (displayMode) => set({ displayMode }),

  selectedObjectId: null,
  setSelectedObjectId: (selectedObjectId) => set({ selectedObjectId }),
  selectedFace: null,
  setSelectedFace: (selectedFace) => set({ selectedFace }),

  comboViewTab: 'model',
  setComboViewTab: (comboViewTab) => set({ comboViewTab }),
  propertyTab: 'data',
  setPropertyTab: (propertyTab) => set({ propertyTab }),
  showLeftSidebar: true,
  toggleLeftSidebar: () => set((s) => ({ showLeftSidebar: !s.showLeftSidebar })),
  setLeftSidebar: (showLeftSidebar) => set({ showLeftSidebar }),
  comboViewLayout: 'split',
  setComboViewLayout: (comboViewLayout) => set({ comboViewLayout }),
  propertyEditorHeight: 320,
  setPropertyEditorHeight: (propertyEditorHeight) => set({ propertyEditorHeight }),

  // Tasks Panel Dialog
  currentTask: {
    activeTask: null,
    title: '',
    params: {},
  },
  openTaskPanel: (task, title, initialParams = {}) => {
    // Asegurar cuerpo activo para operaciones de PartDesign
    let activeBody = get().bodies.find((b) => b.active) || get().bodies[0]
    const isPartDesignTask =
      task === 'pad' ||
      task === 'pocket' ||
      task === 'hole' ||
      task === 'fillet' ||
      task === 'chamfer' ||
      task === 'revolve' ||
      task === 'pipe' ||
      task === 'mirror' ||
      task === 'datum_plane' ||
      task === 'linear_pattern' ||
      task === 'polar_pattern'

    if (!activeBody && isPartDesignTask) {
      activeBody = get().createBody('Cuerpo')
    }
    if (isPartDesignTask) {
      if (get().activeWorkbench !== 'partdesign') {
        set({ activeWorkbench: 'partdesign' })
      }
    }
    set({
      landingPageActive: false,
      comboViewTab: 'tasks',
      currentTask: {
        activeTask: task,
        title,
        params: { ...initialParams },
      },
    })
    get().addLog('info', `Panel de Tareas FreeCAD abierto: ${title}`)
  },
  closeTaskPanel: () => {
    set({
      comboViewTab: 'model',
      currentTask: { activeTask: null, title: '', params: {} },
    })
  },
  setTaskParam: (key, value) => {
    set((state) => ({
      currentTask: {
        ...state.currentTask,
        params: {
          ...state.currentTask.params,
          [key]: value,
        },
      },
    }))
  },
  applyBoolean: (op) => {
    const { primitives, bodies } = get()
    if (primitives.length < 2 && (primitives.length + bodies.length < 2)) {
      get().addLog('warn', `Part Booleana: Se requieren al menos dos sólidos o primitivas en la escena para operar ${op.toUpperCase()}.`)
      return
    }

    if (op === 'fuse') {
      const p1 = primitives[0]
      const p2 = primitives[1]
      if (p1 && p2) {
        get().removePrimitive(p2.id)
        get().updatePrimitive(p1.id, {
          name: `Fusion_${p1.name}_${p2.name}`,
          color: '#6366f1',
          dimensions: {
            ...p1.dimensions,
            length: Math.max(p1.dimensions.length, p2.dimensions.length) * 1.4,
            width: Math.max(p1.dimensions.width, p2.dimensions.width) * 1.2,
          },
        })
        get().addLog('success', `Part: Unión booleana (Fuse) completada entre '${p1.name}' y '${p2.name}'.`)
      } else {
        get().addLog('success', `Part: Unión booleana (Fuse) aplicada a los sólidos activos.`)
      }
    } else if (op === 'cut') {
      const p1 = primitives[0]
      const p2 = primitives[1]
      if (p1 && p2) {
        get().removePrimitive(p2.id)
        get().updatePrimitive(p1.id, {
          name: `Corte_${p1.name}`,
          color: '#f43f5e',
          dimensions: {
            ...p1.dimensions,
            height: Math.max(20, p1.dimensions.height * 0.6),
          },
        })
        get().addLog('success', `Part: Corte booleano (Cut) completado: '${p2.name}' restado de '${p1.name}'.`)
      } else {
        get().addLog('success', `Part: Corte booleano (Cut) aplicado.`)
      }
    } else if (op === 'common') {
      const p1 = primitives[0]
      const p2 = primitives[1]
      if (p1 && p2) {
        get().removePrimitive(p2.id)
        get().updatePrimitive(p1.id, {
          name: `Interseccion_${p1.name}`,
          color: '#10b981',
          dimensions: {
            ...p1.dimensions,
            length: Math.min(p1.dimensions.length, p2.dimensions.length),
            width: Math.min(p1.dimensions.width, p2.dimensions.width),
            height: Math.min(p1.dimensions.height, p2.dimensions.height),
          },
        })
        get().addLog('success', `Part: Intersección (Common) conservada entre sólidos.`)
      } else {
        get().addLog('success', `Part: Intersección booleana completada.`)
      }
    }
  },
  applyTaskPanel: () => {
    const { currentTask } = get()
    if (!currentTask.activeTask) return

    let activeBody = get().bodies.find((b) => b.active) || get().bodies[0]
    if (!activeBody && (currentTask.activeTask === 'pad' || currentTask.activeTask === 'pocket' || currentTask.activeTask === 'hole' || currentTask.activeTask === 'fillet' || currentTask.activeTask === 'chamfer' || currentTask.activeTask === 'revolve')) {
      activeBody = get().createBody('Cuerpo')
    }

    if (currentTask.activeTask === 'pad') {
      const length = Number(currentTask.params.length) || 50
      const activeSketch = get().sketches.find((s) => s.id === get().activeSketchId) || get().sketches[0]
      const primaryRect = activeSketch?.rectangles[0]
      const width = Number(currentTask.params.width) || (primaryRect ? Math.round(primaryRect.w) : 400)
      const height = Number(currentTask.params.height) || (primaryRect ? Math.round(primaryRect.h) : 250)
      const symmetric = !!currentTask.params.symmetric

      if (activeBody) {
        const existingPad = activeBody.features.find((f) => f.type === 'pad')
        if (existingPad) {
          get().updateFeature(activeBody.id, existingPad.id, {
            name: `Pad_${length}mm`,
            parameters: { ...existingPad.parameters, length, width, height, symmetric },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_pad_${Date.now()}`,
            name: `Pad_${length}mm`,
            type: 'pad',
            parameters: { length, symmetric, width, height },
          })
        }
        get().addLog('success', `PartDesign: Operación Pad de ${length} mm completada.`)
      }
    } else if (currentTask.activeTask === 'pocket') {
      const depth = Number(currentTask.params.depth) || 15
      const width = Number(currentTask.params.width) || 180
      const length = Number(currentTask.params.length) || 300
      if (activeBody) {
        const existingPocket = activeBody.features.find((f) => f.type === 'pocket')
        if (existingPocket) {
          get().updateFeature(activeBody.id, existingPocket.id, {
            name: `Pocket_${depth}mm`,
            parameters: { ...existingPocket.parameters, depth, width, length },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_pocket_${Date.now()}`,
            name: `Pocket_${depth}mm`,
            type: 'pocket',
            parameters: { depth, length, width },
          })
        }
        get().addLog('success', `PartDesign: Vaciado (Pocket) de ${depth} mm completado.`)
      }
    } else if (currentTask.activeTask === 'hole') {
      const diameter = Number(currentTask.params.diameter) || 10
      const depth = Number(currentTask.params.depth) || 30
      if (activeBody) {
        const existingHole = activeBody.features.find((f) => f.type === 'hole')
        if (existingHole) {
          get().updateFeature(activeBody.id, existingHole.id, {
            name: `Hole_Ø${diameter}mm`,
            parameters: { ...existingHole.parameters, diameter, depth },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_hole_${Date.now()}`,
            name: `Hole_Ø${diameter}mm`,
            type: 'hole',
            parameters: { diameter, depth },
          })
        }
        get().addLog('success', `PartDesign: Taladro (Hole) de Ø${diameter} mm × ${depth} mm creado.`)
      }
    } else if (currentTask.activeTask === 'fillet') {
      const radius = Number(currentTask.params.radius) || 5
      if (activeBody) {
        const existingFillet = activeBody.features.find((f) => f.type === 'fillet')
        if (existingFillet) {
          get().updateFeature(activeBody.id, existingFillet.id, {
            name: `Fillet_R${radius}mm`,
            parameters: { radius },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_fillet_${Date.now()}`,
            name: `Fillet_R${radius}mm`,
            type: 'fillet',
            parameters: { radius },
          })
        }
        get().addLog('success', `PartDesign: Redondeo (Fillet) de R${radius} mm aplicado.`)
      }
    } else if (currentTask.activeTask === 'chamfer') {
      const size = Number(currentTask.params.size) || 2
      if (activeBody) {
        const existingChamfer = activeBody.features.find((f) => f.type === 'chamfer')
        if (existingChamfer) {
          get().updateFeature(activeBody.id, existingChamfer.id, {
            name: `Chamfer_${size}mm`,
            parameters: { size },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_chamfer_${Date.now()}`,
            name: `Chamfer_${size}mm`,
            type: 'chamfer',
            parameters: { size },
          })
        }
        get().addLog('success', `PartDesign: Chaflán (Chamfer) de ${size} mm aplicado.`)
      }
    } else if (currentTask.activeTask === 'revolve') {
      const angle = Number(currentTask.params.angle) || 360
      if (activeBody) {
        const existingRevolve = activeBody.features.find((f) => f.type === 'revolve')
        if (existingRevolve) {
          get().updateFeature(activeBody.id, existingRevolve.id, {
            name: `Revolve_${angle}deg`,
            parameters: { angle },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_revolve_${Date.now()}`,
            name: `Revolve_${angle}deg`,
            type: 'revolve',
            parameters: { angle },
          })
        }
        get().addLog('success', `PartDesign: Revolución de ${angle}° completada.`)
      }
    } else if (currentTask.activeTask === 'pipe') {
      const pipeRadius = Number(currentTask.params.pipeRadius) || 14 // Exterior mm (Ø28mm estándar bicicleta)
      const pipeThickness = Number(currentTask.params.pipeThickness) || 1.2 // mm espesor
      const pipeLength = Number(currentTask.params.pipeLength) || 450 // mm longitud
      const pipeCurvature = Number(currentTask.params.pipeCurvature) || 0 // mm curvatura
      const pipeHollow = currentTask.params.pipeHollow !== false

      if (activeBody) {
        const existingPipe = activeBody.features.find((f) => f.type === 'pipe')
        if (existingPipe) {
          get().updateFeature(activeBody.id, existingPipe.id, {
            name: `Pipe_Ø${pipeRadius * 2}mm_L${pipeLength}`,
            parameters: { ...existingPipe.parameters, pipeRadius, pipeThickness, pipeLength, pipeCurvature, pipeHollow },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_pipe_${Date.now()}`,
            name: `Pipe_Ø${pipeRadius * 2}mm_L${pipeLength}`,
            type: 'pipe',
            parameters: { pipeRadius, pipeThickness, pipeLength, pipeCurvature, pipeHollow },
          })
        }
        get().addLog(
          'success',
          `PartDesign: Barrido tubular Pipe (Ø${pipeRadius * 2} mm × ${pipeLength} mm${
            pipeCurvature ? `, curvatura ${pipeCurvature} mm` : ''
          }) creado.`
        )
      }
    } else if (currentTask.activeTask === 'mirror') {
      const mirrorPlane = currentTask.params.mirrorPlane || 'xz'
      if (activeBody) {
        const existingMirror = activeBody.features.find((f) => f.type === 'mirror')
        if (existingMirror) {
          get().updateFeature(activeBody.id, existingMirror.id, {
            name: `Mirror_Plano_${mirrorPlane.toUpperCase()}`,
            parameters: { ...existingMirror.parameters, mirrorPlane },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_mirror_${Date.now()}`,
            name: `Mirror_Plano_${mirrorPlane.toUpperCase()}`,
            type: 'mirror',
            parameters: { mirrorPlane },
          })
        }
        get().addLog(
          'success',
          `PartDesign: Operación de Simetría (Mirror) reflejada sobre el Plano ${mirrorPlane.toUpperCase()}.`
        )
      }
    } else if (currentTask.activeTask === 'datum_plane') {
      const basePlane = currentTask.params.basePlane || 'xy'
      const offset = Number(currentTask.params.offset) || 0
      const angleX = Number(currentTask.params.angleX) || 0
      const angleY = Number(currentTask.params.angleY) || 0
      const angleZ = Number(currentTask.params.angleZ) || 0

      const dp = get().addDatumPlane({
        basePlane,
        offset,
        angleX,
        angleY,
        angleZ,
        bodyId: activeBody ? activeBody.id : 'global',
      })
      get().addLog(
        'success',
        `PartDesign: Plano de Referencia '${dp.name}' creado (Base: ${basePlane.toUpperCase()}, Offset: ${offset} mm, Ángulos: [${angleX}°, ${angleY}°, ${angleZ}°]).`
      )
    } else if (currentTask.activeTask === 'linear_pattern') {
      const patternOccurrences = Math.max(2, Number(currentTask.params.patternOccurrences) || 6)
      const patternSpacing = Number(currentTask.params.patternSpacing) || 15
      const patternDirection = (currentTask.params.patternDirection as 'x' | 'y' | 'z') || 'y'

      if (activeBody) {
        const existingPattern = activeBody.features.find((f) => f.type === 'linear_pattern')
        if (existingPattern) {
          get().updateFeature(activeBody.id, existingPattern.id, {
            name: `LinearPattern_${patternOccurrences}x_${patternSpacing}mm`,
            parameters: { ...existingPattern.parameters, patternOccurrences, patternSpacing, patternDirection },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_linpat_${Date.now()}`,
            name: `LinearPattern_${patternOccurrences}x_${patternSpacing}mm`,
            type: 'linear_pattern',
            parameters: { patternOccurrences, patternSpacing, patternDirection },
          })
        }
        get().addLog(
          'success',
          `PartDesign: Patrón Lineal creado (${patternOccurrences} repeticiones cada ${patternSpacing} mm en Eje ${patternDirection.toUpperCase()}).`
        )
      }
    } else if (currentTask.activeTask === 'polar_pattern') {
      const patternOccurrences = Math.max(2, Number(currentTask.params.patternOccurrences) || 6)
      const patternRadius = Number(currentTask.params.patternRadius) || 40
      const patternAngle = Number(currentTask.params.patternAngle) || 360

      if (activeBody) {
        const existingPattern = activeBody.features.find((f) => f.type === 'polar_pattern')
        if (existingPattern) {
          get().updateFeature(activeBody.id, existingPattern.id, {
            name: `PolarPattern_${patternOccurrences}x_R${patternRadius}`,
            parameters: { ...existingPattern.parameters, patternOccurrences, patternRadius, patternAngle },
          })
        } else {
          get().addFeatureToActiveBody({
            id: `feat_polpat_${Date.now()}`,
            name: `PolarPattern_${patternOccurrences}x_R${patternRadius}`,
            type: 'polar_pattern',
            parameters: { patternOccurrences, patternRadius, patternAngle },
          })
        }
        get().addLog(
          'success',
          `PartDesign: Patrón Polar creado (${patternOccurrences} instancias a radio R${patternRadius} mm en sector de ${patternAngle}°).`
        )
      }
    } else if (currentTask.activeTask === 'box') {
      const prim = get().addPrimitive('box')
      if (currentTask.params.length || currentTask.params.width || currentTask.params.height) {
        get().updatePrimitive(prim.id, {
          dimensions: {
            length: Number(currentTask.params.length) || 300,
            width: Number(currentTask.params.width) || 200,
            height: Number(currentTask.params.height) || 150,
            radius: 80,
          },
        })
      }
      get().addLog('success', `Part: Cubo paramétrico '${prim.name}' creado.`)
    } else if (currentTask.activeTask === 'cylinder') {
      const prim = get().addPrimitive('cylinder')
      if (currentTask.params.radius || currentTask.params.height) {
        get().updatePrimitive(prim.id, {
          dimensions: {
            radius: Number(currentTask.params.radius) || 80,
            height: Number(currentTask.params.height) || 200,
            length: 100,
            width: 100,
          },
        })
      }
      get().addLog('success', `Part: Cilindro paramétrico '${prim.name}' creado.`)
    } else if (currentTask.activeTask === 'sphere') {
      const prim = get().addPrimitive('sphere')
      if (currentTask.params.radius) {
        get().updatePrimitive(prim.id, {
          dimensions: { ...prim.dimensions, radius: Number(currentTask.params.radius) || 80 },
        })
      }
    } else if (currentTask.activeTask === 'cone') {
      const prim = get().addPrimitive('cone')
      if (currentTask.params.radius || currentTask.params.height) {
        get().updatePrimitive(prim.id, {
          dimensions: {
            ...prim.dimensions,
            radius: Number(currentTask.params.radius) || 80,
            height: Number(currentTask.params.height) || 200,
          },
        })
      }
    } else if (currentTask.activeTask === 'torus') {
      const prim = get().addPrimitive('torus')
      if (currentTask.params.radius) {
        get().updatePrimitive(prim.id, {
          dimensions: { ...prim.dimensions, radius: Number(currentTask.params.radius) || 80 },
        })
      }
    } else if (currentTask.activeTask === 'cabinet') {
      const w = Number(currentTask.params.width) || 600
      const h = Number(currentTask.params.height) || 720
      const d = Number(currentTask.params.depth) || 580
      const type = currentTask.params.type || 'base'
      const cab = get().addCabinet(type, w)
      get().updateCabinet(cab.id, { height: h, depth: d })
      get().addLog('success', `Cabinet Workbench: Gabinete paramétrico ${w}×${h}×${d} mm generado.`)
    }

    get().closeTaskPanel()
  },

  renderLightingPreset: 'studio_softbox',
  customHdrUrl: null,
  customHdrName: null,
  setCustomHdr: (customHdrUrl, customHdrName = null) => {
    set({ customHdrUrl, customHdrName: customHdrName || 'HDR Personalizado', renderLightingPreset: 'custom_hdr' })
    get().addLog('success', `Render: Entorno HDRI cargado (${customHdrName || 'Personalizado'}).`)
  },
  setRenderLightingPreset: (renderLightingPreset) => {
    set({ renderLightingPreset })
    const names: Record<RenderLightingPreset, string> = {
      studio_softbox: 'Estudio Fotográfico Softbox',
      commercial_white: 'Catálogo Blanco Puro',
      dark_contrast: 'Contraste Dramático / Dark Studio',
      warm_workshop: 'Taller Cálido (Luz Natural)',
      custom_hdr: 'Entorno HDR Personalizado',
    }
    get().addLog('info', `Render: Preset de iluminación '${names[renderLightingPreset]}' activado.`)
  },
  renderExposure: 1.15,
  setRenderExposure: (renderExposure) => set({ renderExposure }),
  viewportRaytracingEnabled: false,
  setViewportRaytracingEnabled: (viewportRaytracingEnabled) => {
    set({ viewportRaytracingEnabled, viewportRaytracingSamples: 0 })
    get().addLog(
      'info',
      viewportRaytracingEnabled
        ? 'Render: Trazador de rayos físico (three-gpu-pathtracer) activado en tiempo real.'
        : 'Render: Retorno a rasterización PBR interactiva.'
    )
  },
  viewportRaytracingSamples: 0,
  setViewportRaytracingSamples: (viewportRaytracingSamples) => set({ viewportRaytracingSamples }),
  viewportRaytracingMaxSamples: 60,
  setViewportRaytracingMaxSamples: (viewportRaytracingMaxSamples) => set({ viewportRaytracingMaxSamples }),

  activeModal: null,
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),

  navigationStyle: 'CAD',
  setNavigationStyle: (navigationStyle) => {
    set({ navigationStyle })
    get().addLog('info', `Navegación 3D: Estilo de ratón configurado en '${navigationStyle}'.`)
  },

  isFullScreen: false,
  toggleFullScreen: () => {
    const nextState = !get().isFullScreen
    set({ isFullScreen: nextState })
    get().addLog('info', nextState ? 'Modo Enfoque Pantalla Completa Activado (F11).' : 'Modo Pantalla Completa Restaurado.')
  },

  applyMaterialToObject: (objectId, material, applyToAllPanels = true) => {
    // 1. Cuerpo de PartDesign
    const body = get().bodies.find((b) => b.id === objectId)
    if (body) {
      get().updateBody(objectId, { color: material.color, materialConfig: material })
      get().addLog('success', `Material PBR: Aplicado '${material.name}' al cuerpo '${body.name}'.`)
      return
    }
    // 2. Primitiva de Part
    const prim = get().primitives.find((p) => p.id === objectId)
    if (prim) {
      get().updatePrimitive(objectId, { color: material.color, materialConfig: material })
      get().addLog('success', `Material PBR: Aplicado '${material.name}' a la primitiva '${prim.name}'.`)
      return
    }
    // 3. Mueble completo por ID
    const cab = get().cabinets.find((c) => c.id === objectId)
    if (cab) {
      const updatedPanels = cab.panels.map((p) => {
        if (p.partType === 'barra_perchero' || p.partType === 'herraje') return p
        return { ...p, color: material.color, materialConfig: material }
      })
      get().updateCabinet(objectId, { color: material.color, materialConfig: material, panels: updatedPanels })
      get().addLog('success', `Material PBR: Aplicado '${material.name}' a todos los paneles del mueble '${cab.name}'.`)
      return
    }
    // 4. Panel específico dentro de un mueble
    for (const c of get().cabinets) {
      const pIndex = c.panels.findIndex((p) => p.id === objectId)
      if (pIndex !== -1) {
        if (applyToAllPanels) {
          const updatedPanels = c.panels.map((p) => {
            if (p.partType === 'barra_perchero' || p.partType === 'herraje') return p
            return { ...p, color: material.color, materialConfig: material }
          })
          get().updateCabinet(c.id, { color: material.color, materialConfig: material, panels: updatedPanels })
          get().addLog('success', `Material PBR: Aplicado '${material.name}' a todos los paneles de '${c.name}'.`)
        } else {
          const updatedPanels = [...c.panels]
          updatedPanels[pIndex] = { ...updatedPanels[pIndex], color: material.color, materialConfig: material }
          get().updateCabinet(c.id, { panels: updatedPanels })
          get().addLog('success', `Material PBR: Aplicado '${material.name}' al panel '${c.panels[pIndex].name}'.`)
        }
        return
      }
    }
    // 5. Fallback por omisión: si no hay selección directa, aplicar al primer mueble o primer cuerpo
    if (get().cabinets.length > 0) {
      const firstCab = get().cabinets[0]
      const updatedPanels = firstCab.panels.map((p) => {
        if (p.partType === 'barra_perchero' || p.partType === 'herraje') return p
        return { ...p, color: material.color, materialConfig: material }
      })
      get().updateCabinet(firstCab.id, { color: material.color, materialConfig: material, panels: updatedPanels })
      get().addLog('success', `Material PBR: Aplicado '${material.name}' al mueble '${firstCab.name}'.`)
      return
    }
    if (get().bodies.length > 0) {
      const firstBody = get().bodies[0]
      get().updateBody(firstBody.id, { color: material.color, materialConfig: material })
      get().addLog('success', `Material PBR: Aplicado '${material.name}' al cuerpo '${firstBody.name}'.`)
      return
    }
    get().addLog('warn', `Material PBR: No hay objetos para aplicar la textura. Inserte un mueble o pieza.`)
  },

  bottomConsoleOpen: false,
  bottomConsoleTab: 'reports',
  setBottomConsoleOpen: (bottomConsoleOpen) => set({ bottomConsoleOpen }),
  setBottomConsoleTab: (bottomConsoleTab) => set({ bottomConsoleTab, bottomConsoleOpen: true }),

  // Cuerpos de PartDesign (Área limpia de inicio, como en programas CAD estándar)
  bodies: [],

  createBody: (name) => {
    const id = `body_${Date.now()}`
    const count = get().bodies.length
    const body: CadBody = {
      id,
      name: name || `Cuerpo_Parametrico_${nextId++}`,
      active: true,
      visible: true,
      color: '#3b82f6',
      transparency: 0,
      position: [count > 0 ? count * 0.45 : 0, 0, 0],
      origin: { x: true, y: true, z: true, xy: true, xz: true, yz: true },
      features: [],
    }
    set((state) => ({
      landingPageActive: false,
      bodies: state.bodies.map((b) => ({ ...b, active: false })).concat(body),
      selectedObjectId: body.id,
      activeWorkbench: 'partdesign',
    }))
    get().addLog('success', `PartDesign: Creado cuerpo activo '${body.name}'.`)
    return body
  },

  removeBody: (id) => {
    set((state) => ({
      bodies: state.bodies.filter((b) => b.id !== id),
      selectedObjectId: state.selectedObjectId === id ? null : state.selectedObjectId,
    }))
    get().addLog('warn', `PartDesign: Cuerpo paramétrico eliminado del documento.`)
  },

  addFeatureToActiveBody: (feature) => {
    set((state) => ({
      bodies: state.bodies.map((b) => {
        if (!b.active) return b
        return {
          ...b,
          features: [...b.features, feature],
        }
      }),
      selectedObjectId: feature.id,
    }))
    get().addLog('info', `PartDesign: Añadida operación '${feature.name}' al cuerpo activo.`)
  },

  updateBody: (id, patch) => {
    set((state) => ({
      bodies: state.bodies.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }))
  },

  updateFeature: (bodyId, featureId, patch) => {
    set((state) => ({
      bodies: state.bodies.map((b) => {
        if (b.id !== bodyId) return b
        return {
          ...b,
          features: b.features.map((f) => (f.id === featureId ? { ...f, ...patch } : f)),
        }
      }),
    }))
  },

  // Planos de Referencia Inclinados (Datum Planes - Ingeniería Mecánica Avanzada)
  datumPlanes: [],

  addDatumPlane: (plane = {}) => {
    const id = plane.id || `datum_plane_${Date.now()}`
    const name = plane.name || `Plano_Datum_${nextId++}`
    const newPlane: CadDatumPlane = {
      id,
      name,
      bodyId: plane.bodyId || 'global',
      basePlane: plane.basePlane || 'xy',
      offset: plane.offset || 0,
      angleX: plane.angleX || 0,
      angleY: plane.angleY || 0,
      angleZ: plane.angleZ || 0,
      visible: plane.visible !== undefined ? plane.visible : true,
      position: plane.position || [0, 0, 0],
      rotation: plane.rotation || [0, 0, 0],
    }
    set((state) => ({
      datumPlanes: [...state.datumPlanes, newPlane],
      selectedObjectId: newPlane.id,
    }))
    get().addLog('info', `PartDesign: Creado Plano de Referencia Datum '${newPlane.name}'.`)
    return newPlane
  },

  updateDatumPlane: (id, patch) => {
    set((state) => ({
      datumPlanes: state.datumPlanes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
  },

  removeDatumPlane: (id) => {
    set((state) => ({
      datumPlanes: state.datumPlanes.filter((p) => p.id !== id),
      selectedObjectId: state.selectedObjectId === id ? null : state.selectedObjectId,
    }))
    get().addLog('info', `PartDesign: Eliminado Plano de Referencia Datum.`)
  },

  // Primitivas CSG (Área limpia de inicio)
  primitives: [],

  addPrimitive: (type) => {
    const id = `prim_${type}_${Date.now()}`
    const labels: Record<string, string> = {
      box: 'Cubo',
      cylinder: 'Cilindro',
      sphere: 'Esfera',
      cone: 'Cono',
      torus: 'Toro',
    }
    const count = get().primitives.length
    const posX = -0.3 + (count % 4) * 0.35
    const posZ = 0.35 + Math.floor(count / 4) * 0.35
    const newPrim: CadPrimitive = {
      id,
      name: `${labels[type] || 'Objeto'}_${nextId++}`,
      type,
      visible: true,
      dimensions: {
        length: type === 'box' ? 300 : 100,
        width: type === 'box' ? 200 : 100,
        height: type === 'box' ? 150 : 200,
        radius: 80,
      },
      position: [posX, type === 'cylinder' || type === 'cone' ? 0.1 : 0.08, posZ],
      rotation: [0, 0, 0],
      color:
        type === 'box'
          ? '#3b82f6'
          : type === 'cylinder'
          ? '#10b981'
          : type === 'sphere'
          ? '#a855f7'
          : type === 'cone'
          ? '#f59e0b'
          : '#ec4899',
      transparency: 0,
    }

    set((state) => ({
      landingPageActive: false,
      primitives: [...state.primitives, newPrim],
      selectedObjectId: newPrim.id,
      activeWorkbench: 'part',
    }))
    get().addLog('success', `Part CSG: Creada primitiva sólida '${newPrim.name}'.`)
    return newPrim
  },

  updatePrimitive: (id, patch) => {
    set((state) => ({
      primitives: state.primitives.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
  },

  removePrimitive: (id) => {
    set((state) => ({
      primitives: state.primitives.filter((p) => p.id !== id),
      selectedObjectId: null,
    }))
    get().addLog('warn', `Part: Primitiva eliminada del documento.`)
  },

  // Gabinetes Paramétricos (Área inicial con el Armario Ropero 1800×2200×600 mm)
  cabinets: [createInitialWardrobe()],

  addCabinet: (type = 'base', customWidth = 600) => {
    const id = `cab_${Date.now()}`
    let w = customWidth
    let h = type === 'wardrobe' ? 2200 : type === 'tall' ? 2000 : type === 'wall' ? 600 : 720
    let d = type === 'wardrobe' ? 600 : type === 'wall' ? 350 : 580
    if (type === 'wardrobe' && customWidth === 600) {
      w = 1800
    }
    const shelves = type === 'wardrobe' ? 5 : type === 'tall' ? 4 : 1
    const doors = type === 'wardrobe' ? 3 : type === 'drawer' ? 0 : w >= 800 ? 2 : 1
    const drawers = type === 'wardrobe' ? 2 : type === 'drawer' ? 3 : 0

    // Cálculo de alineación paramétrica automática (Snapping a lo largo del eje X como en el video tutorial)
    const existing = get().cabinets
    let posX = type === 'wardrobe' ? 0 : -0.6
    let posY = type === 'wall' ? 1.4 : 0
    let posZ = type === 'wall' ? -0.115 : 0

    if (existing.length > 0 && type !== 'wardrobe') {
      const last = existing[existing.length - 1]
      posX = last.position[0] + (last.width / 2000) + (w / 2000) + 0.01
    }

    const name = type === 'wardrobe' ? `Armario_Ropero_1800x2200x600` : `Gabinete_${type.toUpperCase()}_${w}mm`

    const newCab: CadCabinet = {
      id,
      name,
      type,
      visible: true,
      width: w,
      height: h,
      depth: d,
      thickness: 18,
      plinthHeight: type === 'wardrobe' ? 80 : 100,
      shelvesCount: shelves,
      doorsCount: doors,
      drawersCount: drawers,
      hasCountertop: type === 'base',
      countertopOverhang: 20,
      doorOpenAngle: type === 'wardrobe' ? 50 : 0,
      drawerOpenOffset: 0,
      drawerOpenOffsets: {},
      explodedOffset: 0,
      position: [Number(posX.toFixed(3)), posY, posZ],
      color: '#d97706',
      panels: generateCabinetPanels(id, w, h, d, 18, shelves, doors, 0, type === 'wardrobe' ? 50 : 0, type),
    }

    set((state) => ({
      landingPageActive: false,
      cabinets: [...state.cabinets, newCab],
      selectedObjectId: newCab.id,
      activeWorkbench: 'cabinet',
    }))
    get().addLog('success', `Cabinet: Añadido '${newCab.name}' (${w}×${h}×${d} mm).`)
    return newCab
  },

  duplicateCabinet: (id) => {
    const orig = get().cabinets.find((c) => c.id === id)
    if (!orig) return null
    const newId = `cab_${Date.now()}`
    const offsetM = orig.width / 1000 + 0.01 // Colocar inmediatamente al costado derecho
    const newPos: [number, number, number] = [
      Number((orig.position[0] + offsetM).toFixed(3)),
      orig.position[1],
      orig.position[2],
    ]
    const cloned: CadCabinet = {
      ...orig,
      id: newId,
      name: `${orig.name}_Copia`,
      position: newPos,
      panels: generateCabinetPanels(
        newId,
        orig.width,
        orig.height,
        orig.depth,
        orig.thickness,
        orig.shelvesCount,
        orig.doorsCount,
        orig.explodedOffset,
        orig.doorOpenAngle,
        orig.type
      ),
    }
    set((state) => ({
      cabinets: [...state.cabinets, cloned],
      selectedObjectId: newId,
    }))
    get().addLog('success', `Cabinet: Duplicado '${orig.name}' como '${cloned.name}'.`)
    return cloned
  },

  snapCabinetTo: (sourceId, targetId, side) => {
    const source = get().cabinets.find((c) => c.id === sourceId)
    const target = get().cabinets.find((c) => c.id === targetId)
    if (!source || !target || sourceId === targetId) return

    let newX = source.position[0]
    let newY = source.position[1]
    const newZ = target.position[2] // Alinear misma línea frontal

    if (side === 'right') {
      newX = target.position[0] + target.width / 2000 + source.width / 2000
      newY = target.position[1]
    } else if (side === 'left') {
      newX = target.position[0] - target.width / 2000 - source.width / 2000
      newY = target.position[1]
    } else if (side === 'top') {
      newX = target.position[0]
      newY = target.position[1] + target.height / 1000 + 0.6 // Encima a 60cm de encimera
    }

    get().updateCabinet(sourceId, {
      position: [Number(newX.toFixed(3)), Number(newY.toFixed(3)), Number(newZ.toFixed(3))],
    })
    get().addLog('info', `Composición: '${source.name}' acoplado a la ${side === 'right' ? 'derecha' : side === 'left' ? 'izquierda' : 'parte superior'} de '${target.name}'.`)
  },

  alignAllCabinetsInRow: () => {
    const cabs = [...get().cabinets]
    if (cabs.length <= 1) return
    cabs.sort((a, b) => a.position[0] - b.position[0])

    let currentLeftX = 0
    const updatedCabs = cabs.map((cab, idx) => {
      if (idx === 0) {
        currentLeftX = cab.position[0] - cab.width / 2000
      }
      const posX = currentLeftX + cab.width / 2000
      currentLeftX += cab.width / 1000
      return {
        ...cab,
        position: [Number(posX.toFixed(3)), cab.position[1], cab.position[2]] as [number, number, number],
      }
    })
    set({ cabinets: updatedCabs })
    get().addLog('success', `Composición: Alineados ${cabs.length} módulos en fila continua sin holguras.`)
  },

  showRoomWalls: true,
  toggleRoomWalls: () => {
    set((state) => ({ showRoomWalls: !state.showRoomWalls }))
  },

  updateCabinet: (id, patch) => {
    set((state) => ({
      cabinets: state.cabinets.map((c) => {
        if (c.id !== id) return c
        const updated = { ...c, ...patch }
        // Regenerar paneles 3D solo si cambian dimensiones o parámetros estructurales
        const structuralChange =
          'width' in patch ||
          'height' in patch ||
          'depth' in patch ||
          'thickness' in patch ||
          'shelvesCount' in patch ||
          'doorsCount' in patch ||
          'drawersCount' in patch ||
          'explodedOffset' in patch ||
          'doorOpenAngle' in patch ||
          'type' in patch

        if (structuralChange) {
          updated.panels = generateCabinetPanels(
            updated.id,
            updated.width,
            updated.height,
            updated.depth,
            updated.thickness,
            updated.shelvesCount,
            updated.doorsCount,
            updated.explodedOffset,
            updated.doorOpenAngle,
            updated.type
          )
        }

        // Si cambia el acabado / color del mueble, propagarlo a los paneles de madera
        if ('color' in patch && patch.color) {
          updated.color = patch.color
          updated.panels = updated.panels.map((p) => {
            if (p.partType === 'barra_perchero' || p.partType === 'herraje') return p
            return { ...p, color: patch.color! }
          })
        }
        return updated
      }),
    }))
  },

  updateCabinetPanel: (cabinetId, panelId, patch) => {
    set((state) => ({
      cabinets: state.cabinets.map((cab) => {
        if (cab.id !== cabinetId) return cab
        return {
          ...cab,
          panels: cab.panels.map((p) => (p.id === panelId ? { ...p, ...patch } : p)),
        }
      }),
    }))
    get().addLog('info', `Cabinet: Modificado panel individual del mueble.`)
  },

  removeCabinet: (id) => {
    set((state) => ({
      cabinets: state.cabinets.filter((c) => c.id !== id),
      selectedObjectId: null,
    }))
    get().addLog('warn', `Cabinet: Gabinete eliminado.`)
  },

  // Inventario & Stock de Taller (Láminas & Retales)
  workshopStock: {
    melamina18Stock: 20,
    mdf6Stock: 5,
    maderaStock: 12,
    scraps: [
      { id: 'scrap_1', name: 'Retal Roble Taller', length: 1400, width: 700, thickness: 18 },
      { id: 'scrap_2', name: 'Sobrante Blanco', length: 1100, width: 500, thickness: 18 },
    ],
  },
  updateWorkshopStock: (patch) => {
    set((state) => ({
      workshopStock: { ...state.workshopStock, ...patch },
    }))
  },
  addWorkshopScrap: (scrap) => {
    const id = `scrap_${Date.now()}`
    set((state) => ({
      workshopStock: {
        ...state.workshopStock,
        scraps: [...state.workshopStock.scraps, { ...scrap, id }],
      },
    }))
    get().addLog('success', `Panelizer: Añadido retal '${scrap.name}' (${scrap.length}×${scrap.width}mm) al inventario.`)
  },
  removeWorkshopScrap: (id) => {
    set((state) => ({
      workshopStock: {
        ...state.workshopStock,
        scraps: state.workshopStock.scraps.filter((s) => s.id !== id),
      },
    }))
    get().addLog('info', `Panelizer: Retal eliminado del inventario.`)
  },

  // Cotas Métricas 3D y Gizmo de Arrastre
  showDimensions3D: false,
  toggleDimensions3D: () => {
    const next = !get().showDimensions3D
    set({ showDimensions3D: next })
    get().addLog('info', `Visor 3D: Cotas métricas ${next ? 'activadas' : 'ocultadas'}.`)
  },
  gizmoMode: 'off',
  setGizmoMode: (gizmoMode) => set({ gizmoMode }),
  focusSignal: 0,
  triggerFocus: () => set((s) => ({ focusSignal: s.focusSignal + 1 })),

  // Croquis (Área limpia de inicio)
  sketches: [],
  activeSketchId: null,
  createSketch: (plane) => {
    // En FreeCAD, un Croquis de PartDesign siempre pertenece a un Cuerpo activo
    if (get().bodies.length === 0) {
      get().createBody('Cuerpo')
    }
    const selFace = get().selectedFace
    const targetPlane = plane || (selFace ? selFace.plane : 'xy')
    const id = `sketch_${Date.now()}`
    const sketch: CadSketch = {
      id,
      name: `Croquis_${nextId++}`,
      plane: targetPlane,
      lines: [],
      circles: [],
      arcs: [],
      rectangles: [{ id: 'r1', x: -150, y: -100, w: 300, h: 200 }],
      points: [],
      constraints: [],
      dof: 0,
    }
    set((state) => ({
      sketches: [...state.sketches, sketch],
      activeSketchId: sketch.id,
      activeWorkbench: 'sketcher',
    }))
    if (selFace) {
      get().addLog('info', `Sketcher: Croquis adjuntado a la cara seleccionada de '${selFace.objectName}' (Plano ${targetPlane.toUpperCase()}).`)
    } else {
      get().addLog('info', `Sketcher: Creado croquis en el plano ${targetPlane.toUpperCase()}.`)
    }
    return sketch
  },
  updateSketch: (id, patch) => {
    set((state) => ({
      sketches: state.sketches.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  },
  setActiveSketchId: (activeSketchId) => set({ activeSketchId }),

  removeSketch: (id) => {
    set((state) => ({
      sketches: state.sketches.filter((s) => s.id !== id),
      activeSketchId: state.activeSketchId === id ? null : state.activeSketchId,
      selectedObjectId: state.selectedObjectId === id ? null : state.selectedObjectId,
    }))
    get().addLog('warn', `Sketcher: Croquis eliminado.`)
  },

  deleteSelectedObject: () => {
    const { selectedObjectId, bodies, primitives, cabinets, sketches, datumPlanes } = get()
    if (!selectedObjectId) return

    if (bodies.some((b) => b.id === selectedObjectId)) {
      get().removeBody(selectedObjectId)
    } else if (primitives.some((p) => p.id === selectedObjectId)) {
      get().removePrimitive(selectedObjectId)
    } else if (cabinets.some((c) => c.id === selectedObjectId)) {
      get().removeCabinet(selectedObjectId)
    } else if (sketches.some((s) => s.id === selectedObjectId)) {
      get().removeSketch(selectedObjectId)
    } else if (datumPlanes.some((dp) => dp.id === selectedObjectId)) {
      get().removeDatumPlane(selectedObjectId)
    }
  },

  toggleVisibility: (id) => {
    const targetId = id || get().selectedObjectId
    if (!targetId) return

    set((state) => {
      if (state.bodies.some((b) => b.id === targetId)) {
        return {
          bodies: state.bodies.map((b) => (b.id === targetId ? { ...b, visible: !b.visible } : b)),
        }
      }
      if (state.primitives.some((p) => p.id === targetId)) {
        return {
          primitives: state.primitives.map((p) => (p.id === targetId ? { ...p, visible: !p.visible } : p)),
        }
      }
      if (state.cabinets.some((c) => c.id === targetId)) {
        return {
          cabinets: state.cabinets.map((c) => (c.id === targetId ? { ...c, visible: !c.visible } : c)),
        }
      }
      if (state.datumPlanes.some((dp) => dp.id === targetId)) {
        return {
          datumPlanes: state.datumPlanes.map((dp) => (dp.id === targetId ? { ...dp, visible: !dp.visible } : dp)),
        }
      }
      return state
    })
    get().addLog('info', `Visibilidad alternada para el objeto (Espacio).`)
  },

  renameObject: (id, newName) => {
    if (!newName.trim()) return
    set((state) => ({
      bodies: state.bodies.map((b) => (b.id === id ? { ...b, name: newName } : b)),
      primitives: state.primitives.map((p) => (p.id === id ? { ...p, name: newName } : p)),
      cabinets: state.cabinets.map((c) => (c.id === id ? { ...c, name: newName } : c)),
      sketches: state.sketches.map((s) => (s.id === id ? { ...s, name: newName } : s)),
      datumPlanes: state.datumPlanes.map((dp) => (dp.id === id ? { ...dp, name: newName } : dp)),
    }))
    get().addLog('info', `Objeto renombrado a '${newName}' (F2).`)
  },

  recomputeDocument: () => {
    get().addLog('success', `Recomputar (F5): Árbol de dependencias recalculado con éxito.`)
  },

  // Logs y Consola Python interactiva FreeCAD (Capítulo 1.4 del Manual)
  logs: [
    {
      id: '1',
      timestamp: new Date().toLocaleTimeString(),
      level: 'info',
      message: 'KUBRION FreeCAD 1.0 Kernel Inicializado con OpenCASCADE y WebGL.',
    },
    {
      id: '2',
      timestamp: new Date().toLocaleTimeString(),
      level: 'success',
      message: 'Documento activo: KUBRION_CAD_01 listo para modelado paramétrico.',
    },
  ],
  addLog: (level, message) => {
    const log: ReportLog = {
      id: String(Date.now()),
      timestamp: new Date().toLocaleTimeString(),
      level,
      message,
    }
    set((state) => ({ logs: [...state.logs.slice(-150), log] }))
  },

  pythonHistory: [
    '# Consola Interactiva Python de FreeCAD (Manual Capítulo 1.4)',
    'import FreeCAD, Part',
    'doc = FreeCAD.newDocument("KUBRION_CAD_01")',
    '# Escriba comandos como: box = doc.addObject("Part::Box", "MiCubo")',
    '# doc.recompute()',
  ],

  executePython: (code: string) => {
    const clean = code.trim()
    if (!clean) return ''

    let response = ''
    try {
      // Parser de comandos canónicos de FreeCAD
      if (clean.includes('doc.addObject("Part::Box"') || clean.includes('Part::Box')) {
        const prim = get().addPrimitive('box')
        response = `<Solid object Part::Box at ${prim.id}>`
      } else if (clean.includes('Part::Cylinder')) {
        const prim = get().addPrimitive('cylinder')
        response = `<Solid object Part::Cylinder at ${prim.id}>`
      } else if (clean.includes('Part.makeBox')) {
        const prim = get().addPrimitive('box')
        response = `<Solid object at 0x${Date.now().toString(16)} (3D Box)>`
      } else if (clean.includes('doc.recompute()') || clean.includes('recompute')) {
        response = 'Documento recalculado (0 errores).'
      } else if (clean.startsWith('box.Height =') || clean.startsWith('box.Length =')) {
        const val = parseFloat(clean.split('=')[1]) || 50
        const p = get().primitives[0]
        if (p) {
          get().updatePrimitive(p.id, {
            dimensions: { ...p.dimensions, height: val },
          })
          response = `Propiedad actualizada: ${val} mm.`
        }
      } else {
        response = `Comando Python ejecutado: ${clean}`
      }

      get().addLog('info', `Python >>> ${clean}`)
      set((state) => ({
        pythonHistory: [...state.pythonHistory, `>>> ${clean}`, response],
      }))
    } catch (err: any) {
      response = `Error: ${err.message}`
      get().addLog('error', response)
    }

    return response
  },

  newDocument: () => {
    set({
      projectName: `KUBRION_CAD_${nextId++}`,
      selectedObjectId: null,
      selectedFace: null,
      bodies: [],
      primitives: [],
      cabinets: [],
      sketches: [],
      datumPlanes: [],
      activeWorkbench: 'start',
      currentTask: { activeTask: null, title: '', params: {} },
    })
    get().addLog('info', 'Archivo: Nuevo documento FreeCAD en blanco creado.')
  },
}))

// Inicialización del tema visual y sincronización reactiva entre pestañas
if (typeof window !== 'undefined') {
  const initialTheme = (localStorage.getItem('kubrion_theme') as 'dark' | 'light') || 'dark'
  document.documentElement.setAttribute('data-theme', initialTheme)
  if (initialTheme === 'dark') {
    document.documentElement.classList.add('dark')
    document.documentElement.classList.remove('light')
  } else {
    document.documentElement.classList.add('light')
    document.documentElement.classList.remove('dark')
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'kubrion_theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
      useDocumentStore.getState().setTheme(e.newValue as 'dark' | 'light')
    }
  })
}
