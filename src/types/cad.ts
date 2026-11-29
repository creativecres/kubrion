/**
 * KUBRION CAD Engine Type Definitions (FreeCAD 1.0 Architecture)
 * Fully compliant with FreeCAD 1.0 PartDesign, Part CSG, Sketcher, and Cabinet Workbench
 */

export type WorkbenchId =
  | 'start'
  | 'partdesign'
  | 'sketcher'
  | 'part'
  | 'cabinet'
  | 'assembly'
  | 'techdraw'
  | 'spreadsheet'
  | 'draft'
  | 'bim'
  | 'fem'
  | 'cam'
  | 'mesh'
  | 'render'
  | 'inspection'

export interface WorkbenchMeta {
  id: WorkbenchId
  name: string
  shortName: string
  icon: string
  description: string
  category: 'FreeCAD Núcleo Mecánico' | 'Módulo Especializado FreeCAD' | 'Fabricación & Fabricación Digital' | 'Ingeniería, Análisis & Arquitectura'
}

export type ViewOrientation =
  | 'isometric'
  | 'front'
  | 'top'
  | 'right'
  | 'rear'
  | 'bottom'
  | 'left'

export type DisplayMode = 'shaded' | 'wireframe' | 'shaded_edges'

// --- CSG Primitives ---
export type PrimitiveType = 'box' | 'cylinder' | 'sphere' | 'cone' | 'torus'

// --- Estilos de Navegación 3D y Ratón (Estándar FreeCAD Cap. 1.2.4.2) ---
export type NavigationStyle = 'CAD' | 'Blender' | 'Touchpad' | 'OpenCascade'

// --- Configuración de Materiales y Texturas PBR (Poliigon / 3DTextures / LuxCore) ---
export interface PbrMaterialConfig {
  id?: string
  name: string
  color: string                // Color base hexadecimal (#e2ba86, #b0b5bc, etc.)
  roughness: number            // 0.0 (espejo/pulido) a 1.0 (mate rugoso)
  metalness: number            // 0.0 (madera/dieléctrico) a 1.0 (metal puro)
  mapUrl?: string              // Textura difusa / albedo (JPG, PNG, WebP)
  normalMapUrl?: string        // Mapa de relieve / normales
  roughnessMapUrl?: string     // Mapa de rugosidad
  tileX?: number               // Repetición UV en X (tiling)
  tileY?: number               // Repetición UV en Y (tiling)
  rotation?: number            // Rotación UV en grados
}

export interface CadPrimitive {
  id: string
  name: string
  type: PrimitiveType
  visible: boolean
  dimensions: {
    length: number // en mm (e.g. 500)
    width: number  // en mm (e.g. 350)
    height: number // en mm (e.g. 200)
    radius?: number // en mm (e.g. 80)
    radius2?: number
  }
  position: [number, number, number] // [X, Y, Z] en metros para Three.js o mm
  rotation: [number, number, number] // [Euler X, Y, Z] en rad o deg
  color: string
  transparency?: number // 0 a 1
  materialConfig?: PbrMaterialConfig
}

// --- PartDesign Features ---
export type FeatureType =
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

export type ActiveModalType =
  | FeatureType
  | 'about'
  | 'export'
  | 'hardware_library'
  | 'nesting_cut_map'
  | 'shortcuts'
  | 'materials'
  | 'render_output'
  | 'cost_budget'
  | null

export type RenderLightingPreset = 'studio_softbox' | 'commercial_white' | 'dark_contrast' | 'warm_workshop' | 'custom_hdr'

export interface CadDatumPlane {
  id: string
  name: string
  bodyId: string
  basePlane: 'xy' | 'xz' | 'yz'
  offset: number      // mm desplazamiento sobre la normal
  angleX: number      // deg inclinación eje X
  angleY: number      // deg inclinación eje Y
  angleZ: number      // deg inclinación eje Z
  position: [number, number, number] // [X, Y, Z] en metros
  rotation: [number, number, number] // [Euler X, Y, Z] en rad
  visible: boolean
}

export interface CadFeature {
  id: string
  name: string
  type: FeatureType
  sketchId?: string
  parameters: {
    length?: number     // mm
    depth?: number      // mm
    diameter?: number   // mm
    radius?: number     // mm
    size?: number       // mm
    angle?: number      // deg
    symmetric?: boolean
    reversed?: boolean
    width?: number      // mm
    height?: number     // mm
    // --- Para Barrido Tubular (Pipe / Sweep) ---
    pipeRadius?: number       // mm radio exterior (e.g. 14mm para Ø28mm)
    pipeThickness?: number    // mm espesor de pared (e.g. 1.2mm)
    pipeLength?: number       // mm longitud del tubo
    pipeCurvature?: number    // mm deflexión / curvatura 3D
    pipeHollow?: boolean      // true si es hueco
    // --- Para Simetría (Mirror) ---
    mirrorPlane?: 'xy' | 'xz' | 'yz' | string // plano de simetría
    // --- Para Plano de Referencia (Datum Plane) ---
    datumPlaneId?: string
    planeOffset?: number
    planeAngleX?: number
    planeAngleY?: number
    planeAngleZ?: number
    // --- Para Patrones de Duplicación (Linear & Polar Patterns - Mecánica de Motor) ---
    patternOccurrences?: number   // N número de repeticiones (e.g. 6 aletas o 4 tornillos)
    patternSpacing?: number       // d mm distancia entre instancias (e.g. 12mm)
    patternDirection?: 'x' | 'y' | 'z' // dirección del vector lineal
    patternAngle?: number         // deg ángulo total de rotación (e.g. 360deg)
    patternRadius?: number        // mm radio del círculo de pernos (PCD)
    // --- Para Taladros Normalizados ISO Metric ---
    holeStandard?: 'ISO_METRIC' | 'CUSTOM'
    holeThread?: 'M3' | 'M4' | 'M5' | 'M6' | 'M8' | 'M10' | 'M12' | 'M16'
    holeType?: 'simple' | 'countersunk' | 'counterbored'
    counterboreDiameter?: number  // mm
    counterboreDepth?: number     // mm
  }
  position?: [number, number, number]
  color?: string
}

// --- PartDesign Body ---
export interface CadBody {
  id: string
  name: string
  active: boolean
  visible: boolean
  color: string
  transparency?: number
  materialConfig?: PbrMaterialConfig
  origin: {
    x: boolean
    y: boolean
    z: boolean
    xy: boolean
    xz: boolean
    yz: boolean
  }
  position: [number, number, number]
  features: CadFeature[]
}

// --- Cabinet / Furniture Workbench (Tutorial de Gabinetes & Cocinas Paramétricas) ---
export interface CabinetPanel {
  id: string
  name: string
  materialConfig?: PbrMaterialConfig
  partType:
    | 'lateral_izq'
    | 'lateral_der'
    | 'suelo'
    | 'techo'
    | 'trasera'
    | 'estante'
    | 'puerta'
    | 'cajon'
    | 'encimera'
    | 'division_vertical'
    | 'barra_perchero'
    | 'herraje'
  length: number // mm
  width: number  // mm
  thickness: number // mm (e.g. 18mm)
  position: [number, number, number]
  rotation: [number, number, number]
  color: string
  visible: boolean
  edgeBanding?: {
    top: boolean
    bottom: boolean
    left: boolean
    right: boolean
  }
}

export interface CadCabinet {
  id: string
  name: string
  type: 'base' | 'wall' | 'tall' | 'drawer' | 'countertop' | 'wardrobe'
  visible: boolean
  // Dimensiones exteriores (mm)
  width: number
  height: number
  depth: number
  thickness: number // e.g. 18mm
  plinthHeight: number // zócalo / patas (e.g. 100mm)
  // Componentes interiores
  shelvesCount: number
  doorsCount: number
  drawersCount: number
  hasCountertop: boolean
  countertopOverhang: number // voladizo mm
  // Controles dinámicos
  doorOpenAngle: number // 0 a 90 grados
  drawerOpenOffset?: number // 0 a 350 mm (desplazamiento general de apertura de cajones)
  drawerOpenOffsets?: Record<string, number> // Apertura individual por ID de cada cajón (ej. { cajon_1: 300, cajon_2: 0 })
  explodedOffset: number // 0 a 150mm vista explosionada
  // Posición en el espacio CAD
  position: [number, number, number]
  color: string
  materialConfig?: PbrMaterialConfig
  panels: CabinetPanel[]
}

// --- Inventario y Stock de Taller (Láminas, Tableros & Retales) ---
export interface StockScrap {
  id: string
  name: string
  length: number // mm
  width: number  // mm
  thickness: number // mm
  materialGroup?: string
}

export interface WorkshopStock {
  melamina18Stock: number // Láminas completas 18mm disponibles
  mdf6Stock: number       // Tableros traseras 6mm disponibles
  maderaStock: number     // Tablas de madera maciza disponibles
  scraps: StockScrap[]    // Retales / sobrantes de taller disponibles
}

// --- Sketcher 2D Entities & Constraints ---
export interface SketchLine {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface SketchCircle {
  id: string
  cx: number
  cy: number
  r: number
}

export interface SketchArc {
  id: string
  cx: number
  cy: number
  r: number
  startAngle: number
  endAngle: number
}

export interface SketchRect {
  id: string
  x: number
  y: number
  w: number
  h: number
  isSlot?: boolean
}

export interface SketchPoint {
  id: string
  x: number
  y: number
}

export interface SketchConstraint {
  id: string
  type:
    | 'coincident'
    | 'horizontal'
    | 'vertical'
    | 'parallel'
    | 'perpendicular'
    | 'tangent'
    | 'equal'
    | 'distanceX'
    | 'distanceY'
    | 'distance'
    | 'radius'
    | 'angle'
  entityIds: string[]
  value?: number
}

export interface CadSketch {
  id: string
  name: string
  plane: 'xy' | 'xz' | 'yz' | string
  datumPlaneId?: string
  lines: SketchLine[]
  circles: SketchCircle[]
  arcs: SketchArc[]
  rectangles: SketchRect[]
  points: SketchPoint[]
  constraints: SketchConstraint[]
  dof: number // Grados de libertad (0 = Totalmente restringido)
}

// --- Report Console Logs ---
export interface ReportLog {
  id: string
  timestamp: string
  level: 'info' | 'warn' | 'error' | 'success'
  message: string
}
