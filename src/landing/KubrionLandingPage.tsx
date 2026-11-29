import { useState } from 'react'
import { useDocumentStore, WORKBENCHES } from '../core/documentStore'
import type { WorkbenchId } from '../types/cad'
import { Landing3DViewer } from './Landing3DViewer'
import KineticGrid from '@/components/ui/kinetic-grid'

export function KubrionLandingPage() {
  const setLandingPageActive = useDocumentStore((s) => s.setLandingPageActive)
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const openModal = useDocumentStore((s) => s.openModal)
  const theme = useDocumentStore((s) => s.theme)

  // Filtro de categorías para bancos de trabajo
  const [filterCategory, setFilterCategory] = useState<'all' | 'mechanical' | 'drawing' | 'wood' | 'analysis'>('all')

  // Estado del acordeón de preguntas frecuentes
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  // Lanzador rápido de bancos de trabajo
  const handleLaunchWorkbench = (wbId: WorkbenchId) => {
    const targetWb = (wbId as string) === 'panelizer' ? 'cabinet' : wbId
    setActiveWorkbench(targetWb as WorkbenchId)
    setLandingPageActive(false)
  }

  // Galería de Proyectos Reales ("¿Qué puedes diseñar y fabricar con Kubrion?")
  const projectShowcase = [
    {
      title: 'Mobiliario Modular & Armarios a Medida',
      category: 'Carpintería & Mobiliario',
      icon: '🗄️',
      badge: 'Cabinet & Panelizer',
      color: 'amber',
      description: 'Diseño paramétrico de armarios roperos, vestidores, alacenas y cocinas. Define altura, ancho, fondo, baldas y cajones con herrajes integrados.',
      highlights: [
        'Apertura 3D interactiva de puertas y cajones (Espacio / Clic)',
        'Despiece milimétrico automatizado con canteado',
        'Exportación directa a Microsoft Excel (.xlsx) y CSV',
        'Planos técnicos ISO automáticos de sección interior y alzado'
      ],
      actionLabel: 'Abrir Diseñador de Mobiliario',
      targetWb: 'cabinet' as WorkbenchId,
    },
    {
      title: 'Cuadros de Bicicleta & Estructuras Tubulares',
      category: 'Mecánica & Chasis',
      icon: '🚲',
      badge: 'Sketcher + PartDesign',
      color: 'cyan',
      description: 'Bocetado de geometrías de cuadros de bicicleta y chasis de tubos con ángulos y distancias paramétricas estrictamente acotadas.',
      highlights: [
        'Solver 2D con restricciones de coincidencia y ángulo',
        'Extrusión de tubos circulares e hidroformados (Pad)',
        'Cortes de inglete y uniones booleanas de precisión (Part CSG)',
        'Exportación a tubo láser CNC en formato STEP AP214'
      ],
      actionLabel: 'Diseñar en Croquis 2D',
      targetWb: 'sketcher' as WorkbenchId,
    },
    {
      title: 'Motores de Moto, Cárteres y Piezas Mecánicas',
      category: 'Mecánica de Precisión',
      icon: '🏍️',
      badge: 'PartDesign B-Rep',
      color: 'blue',
      description: 'Modelado sólido de bloques de motor, cilindros con aletas de refrigeración, pistones, engranajes, bridas y ejes de transmisión.',
      highlights: [
        'Operaciones de extrusión Pad y vaciado Pocket interior',
        'Taladros avellanados métricos y roscados normalizados (Hole)',
        'Redondeos (Fillet) y chaflanes (Chamfer) anti-rotura',
        'Selección de caras planas para nuevos croquis derivados'
      ],
      actionLabel: 'Modelar Piezas Mecánicas',
      targetWb: 'partdesign' as WorkbenchId,
    },
    {
      title: 'Planos Técnicos Normalizados para Taller',
      category: 'Documentación Técnica',
      icon: '📑',
      badge: 'TechDraw ISO-7200',
      color: 'emerald',
      description: 'Láminas de dibujo técnico reglamentarias (ISO A4 / A3) para entregar al operario de taller o al centro de mecanizado con cotas claras.',
      highlights: [
        'Vistas de Sección Interior y Alzado Exterior',
        'Acotación milimétrica automática de conjunto y detalle',
        'Cajetín técnico normalizado con escala, tolerancias y autor',
        'Exportación a SVG vectorial e impresión limpia en PDF'
      ],
      actionLabel: 'Ver Lámina de Planos',
      targetWb: 'techdraw' as WorkbenchId,
    },
    {
      title: 'Optimización de Corte 2D en Tableros (Nesting)',
      category: 'Producción & Ahorro',
      icon: '🪵',
      badge: 'Nesting Industrial >88%',
      color: 'orange',
      description: 'Algoritmo de guillotina 2D para distribuir piezas en tableros comerciales de melamina o madera maciza con mínimo desperdicio.',
      highlights: [
        'Aprovechamiento comprobado superior al 88%',
        'Parámetro de ancho de disco de sierra (Saw Kerf 3.2 - 4.5 mm)',
        'Consideración de orientación de veta del material',
        'Detección y rotulado de retales reutilizables para taller'
      ],
      actionLabel: 'Ver Optimizador de Corte',
      targetWb: 'cabinet' as WorkbenchId,
    },
    {
      title: 'Render Fotorrealista GPU & Texturizado PBR',
      category: 'Materiales & Presentación',
      icon: '📸',
      badge: 'Path-Tracing & Cycles 8K',
      color: 'purple',
      description: 'Motor fotorrealista tri-nivel con iluminación física de estudio, trazado de rayos progresivo en navegador (three-gpu-pathtracer) y conector de producción para Blender Cycles con aceleración OptiX RTX y denoiser Intel OIDN.',
      highlights: [
        'Trazado de rayos físico progresivo en vivo en navegador con three-gpu-pathtracer',
        'Bridge de producción para Blender Cycles con scripts Python automatizados (4K y 8K)',
        'Denoising por IA neuronal (Intel OpenImageDenoise / OptiX) para imágenes sin grano',
        'Texturas PBR arrastrables con relieve de veta y herrajes metálicos reflectantes'
      ],
      actionLabel: 'Abrir Motor de Render',
      targetWb: 'render' as WorkbenchId,
    },
    {
      title: 'Presupuestos & Escandallo BOM Industrial en Tiempo Real',
      category: 'Costes, Fabricación & Venta',
      icon: '💰',
      badge: 'Escandallo BOM Automático',
      color: 'emerald',
      description: 'Presupuestación instantánea del coste de fabricación y venta: tableros (€/m²), metros de canto PVC, herrajes técnicos Blum/Hettich, horas de taller CNC y márgenes comerciales calculados al segundo.',
      highlights: [
        'Desglose inteligente por partidas: tableros, cantos, herrajes y mecanizado',
        'Margen comercial (%) y beneficio neto ajustables en tiempo real',
        'Exportación inmediata de la lista de despiece a Excel (.xlsx) y CSV',
        'Full-Page Studio inmersivo para presentación técnica directa a clientes'
      ],
      actionLabel: 'Calcular Costes & Presupuesto',
      targetWb: 'cabinet' as WorkbenchId,
    },
  ]

  // Directorio Completo de Bancos de Trabajo
  const workbenchesList: Array<{
    id: WorkbenchId
    name: string
    category: 'mechanical' | 'drawing' | 'wood' | 'analysis'
    badge: string
    color: string
    icon: string
    summary: string
    features: string[]
  }> = [
    {
      id: 'partdesign',
      name: 'PartDesign (Sólidos Paramétricos)',
      category: 'mechanical',
      badge: 'B-Rep / OpenCASCADE',
      color: 'blue',
      icon: '⚙️',
      summary: 'Diseño mecánico de piezas sólidas individuales basadas en operaciones constructivas con árbol de dependencias.',
      features: ['Extrusión Pad & Vaciado Pocket', 'Taladros métricos normalizados (Hole)', 'Redondeos (Fillet) y Chaflanes (Chamfer)', 'Attachment MapMode en caras']
    },
    {
      id: 'sketcher',
      name: 'Sketcher (Croquis 2D)',
      category: 'drawing',
      badge: 'Solver Geométrico',
      color: 'cyan',
      icon: '📐',
      summary: 'Croquizador paramétrico 2D de alta precisión con resolución de restricciones geométricas y dimensionales en tiempo real.',
      features: ['Líneas, rectángulos, ranuras (slots) y círculos', 'Restricciones de coincidencia, H/V y distancias', 'Cálculo de Grados de Libertad (DoF) en vivo', 'Navegación unificada con clic derecho (Pan)']
    },
    {
      id: 'part',
      name: 'Part (Primitivas & CSG)',
      category: 'mechanical',
      badge: 'Constructive Solid Geometry',
      color: 'amber',
      icon: '🧱',
      summary: 'Creación de sólidos primitivos exactos y operaciones booleanas de unión, corte e intersección directa.',
      features: ['Cubos, cilindros, esferas, conos y toros', 'Unión, corte y sección booleana', 'Desplazamiento 3D (Offset) de caras', 'Reglas B-Rep de compatibilidad STEP']
    },
    {
      id: 'assembly',
      name: 'Assembly (Ensamblajes)',
      category: 'mechanical',
      badge: 'Cinemática & Restricciones',
      color: 'purple',
      icon: '🧩',
      summary: 'Unión y articulación cinemática de múltiples componentes mecánicos para simular mecanismos de precisión.',
      features: ['Juntas rígidas, cilíndricas y deslizantes', 'Acoplamiento concéntrico y plano a plano', 'Detección de interferencias y colisiones', 'Animación y simulación de movimiento']
    },
    {
      id: 'techdraw',
      name: 'TechDraw (Planos Técnicos)',
      category: 'drawing',
      badge: 'Normalización ISO/DIN',
      color: 'emerald',
      icon: '📋',
      summary: 'Generación automatizada de documentación técnica 2D y láminas de taller para fabricación industrial.',
      features: ['Láminas normalizadas ISO A4 y A3', 'Vistas en Sección Interior y Alzado Exterior', 'Acotación milimétrica automática', 'Cajetín ISO-7200 y exportación SVG/PDF']
    },
    {
      id: 'cabinet',
      name: 'Cabinet & Panelizer (Mueblería & Corte CNC)',
      category: 'wood',
      badge: 'Mobiliario & Nesting CNC',
      color: 'amber',
      icon: '🪵',
      summary: 'Módulo especializado para diseño paramétrico de armarios, cocinas, despiece de tableros, optimización de corte (Nesting 2D) y mecanizado CNC.',
      features: ['Armarios roperos y vestidores con herrajes', 'Apertura interactiva 3D de puertas y cajones', 'Nesting de corte 2D con aprovechamiento > 88%', 'Listados de corte y exportación a Excel (.xlsx)']
    },
    {
      id: 'spreadsheet',
      name: 'Spreadsheet (Hojas de Cálculo)',
      category: 'analysis',
      badge: 'Variables Maestras',
      color: 'green',
      icon: '📊',
      summary: 'Tablas bidireccionales con soporte de fórmulas matemáticas para gobernar todas las cotas del modelo 3D.',
      features: ['Aliases de variables paramétricas', 'Fórmulas trigonométricas y algebraicas', 'Actualización reactiva de geometrías', 'Importación y exportación CSV / Excel']
    },
    {
      id: 'draft',
      name: 'Draft (Dibujo 2D/3D Rápido)',
      category: 'drawing',
      badge: 'CAD Tradicional',
      color: 'sky',
      icon: '✏️',
      summary: 'Herramientas de dibujo técnico y trazado vectorial directo con rejilla magnética y snapping interactivo.',
      features: ['Líneas, polilíneas, arcos y curvas B-Spline', 'Snapping a puntos medios, centros y esquinas', 'Matrices polares y rectangulares', 'Intercambio directo con AutoCAD DXF']
    },
    {
      id: 'cam',
      name: 'CAM / Path (Mecanizado CNC)',
      category: 'mechanical',
      badge: 'G-Code Generator',
      color: 'orange',
      icon: '🏭',
      summary: 'Generación de trayectorias de herramientas para centros de mecanizado CNC, fresado, desbaste y planeado.',
      features: ['Estrategias de contorneado y cajeado', 'Simulación 3D de paso de fresa', 'Control de velocidades de avance (Feed/Speed)', 'Post-procesadores para GRBL, Mach3 y Fanuc']
    },
    {
      id: 'mesh',
      name: 'Mesh (Mallas Poligonales)',
      category: 'wood',
      badge: 'Impresión 3D STL',
      color: 'rose',
      icon: '🕸️',
      summary: 'Inspección, análisis de hermeticidad (manifold) y preparación de mallas trianguladas para fabricación aditiva.',
      features: ['Conversión de sólidos B-Rep a STL/3MF', 'Reparación de agujeros y normales invertidas', 'Simplificación y diezmado poligonal', 'Optimización para Cura, PrusaSlicer y Bambu Lab']
    },
    {
      id: 'surface',
      name: 'Surface (Superficies Libres)',
      category: 'mechanical',
      badge: 'NURBS / B-Spline',
      color: 'indigo',
      icon: '🌊',
      summary: 'Modelado avanzado de superficies de forma libre con control de tangencia, curvatura continua y parches de bordes.',
      features: ['Superficies regladas y de revolución', 'Relleno por curvas límite (Edge fill)', 'Costura de caras a sólidos B-Rep herméticos', 'Análisis de curvatura cebra (Zebra stripes)']
    },
    {
      id: 'fem',
      name: 'FEM (Análisis Estructural)',
      category: 'analysis',
      badge: 'Cálculo Von Mises',
      color: 'red',
      icon: '🔬',
      summary: 'Simulación por elementos finitos para evaluar resistencias mecánicas, tensiones elásticas y desplazamientos bajo carga.',
      features: ['Generación de malla tetraédrica 3D', 'Asignación de condiciones de contorno y empotramientos', 'Fuerzas puntuales, presiones y gravedad', 'Mapa de colores de tensión de Von Mises en MPa']
    },
    {
      id: 'render',
      name: 'Render (Estudio PBR, three-gpu-pathtracer & Blender Cycles)',
      category: 'analysis',
      badge: 'Path-Tracing & Cycles 8K',
      color: 'cyan',
      icon: '📸',
      summary: 'Motor de renderizado fotorrealista tri-nivel con iluminación física de estudio, trazado de rayos en vivo en el navegador (three-gpu-pathtracer) y conector de producción para Blender Cycles con aceleración OptiX RTX y denoiser por IA Intel OIDN.',
      features: [
        'GPU Path Tracing progresivo en vivo en navegador con three-gpu-pathtracer (acumulativo)',
        'Conector directo de producción para Blender Cycles (scripts Python para renders 4K y 8K Print)',
        'Iluminación de estudio de 3 puntos (Softbox Key, Fill, Rim) calibrada en Watts y ciclorama',
        'Denoising por IA Intel OpenImageDenoise (OIDN) y soporte nativo NVIDIA RTX / OptiX'
      ]
    },
  ]

  const filteredWorkbenches = filterCategory === 'all'
    ? workbenchesList
    : workbenchesList.filter((w) => w.category === filterCategory)

  // Preguntas Frecuentes Reales
  const faqList = [
    {
      q: '¿Qué es exactamente KUBRION y qué puedo fabricar con él?',
      a: 'KUBRION es una suite completa de modelado paramétrico 3D e ingeniería industrial basada en los estándares de FreeCAD 1.0 y el núcleo geométrico OpenCASCADE. Permite diseñar y fabricar desde mobiliario modular a medida (cocinas, armarios, estanterías) con despiece optimizado de tableros (Nesting), hasta piezas de ingeniería pesada como chasis tubulares de bicicleta, piezas de motor para motocicletas, engranajes, bridas o cualquier componente mecánico con exportación directa a máquinas CNC (STEP/DXF) o impresoras 3D (STL/3MF).'
    },
    {
      q: '¿Cómo funciona el sistema de navegación del ratón?',
      a: 'Kubrion implementa una navegación CAD unificada y coherente en todos sus espacios de trabajo: arrastrar con el botón izquierdo rota u orbita la vista 3D alrededor del objeto; arrastrar con el botón derecho desplaza la vista en panorámica (Pan) de forma idéntica en 3D, en el croquis 2D y en las láminas de planos técnicos; y la rueda del ratón realiza zoom continuo. Si haces un clic corto con el botón derecho sin arrastrar, se abre el menú contextual de ingeniería.'
    },
    {
      q: '¿Cómo funciona la textura de materiales (Poliigon, 3DTextures, LuxCore)?',
      a: 'Kubrion cuenta con un módulo de materiales PBR (Physically Based Rendering) que permite cargar mapas de color (Albedo) y mapas de normales (Normal Map) descargados gratuitamente de plataformas como Poliigon o 3DTextures. Puedes arrastrar tus imágenes directamente al visor para aplicarlas sobre muebles o piezas con control de rugosidad, brillo metálico y repetición UV. Además, es compatible con el flujo de render fotorrealista mediante LuxCoreRender y exportación a Blender.'
    },
    {
      q: '¿Cómo funciona el motor de Render fotorrealista y el trazado de rayos GPU?',
      a: 'KUBRION implementa una arquitectura de renderizado tri-nivel de última generación: 1) Modo Estudio PBR para previsualizaciones a 60 fps mientras diseñas; 2) Modo GPU Path Tracing progresivo en el navegador con three-gpu-pathtracer, que acumula muestras físicas de luz y rebotes globales (GI) en vivo en el viewport al pausar la cámara; y 3) Bridge de Producción Blender Cycles (Open Source), que exporta automáticamente la escena completa con biselado de aristas milimétrico, iluminación calibrada en Watts y materiales Principled BSDF con soporte de núcleos NVIDIA RTX (OptiX) y denoising por IA Intel OIDN para catálogos comerciales en 4K y 8K.'
    },
    {
      q: '¿Cómo funciona la optimización de corte (Nesting 2D) para carpintería?',
      a: 'Al diseñar un mueble o estructura de paneles en el módulo Cabinet & Panelizer, Kubrion extrae automáticamente el listado de piezas con sus espesores y dimensiones exactas. Su algoritmo de corte 2D distribuye las piezas en tableros estándar (ej. 2440×1220 mm) considerando el grosor del disco de la sierra (Saw Kerf) y la orientación de la veta de la madera, logrando aprovechamientos superiores al 88% y generando un archivo de Excel (.xlsx) para el taller.'
    },
    {
      q: '¿Cómo funciona el Presupuestador Automático y Escandallo de Costes (BOM)?',
      a: 'En cualquier momento de tu diseño en KUBRION, puedes acceder al Presupuestador Automático en tiempo real (botón 💰 Presupuesto / BOM). El motor analiza la lista geométrica de piezas del modelo, calculando los m² de melamina según su precio unitario (€/m²), los metros lineales de canteado PVC con su coste de aplicación, todos los herrajes técnicos detectados (bisagras de cazoleta Hettich/Blum, guías de cajón, tiradores y patas niveladoras) y las horas estimadas de corte y canteado en taller CNC. Te permite ajustar tu margen de beneficio comercial (%) y exportar la propuesta económica al instante a Excel (.xlsx) o CSV para remitir directamente a tu cliente o departamento de compras.'
    },
    {
      q: '¿Qué son los Studios a Pantalla Completa (Full-Page Studios) de KUBRION?',
      a: 'A diferencia de otros programas CAD que usan pequeñas ventanas modales flotantes que se desbordan o limitan la visibilidad de planos y tablas, KUBRION incorpora Studios a Pantalla Completa inmersivos. Tanto el Optimizador de Corte (Nesting 2D), como el Estudio de Render Fotorrealista (three-gpu-pathtracer & Cycles), el Catálogo de Melaminas Comerciales (Egger & Finsa), la Biblioteca de Herrajes STEP y el Presupuestador de Costes (BOM) ocupan el 100% del viewport sin desbordamientos, con barras superiores de acción directa, filtros y espacio óptimo para inspeccionar despieces y cotas al milímetro.'
    },
    {
      q: '¿Mis archivos y diseños se suben a la nube o a servidores externos?',
      a: 'No, bajo ningún concepto. En KUBRION la privacidad es absoluta. Todo el procesamiento de geometría, modelado 3D, exportación STEP/STL y cálculo de despieces se ejecuta al 100% en la memoria local de tu equipo mediante WebAssembly y Three.js. Ninguno de tus archivos, planos ni parámetros sale de tu ordenador.'
    },
    {
      q: '¿Está disponible como aplicación nativa de escritorio sin conexión?',
      a: 'Sí. Además de ejecutarse al instante en cualquier navegador web moderno sin instalación, Kubrion está disponible como aplicación nativa de escritorio desarrollada con Tauri v2 y Rust para Windows (MSI), macOS (DMG) y Linux (AppImage). Ocupa menos de 20 MB, inicia en milisegundos y funciona de forma totalmente autónoma sin requerir conexión a internet.'
    }
  ]

  return (
    <div className={`h-full w-full overflow-y-auto font-sans select-text scroll-smooth transition-colors ${
      theme === 'light' ? 'bg-[#f8fafc] text-slate-800' : 'bg-[#0a0d14] text-slate-100'
    }`}>
      <KineticGrid
        globalColor={theme === 'light' ? 'light' : 'cad'}
        fixed={true}
        className="min-h-full bg-transparent"
      >
        {/* ── SUB-BARRA DE NAVEGACIÓN SUPERIOR DE LA LANDING ── */}
      <div className={`h-10 w-full border-b backdrop-blur-md px-3 sm:px-6 flex items-center justify-between sticky top-0 z-40 text-xs font-semibold gap-3 transition-colors ${
        theme === 'light' ? 'bg-white/90 border-slate-300 text-slate-700' : 'bg-[#0d111a]/85 border-slate-800 text-slate-300'
      }`}>
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-1 min-w-0">
          <a href="#proyectos" className="hover:text-cyan-500 transition-colors shrink-0">🛠️ Fabricar</a>
          <a href="#visor3d" className="hover:text-cyan-500 transition-colors shrink-0">🧊 Visor 3D</a>
          <a href="#bancos" className="hover:text-cyan-500 transition-colors shrink-0">⚙️ Bancos (+15)</a>
          <a href="#texturas" className="hover:text-cyan-500 transition-colors shrink-0">🎨 Texturas</a>
          <a href="#formatos" className="hover:text-cyan-500 transition-colors shrink-0">📦 Formatos</a>
          <a href="#comparativa" className="hover:text-cyan-500 transition-colors shrink-0">⚖️ Comparativa</a>
          <a href="#descargas" className="hover:text-cyan-500 transition-colors shrink-0">💻 Desktop</a>
          <a href="#faq" className="hover:text-cyan-500 transition-colors shrink-0">❓ FAQ</a>
        </div>
        <div className="flex items-center gap-2 shrink-0 pl-2">
          <button
            type="button"
            onClick={() => {
              setLandingPageActive(false)
              if (activeWorkbench === 'start') {
                setActiveWorkbench('cabinet')
              }
            }}
            className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer transition-colors shadow-xs text-xs whitespace-nowrap"
          >
            Entrar a Kubrion ➔
          </button>
        </div>
      </div>

      {/* ── 1. HERO SECTION PRINCIPAL ── */}
      <section className="relative px-4 sm:px-6 pt-16 pb-20 max-w-6xl mx-auto text-center overflow-hidden">
        {/* Glow Effects Background */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[380px] bg-gradient-to-tr from-blue-600/20 via-cyan-500/15 to-indigo-600/20 blur-[130px] rounded-full pointer-events-none" />

        {/* Emblema Central Kubrion */}
        <div className="flex justify-center mb-6">
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-500 rounded-3xl blur-2xl opacity-60 group-hover:opacity-90 transition duration-500 animate-pulse" />
            <div className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl flex items-center justify-center p-4 shadow-2xl transition-all ${
              theme === 'light'
                ? 'bg-white border-2 border-blue-400 shadow-blue-500/20'
                : 'bg-[#0e1422] border-2 border-cyan-400/60'
            }`}>
              <img
                src={theme === 'light' ? '/logo-light.svg' : '/logo.svg'}
                alt="Kubrion CAD Engine"
                className="w-full h-full object-contain drop-shadow-2xl"
              />
            </div>
          </div>
        </div>

        {/* Badges de Estado Industrial */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-600 dark:text-cyan-300 text-xs font-mono font-bold">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
            FREECAD 1.0 ARCHITECTURE
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-mono font-bold">
            💰 PRESUPUESTADOR BOM AUTOMÁTICO
          </span>
          <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 text-xs font-mono font-bold">
            ✨ FULL-PAGE STUDIOS INMERSIVOS
          </span>
          <span className="px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 text-xs font-mono font-bold">
            📸 RENDER GPU PATH-TRACING 4K
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold">
            🪵 SHOWROOM EGGER & FINSA
          </span>
          <span className="px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-mono font-bold">
            OPENCASCADE B-REP
          </span>
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-mono font-bold">
            NESTING 2D &gt;88%
          </span>
        </div>

        {/* Titular Principal */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[1.1] mb-6 max-w-5xl mx-auto">
          Diseña y Fabrica lo que te Propongas en la <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-400">Web y Escritorio</span>
        </h1>

        {/* Subtítulo Detallado */}
        <p className={`text-base sm:text-lg max-w-3xl mx-auto mb-10 leading-relaxed font-normal ${
          theme === 'light' ? 'text-slate-600' : 'text-slate-300'
        }`}>
          <strong>KUBRION</strong> es la suite completa de modelado CAD paramétrico 3D, ingeniería mecánica, carpintería industrial, <strong>presupuestación automática & escandallo BOM</strong>, planos técnicos normalizados ISO, texturizado oficial Egger/Finsa y <strong>render fotorrealista GPU 4K con trazado de rayos</strong>. Diseña en <strong>Studios a Pantalla Completa sin desbordamientos</strong>: desde un <strong>mueble a medida</strong> con despiece y costes en tiempo real, hasta el <strong>chasis de una bicicleta</strong> o el <strong>motor de una moto</strong>. Acceso instantáneo en el navegador y app nativa ultraligera en <strong>Tauri v2 + Rust</strong>.
        </p>

        {/* Botones de Acción */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-14">
          <button
            type="button"
            onClick={() => {
              setLandingPageActive(false)
              if (activeWorkbench === 'start') {
                setActiveWorkbench('cabinet')
              }
            }}
            className="flex items-center gap-2.5 px-8 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-base cursor-pointer shadow-xl shadow-blue-600/40 transition-all hover:scale-105 active:scale-95"
          >
            <span>🚀 Iniciar KUBRION CAD</span>
            <span>➔</span>
          </button>

          <button
            type="button"
            onClick={() => handleLaunchWorkbench('techdraw')}
            className={`flex items-center gap-2 px-6 py-4 rounded-xl font-bold text-base cursor-pointer transition-all hover:scale-105 border ${
              theme === 'light'
                ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-sm'
                : 'bg-[#161c28] hover:bg-[#1f2738] text-slate-200 border-slate-700'
            }`}
          >
            <span>📑 Planos Técnicos ISO</span>
          </button>

          <button
            type="button"
            onClick={() => handleLaunchWorkbench('cabinet')}
            className={`flex items-center gap-2 px-6 py-4 rounded-xl font-bold text-base cursor-pointer transition-all hover:scale-105 border ${
              theme === 'light'
                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300 shadow-sm'
                : 'bg-amber-950/30 hover:bg-amber-900/40 text-amber-300 border-amber-800/60'
            }`}
          >
            <span>🪵 Mobiliario & Nesting</span>
          </button>
        </div>

        {/* 4 Métricas de Grado Industrial */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-6 border-t border-slate-800/80 text-left">
          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#101522]/80 border-slate-800'}`}>
            <div className="text-xl mb-1">⚡</div>
            <div className="font-bold text-sm">Carga Instantánea</div>
            <div className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>En &lt; 1 segundo directo en tu navegador.</div>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#101522]/80 border-slate-800'}`}>
            <div className="text-xl mb-1">🔒</div>
            <div className="font-bold text-sm">100% Privado & Local</div>
            <div className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Tus archivos y planos nunca salen de tu ordenador.</div>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#101522]/80 border-slate-800'}`}>
            <div className="text-xl mb-1">📐</div>
            <div className="font-bold text-sm">Tolerancia Industrial</div>
            <div className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Precisión geométrica B-Rep de 0.001 mm.</div>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#101522]/80 border-slate-800'}`}>
            <div className="text-xl mb-1">📦</div>
            <div className="font-bold text-sm">Estándar ISO & STEP</div>
            <div className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Compatible con centros CNC, SolidWorks y taller.</div>
          </div>
        </div>
      </section>

      {/* ── 2. SECCIÓN DESTACADA: ¿QUÉ PUEDES FABRICAR CON KUBRION? ── */}
      <section id="proyectos" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full">
            Capacidad Universal de Fabricación
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            ¿Qué Puedes Diseñar y Fabricar con Kubrion?
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Desde un mueble a medida o un armario ropero hasta componentes de automoción o maquinaria de alta precisión.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projectShowcase.map((proj, idx) => (
            <div
              key={idx}
              className={`p-6 rounded-2xl border flex flex-col justify-between transition-all hover:-translate-y-1 hover:shadow-xl ${
                theme === 'light'
                  ? 'bg-white border-slate-200 hover:border-blue-400'
                  : 'bg-[#111624] border-slate-800 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-3xl">{proj.icon}</span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    theme === 'light' ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}>
                    {proj.badge}
                  </span>
                </div>

                <h3 className="font-bold text-lg mb-1.5 text-blue-600 dark:text-cyan-400">
                  {proj.title}
                </h3>
                <p className={`text-xs leading-relaxed mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                  {proj.description}
                </p>

                <ul className="space-y-1.5 mb-6 text-[11px]">
                  {proj.highlights.map((h, hIdx) => (
                    <li key={hIdx} className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span className={theme === 'light' ? 'text-slate-700' : 'text-slate-300'}>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleLaunchWorkbench(proj.targetWb)}
                className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-xs"
              >
                <span>{proj.actionLabel}</span>
                <span>➔</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── 3. VISOR 3D INTERACTIVO EN VIVO EN LA LANDING ── */}
      <section id="visor3d" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-8">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-500 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full">
            Prueba de Rendimiento WebGL en Tiempo Real
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            Visor 3D Interactivo sin Salir de la Página
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Interactúa en 360° con piezas mecánicas y módulos de carpintería. Cambia colores, activa el modo alámbrico y comprueba la fluidez geométrica.
          </p>
        </div>

        {/* Componente Visor 3D */}
        <Landing3DViewer />

        <div className={`flex flex-wrap items-center justify-center gap-6 mt-6 text-xs font-mono ${
          theme === 'light' ? 'text-slate-600' : 'text-slate-400'
        }`}>
          <span>🖱️ <strong>Clic Izquierdo (arrastrar):</strong> Rotar en 360°</span>
          <span>🔍 <strong>Rueda del ratón:</strong> Zoom continuo</span>
          <span>↔️ <strong>Clic Derecho (arrastrar):</strong> Desplazamiento panorámico (Pan)</span>
        </div>
      </section>

      {/* ── 4. SISTEMA DE TEXTURAS PBR, SHOWROOM EGGER/FINSA Y RENDERIZADO ── */}
      <section id="texturas" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-500 bg-purple-500/10 border border-purple-500/30 px-3 py-1 rounded-full">
            Showroom Oficial de Melaminas & Materiales PBR
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            Catálogo Comercial Egger, Finsa & Texturas PBR
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Biblioteca con poro sincrónico, micro-relieve táctil y renderizado físico con <strong>Egger Feelwood</strong>, <strong>Finsa Studio / Duo</strong> y texturas libres de <strong>Poliigon</strong> y <strong>3DTextures</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className={`p-6 rounded-2xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="text-3xl mb-3">🪵</div>
            <h3 className="font-bold text-base mb-2">Egger Feelwood & Finsa Studio</h3>
            <p className={`text-xs leading-relaxed ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
              Catálogo oficial de tableros melamínicos comerciales con texturas sincronizadas ST28, ST38 y acabados Supermate Seda. Aplica el diseño a piezas sueltas o al mueble completo en un clic.
            </p>
          </div>

          <div className={`p-6 rounded-2xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="text-3xl mb-3">🎛️</div>
            <h3 className="font-bold text-base mb-2">Propiedades Físicas & Poliigon</h3>
            <p className={`text-xs leading-relaxed ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
              Control granular de rugosidad, metalicidad, tintado base y escala UV (tiling). Soporta arrastrar texturas externas de color (Albedo) y mapas de normales de Poliigon o Archiproducts.
            </p>
          </div>

          <div className={`p-6 rounded-2xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="text-3xl mb-3">📸</div>
            <h3 className="font-bold text-base mb-2">Render Tri-Nivel & Cycles 4K</h3>
            <p className={`text-xs leading-relaxed ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
              Estudio fotorrealista a pantalla completa con <em>three-gpu-pathtracer</em> progresivo en vivo en el navegador y bridge de producción a <strong>Blender Cycles</strong> con IA Intel OpenImageDenoise (OIDN).
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setLandingPageActive(false)
              openModal('texture_catalog')
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm cursor-pointer shadow-lg shadow-purple-600/30 transition-all hover:scale-105 active:scale-95"
          >
            <span>🎨 Abrir Catálogo Comercial de Melaminas & Materiales (Ctrl+M)</span>
            <span>➔</span>
          </button>
        </div>
      </section>

      {/* ── 5. DIRECTORIO COMPLETO DE LOS 15 BANCOS DE TRABAJO ── */}
      <section id="bancos" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-8">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-blue-500 bg-blue-500/10 border border-blue-500/30 px-3 py-1 rounded-full">
            Ecosistema Modular Integrado
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            Los Bancos de Trabajo de FreeCAD Integrados
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Cada banco de trabajo agrupa herramientas especializadas según tu fase del proyecto. Filtra por categoría y abre directamente el entorno que necesitas.
          </p>

          {/* Filtros de Categoría */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {[
              { id: 'all', label: 'Todos (+15)' },
              { id: 'mechanical', label: '⚙️ Mecánica & Sólidos' },
              { id: 'drawing', label: '📐 Dibujo & Planos' },
              { id: 'wood', label: '🪵 Mobiliario & Mallas' },
              { id: 'analysis', label: '🔬 Cálculo & Simulación' }
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCategory(cat.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  filterCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                    : theme === 'light'
                    ? 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-300'
                    : 'bg-[#161c28] text-slate-400 hover:text-white hover:bg-[#202738]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid de Bancos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWorkbenches.map((wb) => (
            <div
              key={wb.id}
              className={`p-5 rounded-2xl border flex flex-col justify-between transition-all hover:-translate-y-1 hover:shadow-xl group ${
                theme === 'light'
                  ? 'bg-white border-slate-200 hover:border-blue-400'
                  : 'bg-[#111624] border-slate-800 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{wb.icon}</span>
                    <h3 className="font-bold text-base group-hover:text-cyan-400 transition-colors">
                      {wb.name.split(' ')[0]}
                    </h3>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    theme === 'light' ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}>
                    {wb.badge}
                  </span>
                </div>

                <p className={`text-xs leading-relaxed mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                  {wb.summary}
                </p>

                <ul className="space-y-1.5 mb-5 text-[11px]">
                  {wb.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <span className="text-cyan-500 font-bold">✓</span>
                      <span className={theme === 'light' ? 'text-slate-700' : 'text-slate-300'}>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleLaunchWorkbench(wb.id)}
                className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs cursor-pointer transition-all flex items-center justify-center gap-2 ${
                  theme === 'light'
                    ? 'bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-800'
                    : 'bg-slate-800/80 hover:bg-blue-600 text-slate-200 hover:text-white'
                }`}
              >
                <span>Abrir Banco {wb.name.split(' ')[0]}</span>
                <span>➔</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ── 6. FORMATOS Y ESTÁNDARES INDUSTRIALES ── */}
      <section id="formatos" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-500 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
            Interoperabilidad Abierta Universal
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            Formatos Estándar para Fabricación y CNC
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Tus diseños nunca quedarán atrapados en formatos cerrados. Importa y exporta en los formatos requeridos por cualquier taller mecánico o estudio de ingeniería.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-cyan-500 text-lg mb-1">.STEP / .STP</div>
            <div className="text-xs font-bold mb-1">ISO-10303 AP203 / AP214</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Intercambio B-Rep exacto con SolidWorks, Inventor, Fusion 360 y centros CNC.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-blue-500 text-lg mb-1">.STL / .3MF</div>
            <div className="text-xs font-bold mb-1">Fabricación Aditiva 3D</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Mallas trianguladas manifold herméticas para Cura, PrusaSlicer y Bambu Lab.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-amber-500 text-lg mb-1">.DXF / .SVG</div>
            <div className="text-xs font-bold mb-1">Corte Láser & Pantógrafos</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Vectores 2D a escala 1:1 para routers CNC, cortadoras láser y mesas de corte.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-emerald-500 text-lg mb-1">.XLSX / .CSV</div>
            <div className="text-xs font-bold mb-1">Despiece & Nesting de Taller</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Listado estructurado de paneles con espesor, canteado y plano de corte para carpintería.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-purple-500 text-lg mb-1">.OBJ / .GLTF</div>
            <div className="text-xs font-bold mb-1">Render & Realidad Virtual</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Exportación de geometría con materiales PBR para Blender, Unreal Engine y Web.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-teal-500 text-lg mb-1">.IGES / .IGS</div>
            <div className="text-xs font-bold mb-1">Superficies CAD Tradicional</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Intercambio de curvas y superficies NURBS con sistemas CAD heredados.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-rose-500 text-lg mb-1">.GCODE</div>
            <div className="text-xs font-bold mb-1">Trayectorias de Máquina CNC</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Instrucciones numéricas directas para fresadoras GRBL, Mach3 y LinuxCNC.</p>
          </div>

          <div className={`p-4 rounded-xl border ${theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'}`}>
            <div className="font-mono font-bold text-indigo-500 text-lg mb-1">.FCStd</div>
            <div className="text-xs font-bold mb-1">Compatibilidad FreeCAD</div>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Soporte de proyectos nativos de FreeCAD y compatibilidad bidireccional.</p>
          </div>
        </div>
      </section>

      {/* ── 7. COMPARATIVA TRANSPARENTE ── */}
      <section id="comparativa" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-500 bg-purple-500/10 border border-purple-500/30 px-3 py-1 rounded-full">
            Transparencia & Libertad Técnica
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            KUBRION vs Software CAD Comercial
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Compara objetivamente por qué talleres y diseñadores eligen herramientas abiertas sin suscripciones cautivas.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className={`w-full border-collapse rounded-2xl overflow-hidden border text-left text-xs sm:text-sm ${
            theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#111624] border-slate-800'
          }`}>
            <thead>
              <tr className={`border-b font-mono text-xs ${
                theme === 'light' ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-[#161c2c] border-slate-800 text-slate-300'
              }`}>
                <th className="p-4 font-bold">Criterio de Evaluación</th>
                <th className="p-4 font-bold text-cyan-600 dark:text-cyan-400 bg-blue-500/10">KUBRION CAD</th>
                <th className="p-4 font-bold">FreeCAD Escritorio Clásico</th>
                <th className="p-4 font-bold">SolidWorks Desktop</th>
                <th className="p-4 font-bold">Autodesk Fusion</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${theme === 'light' ? 'divide-slate-200 text-slate-700' : 'divide-slate-800/80 text-slate-300'}`}>
              <tr>
                <td className="p-4 font-semibold">Coste de Licencia</td>
                <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400 bg-blue-500/10">$0 (100% Libre)</td>
                <td className="p-4 text-slate-500">$0 (Libre)</td>
                <td className="p-4 text-slate-500">$4,500 + mant.</td>
                <td className="p-4 text-slate-500">$680 / año</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Instalación Inicial</td>
                <td className="p-4 font-bold text-cyan-600 dark:text-cyan-400 bg-blue-500/10">0 s (Abre en navegador) / &lt;20MB app</td>
                <td className="p-4 text-slate-500">2.5 GB descarga</td>
                <td className="p-4 text-slate-500">30 GB + licencia</td>
                <td className="p-4 text-slate-500">12 GB instalador</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Privacidad de Archivos</td>
                <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400 bg-blue-500/10">100% Local (Tus datos)</td>
                <td className="p-4 text-slate-500">100% Local</td>
                <td className="p-4 text-slate-500">Local / Cloud</td>
                <td className="p-4 text-slate-500">Nube obligatoria</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Sistemas Operativos</td>
                <td className="p-4 font-bold text-cyan-600 dark:text-cyan-400 bg-blue-500/10">Web, Win, Mac, Linux</td>
                <td className="p-4 text-slate-500">Win, Mac, Linux</td>
                <td className="p-4 text-slate-500">Solo Windows</td>
                <td className="p-4 text-slate-500">Win / Mac</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Módulo Mobiliario & Nesting</td>
                <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400 bg-blue-500/10">Integrado (Panelizer &gt;88%)</td>
                <td className="p-4 text-slate-500">Requiere addons</td>
                <td className="p-4 text-slate-500">Plugins de pago (SWOOD)</td>
                <td className="p-4 text-slate-500">Extensión de pago</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Planos Técnicos Normalizados</td>
                <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400 bg-blue-500/10">Automáticos en 1 Clic (ISO-7200)</td>
                <td className="p-4 text-slate-500">TechDraw manual</td>
                <td className="p-4 text-slate-500">Módulo dibujo</td>
                <td className="p-4 text-slate-500">Módulo 2D</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Render Fotorrealista GPU</td>
                <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400 bg-blue-500/10">Nativo Path-Tracing 4K (Local)</td>
                <td className="p-4 text-slate-500">Requiere Raytracing externo</td>
                <td className="p-4 text-slate-500">PhotoView 360 (Licencia Pro)</td>
                <td className="p-4 text-slate-500">Créditos nube / Pago</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Presupuestos & Escandallo BOM</td>
                <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400 bg-blue-500/10">Integrado en Tiempo Real (Excel/CSV)</td>
                <td className="p-4 text-slate-500">Manual / Scripts</td>
                <td className="p-4 text-slate-500">Módulo ERP de pago</td>
                <td className="p-4 text-slate-500">Manage Extension ($$$)</td>
              </tr>
              <tr>
                <td className="p-4 font-semibold">Experiencia de Usuario (UI)</td>
                <td className="p-4 font-bold text-cyan-600 dark:text-cyan-400 bg-blue-500/10">Studios a Pantalla Completa sin desbordes</td>
                <td className="p-4 text-slate-500">Diálogos modales clásicos</td>
                <td className="p-4 text-slate-500">Ventanas múltiples</td>
                <td className="p-4 text-slate-500">Paneles acoplados fijos</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ── 8. CENTRO DE DESCARGAS MULTIPLATAFORMA (TAURI V2) ── */}
      <section id="descargas" className={`px-4 sm:px-6 py-16 max-w-6xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-12">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-blue-500 bg-blue-500/10 border border-blue-500/30 px-3 py-1 rounded-full">
            Escritorio Nativo Ultraligero
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            Descarga KUBRION para tu Sistema Operativo
          </h2>
          <p className={`text-sm sm:text-base max-w-2xl mx-auto ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Desarrollado con <strong>Tauri v2 y Rust</strong>. Pesa menos de 20 MB, inicia en milisegundos y consume una fracción ínfima de la memoria de programas tradicionales.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Windows */}
          <div className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
            theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'
          }`}>
            <div>
              <div className="text-3xl mb-3">🪟</div>
              <h3 className="text-lg font-bold">Windows 11 / 10</h3>
              <p className={`text-xs mt-1 mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                Paquete de instalación MSI de 64 bits y binario portable listo para usar sin requerir privilegios de administrador.
              </p>
              <div className="space-y-1.5 font-mono text-xs">
                <div className={`flex justify-between py-1 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
                  <span className={theme === 'light' ? 'text-slate-500' : 'text-slate-400'}>Arquitectura:</span>
                  <span>x64 / AMD64</span>
                </div>
                <div className={`flex justify-between py-1 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
                  <span className={theme === 'light' ? 'text-slate-500' : 'text-slate-400'}>Peso:</span>
                  <span className="text-cyan-500 font-bold">~ 18.4 MB</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLandingPageActive(false)}
              className="mt-6 w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2"
            >
              <span>Descargar KUBRION_x64.msi</span>
              <span>⬇️</span>
            </button>
          </div>

          {/* macOS */}
          <div className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
            theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'
          }`}>
            <div>
              <div className="text-3xl mb-3">🍎</div>
              <h3 className="text-lg font-bold">macOS Universal</h3>
              <p className={`text-xs mt-1 mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                Compatible de forma nativa con Apple Silicon (chips M1, M2, M3, M4) y procesadores Intel con aceleración por Metal.
              </p>
              <div className="space-y-1.5 font-mono text-xs">
                <div className={`flex justify-between py-1 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
                  <span className={theme === 'light' ? 'text-slate-500' : 'text-slate-400'}>Arquitectura:</span>
                  <span>ARM64 & x86_64</span>
                </div>
                <div className={`flex justify-between py-1 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
                  <span className={theme === 'light' ? 'text-slate-500' : 'text-slate-400'}>Peso:</span>
                  <span className="text-cyan-500 font-bold">~ 19.8 MB</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLandingPageActive(false)}
              className="mt-6 w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2"
            >
              <span>Descargar KUBRION.dmg</span>
              <span>⬇️</span>
            </button>
          </div>

          {/* Linux */}
          <div className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
            theme === 'light' ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111624] border-slate-800'
          }`}>
            <div>
              <div className="text-3xl mb-3">🐧</div>
              <h3 className="text-lg font-bold">Linux Universal</h3>
              <p className={`text-xs mt-1 mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                Formato portable AppImage sin dependencias para Ubuntu, Debian, Fedora, Arch Linux y paquetes .deb nativos.
              </p>
              <div className="space-y-1.5 font-mono text-xs">
                <div className={`flex justify-between py-1 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
                  <span className={theme === 'light' ? 'text-slate-500' : 'text-slate-400'}>Arquitectura:</span>
                  <span>x86_64 / glibc 2.31+</span>
                </div>
                <div className={`flex justify-between py-1 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
                  <span className={theme === 'light' ? 'text-slate-500' : 'text-slate-400'}>Peso:</span>
                  <span className="text-cyan-500 font-bold">~ 17.2 MB</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLandingPageActive(false)}
              className="mt-6 w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer transition-colors shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2"
            >
              <span>Descargar KUBRION.AppImage</span>
              <span>⬇️</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── 9. PREGUNTAS FRECUENTES (FAQ) ── */}
      <section id="faq" className={`px-4 sm:px-6 py-16 max-w-4xl mx-auto border-t transition-colors ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      }`}>
        <div className="text-center mb-10">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-500 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-full">
            Respuestas Técnicas Claras
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 mb-3">
            Preguntas Frecuentes sobre KUBRION
          </h2>
          <p className={`text-sm ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
            Todo lo que necesitas saber antes de empezar a modelar.
          </p>
        </div>

        <div className="space-y-3">
          {faqList.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-xl border overflow-hidden transition-colors ${
                theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#111624] border-slate-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className={`w-full p-4 sm:p-5 text-left font-bold text-sm sm:text-base flex items-center justify-between gap-4 cursor-pointer hover:text-cyan-500 ${
                  theme === 'light' ? 'text-slate-900' : 'text-white'
                }`}
              >
                <span>{item.q}</span>
                <span className="text-slate-400 text-lg">{openFaq === idx ? '−' : '+'}</span>
              </button>
              {openFaq === idx && (
                <div className={`px-5 pb-5 text-xs sm:text-sm leading-relaxed border-t pt-3 ${
                  theme === 'light' ? 'border-slate-200 text-slate-600' : 'border-slate-800/60 text-slate-300'
                }`}>
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── 10. CALL TO ACTION FINAL ── */}
      <section className="px-4 sm:px-6 py-20 max-w-5xl mx-auto text-center">
        <div className="relative rounded-3xl bg-gradient-to-br from-blue-950 via-[#101726] to-cyan-950 p-8 sm:p-14 border border-cyan-500/30 shadow-2xl overflow-hidden text-white">
          <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          <h2 className="text-3xl sm:text-5xl font-black mb-4">
            Comienza a Modelar y Fabricar en Segundos
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto mb-8">
            Sin tarjetas de crédito, sin registro obligatorio y sin descargar instaladores pesados. Abre el editor en tu navegador y disfruta de la libertad del CAD de código abierto.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setLandingPageActive(false)}
              className="flex items-center gap-2 px-8 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-base cursor-pointer shadow-xl shadow-blue-600/50 transition-all hover:scale-105 active:scale-95"
            >
              <span>🚀 Comenzar a Modelar en 3D</span>
              <span>➔</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── 11. FOOTER CORPORATIVO ── */}
      <footer className={`px-4 sm:px-8 py-12 border-t text-xs font-mono transition-colors ${
        theme === 'light' ? 'bg-slate-100 border-slate-300 text-slate-600' : 'bg-[#0a0d14] border-slate-800/80 text-slate-400'
      }`}>
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-left">
          {/* Columna 1: Brand & Bio */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <img src="/favicon.svg" alt="Kubrion Logo" className="w-6 h-6 object-contain" />
              <span className={`text-base font-black tracking-wider ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                KUBRION
              </span>
            </div>
            <p className="text-[11px] leading-relaxed mb-3">
              Suite de Modelado Paramétrico 3D de Código Abierto basada en FreeCAD 1.0, OpenCASCADE y Tauri v2.
            </p>
            <span className="text-[10px] text-slate-500">© 2026 CreativeCR Studio. Licencia MIT/LGPL.</span>
          </div>

          {/* Columna 2: Bancos Principales */}
          <div>
            <h4 className={`font-bold text-xs uppercase tracking-wider mb-3 font-sans ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
              Bancos de Trabajo
            </h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><button type="button" onClick={() => handleLaunchWorkbench('partdesign')} className="hover:text-cyan-500 cursor-pointer">PartDesign (Sólidos)</button></li>
              <li><button type="button" onClick={() => handleLaunchWorkbench('sketcher')} className="hover:text-cyan-500 cursor-pointer">Sketcher (Croquis 2D)</button></li>
              <li><button type="button" onClick={() => handleLaunchWorkbench('part')} className="hover:text-cyan-500 cursor-pointer">Part (CSG & Primitivas)</button></li>
              <li><button type="button" onClick={() => handleLaunchWorkbench('assembly')} className="hover:text-cyan-500 cursor-pointer">Assembly (Ensamblajes)</button></li>
              <li><button type="button" onClick={() => handleLaunchWorkbench('techdraw')} className="hover:text-cyan-500 cursor-pointer">TechDraw (Planos ISO)</button></li>
              <li><button type="button" onClick={() => handleLaunchWorkbench('cabinet')} className="hover:text-amber-500 cursor-pointer">Cabinet & Panelizer (Mobiliario)</button></li>
            </ul>
          </div>

          {/* Columna 3: Formatos & Estándares */}
          <div>
            <h4 className={`font-bold text-xs uppercase tracking-wider mb-3 font-sans ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
              Estándares Industriales
            </h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><span>ISO-10303 STEP AP214</span></li>
              <li><span>OpenCASCADE Technology (OCCT)</span></li>
              <li><span>Mallas STL & 3MF Manifold</span></li>
              <li><span>AutoCAD DXF R12/R14</span></li>
              <li><span>Texturas PBR Poliigon & 3DTextures</span></li>
            </ul>
          </div>

          {/* Columna 4: Descargas & Plataformas */}
          <div>
            <h4 className={`font-bold text-xs uppercase tracking-wider mb-3 font-sans ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
              Plataformas
            </h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><a href="#descargas" className="hover:text-cyan-500">Windows 11 / 10 (.msi)</a></li>
              <li><a href="#descargas" className="hover:text-cyan-500">macOS Apple Silicon & Intel (.dmg)</a></li>
              <li><a href="#descargas" className="hover:text-cyan-500">Linux AppImage & DEB</a></li>
              <li><button type="button" onClick={() => setLandingPageActive(false)} className="hover:text-cyan-500 cursor-pointer">Web App en Línea</button></li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 border-t border-slate-300 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <div>Diseñado y optimizado con Three.js, WebAssembly y Tauri v2.</div>
          <div className="flex items-center gap-4">
            <span className="text-emerald-500 font-bold">● Sistema Operativo en Línea</span>
            <span>Versión 1.0.5</span>
          </div>
        </div>
      </footer>
      </KineticGrid>
    </div>
  )
}
