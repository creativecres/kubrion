import { describe, it, expect, beforeEach } from 'vitest'
import { useDocumentStore } from './documentStore'
import { exportFreeCadMacro, exportStepFile } from './cadExporters'

describe('Kubrion FreeCAD Core Engine Test Suite', () => {
  beforeEach(() => {
    // Reset state before each test
    useDocumentStore.getState().newDocument()
  })

  it('1. Debe inicializar un documento CAD limpio', () => {
    const state = useDocumentStore.getState()
    expect(state.bodies.length).toBe(0)
    expect(state.sketches.length).toBe(0)
    expect(state.primitives.length).toBe(0)
    expect(state.activeWorkbench).toBe('start')
  })

  it('2. Flujo de Trabajo PartDesign: Crear Cuerpo Activo (Body)', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Cuerpo_Prueba')

    expect(body).toBeDefined()
    expect(body.name).toBe('Cuerpo_Prueba')
    expect(body.active).toBe(true)

    const updatedState = useDocumentStore.getState()
    expect(updatedState.bodies.length).toBe(1)
    expect(updatedState.selectedObjectId).toBe(body.id)
    expect(updatedState.activeWorkbench).toBe('partdesign')
  })

  it('3. Flujo de Trabajo Sketcher: Crear Croquis y conmutar a 2D', () => {
    const store = useDocumentStore.getState()
    store.createBody('Pieza_Mecanica')
    const sketch = store.createSketch('xy')

    expect(sketch).toBeDefined()
    expect(sketch.plane).toBe('xy')

    const updatedState = useDocumentStore.getState()
    expect(updatedState.sketches.length).toBe(1)
    expect(updatedState.activeSketchId).toBe(sketch.id)
    expect(updatedState.activeWorkbench).toBe('sketcher')
  })

  it('4. Flujo de Dibujo 2D: Agregar Rectángulo, Círculo y Líneas al Croquis', () => {
    const store = useDocumentStore.getState()
    const sketch = store.createSketch('xy')

    store.updateSketch(sketch.id, {
      rectangles: [{ id: 'r_test', x: -100, y: -50, w: 200, h: 100 }],
      circles: [{ id: 'c_test', cx: 0, cy: 0, r: 25 }],
      lines: [{ id: 'l_test', x1: -50, y1: 0, x2: 50, y2: 0 }],
      dof: 2,
    })

    const updatedSketch = useDocumentStore.getState().sketches.find((s) => s.id === sketch.id)
    expect(updatedSketch?.rectangles.length).toBe(1)
    expect(updatedSketch?.rectangles[0].w).toBe(200)
    expect(updatedSketch?.circles.length).toBe(1)
    expect(updatedSketch?.circles[0].r).toBe(25)
    expect(updatedSketch?.lines.length).toBe(1)
  })

  it('5. Flujo PartDesign Pad: Extruir Croquis a Sólido 3D', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Cuerpo_Solido')
    const sketch = store.createSketch('xy')

    store.openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 60, symmetric: false })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    expect(updatedBody?.features.length).toBeGreaterThan(0)
    const padFeature = updatedBody?.features.find((f) => f.type === 'pad')
    expect(padFeature).toBeDefined()
    expect(padFeature?.parameters.length).toBe(60)
  })

  it('6. Flujo PartDesign Pocket: Vaciado interior en Sólido', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Cuerpo_Vaciado')
    store.openTaskPanel('pad', 'Pad', { length: 50 })
    store.applyTaskPanel()

    store.openTaskPanel('pocket', 'Pocket', { depth: 15 })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    expect(updatedBody?.features.length).toBe(2)
    const pocketFeature = updatedBody?.features.find((f) => f.type === 'pocket')
    expect(pocketFeature).toBeDefined()
    expect(pocketFeature?.parameters.depth).toBe(15)
  })

  it('7. Flujo Part CSG: Crear Primitivas Sólidas (Cubo, Cilindro, Esfera)', () => {
    const store = useDocumentStore.getState()
    store.addPrimitive('box')
    store.addPrimitive('cylinder')
    store.addPrimitive('sphere')

    const prims = useDocumentStore.getState().primitives
    expect(prims.length).toBe(3)
    expect(prims[0].type).toBe('box')
    expect(prims[1].type).toBe('cylinder')
    expect(prims[2].type).toBe('sphere')
  })

  it('8. Operaciones Universales: Renombrar (F2), Ocultar (Espacio), Borrar (Supr)', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Original')

    // Renombrar
    store.renameObject(body.id, 'Renombrado_F2')
    expect(useDocumentStore.getState().bodies[0].name).toBe('Renombrado_F2')

    // Ocultar / Mostrar
    store.toggleVisibility(body.id)
    expect(useDocumentStore.getState().bodies[0].visible).toBe(false)
    store.toggleVisibility(body.id)
    expect(useDocumentStore.getState().bodies[0].visible).toBe(true)

    // Borrar
    store.setSelectedObjectId(body.id)
    store.deleteSelectedObject()
    expect(useDocumentStore.getState().bodies.length).toBe(0)
  })

  it('9. Exportación Canónica: Python Macro y STEP AP214', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Export_Test')
    store.addPrimitive('box')

    const macro = exportFreeCadMacro(
      [body],
      useDocumentStore.getState().primitives,
      useDocumentStore.getState().cabinets
    )
    expect(macro).toContain('import FreeCAD as App')
    expect(macro).toContain('import PartDesign')
    expect(macro).toContain('doc.recompute()')

    const step = exportStepFile(useDocumentStore.getState().primitives)
    expect(step).toContain('ISO-10303-21;')
    expect(step).toContain('CONFIG_CONTROL_DESIGN')
    expect(step).toContain('END-ISO-10303-21;')
  })

  it('10. Face Selection & Attachment MapMode: Adjuntar Croquis a Cara 3D', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Cuerpo_Con_Caras')
    store.openTaskPanel('pad', 'Pad', { length: 50 })
    store.applyTaskPanel()

    // Simular selección de cara superior (plano XZ, normal [0, 1, 0])
    store.setSelectedFace({
      objectId: body.id,
      objectName: body.name,
      normal: [0, 1, 0],
      point: [0, 0.05, 0],
      plane: 'xz',
    })

    expect(useDocumentStore.getState().selectedFace).toBeDefined()
    expect(useDocumentStore.getState().selectedFace?.plane).toBe('xz')

    // Al crear un nuevo croquis sin especificar plano, se adjunta automáticamente a la cara seleccionada
    const attachedSketch = store.createSketch()
    expect(attachedSketch.plane).toBe('xz')
    expect(useDocumentStore.getState().activeWorkbench).toBe('sketcher')
  })

  it('11. Operaciones Avanzadas de PartDesign en Panel de Tareas: Hole, Fillet, Chamfer, Revolve', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Cuerpo_Mecanico_Completo')

    // 1. Hole
    store.openTaskPanel('hole', 'Taladro', { diameter: 12, depth: 25 })
    store.applyTaskPanel()

    // 2. Fillet
    store.openTaskPanel('fillet', 'Redondeo', { radius: 4 })
    store.applyTaskPanel()

    // 3. Chamfer
    store.openTaskPanel('chamfer', 'Chaflán', { size: 1.5 })
    store.applyTaskPanel()

    // 4. Revolve
    store.openTaskPanel('revolve', 'Revolución', { angle: 180 })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    expect(updatedBody?.features.length).toBe(4)

    const hole = updatedBody?.features.find((f) => f.type === 'hole')
    expect(hole?.parameters.diameter).toBe(12)
    expect(hole?.parameters.depth).toBe(25)

    const fillet = updatedBody?.features.find((f) => f.type === 'fillet')
    expect(fillet?.parameters.radius).toBe(4)

    const chamfer = updatedBody?.features.find((f) => f.type === 'chamfer')
    expect(chamfer?.parameters.size).toBe(1.5)

    const revolve = updatedBody?.features.find((f) => f.type === 'revolve')
    expect(revolve?.parameters.angle).toBe(180)
  })

  it('12. Mecánica Avanzada: Plano Datum de Referencia (Inclinación y Desfase 3D)', () => {
    const store = useDocumentStore.getState()
    store.createBody('Cuadro_Bicicleta')

    // Crear Plano Datum para tubo de dirección (73 grados)
    store.openTaskPanel('datum_plane', 'Plano Datum Dirección', {
      basePlane: 'xz',
      offset: 150,
      angleY: 73,
      angleX: 0,
      angleZ: 0,
    })
    store.applyTaskPanel()

    const datums = useDocumentStore.getState().datumPlanes
    expect(datums.length).toBe(1)
    expect(datums[0].basePlane).toBe('xz')
    expect(datums[0].angleY).toBe(73)
    expect(datums[0].offset).toBe(150)
    expect(datums[0].visible).toBe(true)

    // Ocultar y Renombrar Plano Datum
    store.toggleVisibility(datums[0].id)
    expect(useDocumentStore.getState().datumPlanes[0].visible).toBe(false)

    store.renameObject(datums[0].id, 'Plano_Tubo_Direccion')
    expect(useDocumentStore.getState().datumPlanes[0].name).toBe('Plano_Tubo_Direccion')

    // Eliminar con deleteSelectedObject
    store.setSelectedObjectId(datums[0].id)
    store.deleteSelectedObject()
    expect(useDocumentStore.getState().datumPlanes.length).toBe(0)
  })

  it('13. Mecánica Avanzada: Barrido Tubular (Pipe / Sweep) y Simetría Paramétrica (Mirror)', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Tubo_Escape_Motor')

    // 1. Barrido Tubular (Pipe)
    store.openTaskPanel('pipe', 'Barrido Tubular Escape', {
      pipeRadius: 20,
      pipeThickness: 2,
      pipeLength: 500,
      pipeCurvature: 45,
      pipeHollow: true,
    })
    store.applyTaskPanel()

    // 2. Simetría Paramétrica (Mirror)
    store.openTaskPanel('mirror', 'Simetría Central', {
      mirrorPlane: 'xz',
    })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    expect(updatedBody?.features.length).toBe(2)

    const pipe = updatedBody?.features.find((f) => f.type === 'pipe')
    expect(pipe).toBeDefined()
    expect(pipe?.parameters.pipeRadius).toBe(20)
    expect(pipe?.parameters.pipeThickness).toBe(2)
    expect(pipe?.parameters.pipeLength).toBe(500)
    expect(pipe?.parameters.pipeCurvature).toBe(45)
    expect(pipe?.parameters.pipeHollow).toBe(true)

    const mirror = updatedBody?.features.find((f) => f.type === 'mirror')
    expect(mirror).toBeDefined()
    expect(mirror?.parameters.mirrorPlane).toBe('xz')
  })

  it('14. Mecánica de Motor: Patrón Lineal (Linear Pattern - Aletas de refrigeración)', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Cilindro_Motor_125cc')

    // Extruir base de aleta
    store.openTaskPanel('pad', 'Aleta Base', { length: 5, width: 140, height: 140 })
    store.applyTaskPanel()

    // Crear Patrón Lineal de 8 aletas con 12 mm de separación en eje Y
    store.openTaskPanel('linear_pattern', 'Aletas Cilindro', {
      patternOccurrences: 8,
      patternSpacing: 12,
      patternDirection: 'y',
    })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    expect(updatedBody?.features.length).toBe(2)

    const linPat = updatedBody?.features.find((f) => f.type === 'linear_pattern')
    expect(linPat).toBeDefined()
    expect(linPat?.parameters.patternOccurrences).toBe(8)
    expect(linPat?.parameters.patternSpacing).toBe(12)
    expect(linPat?.parameters.patternDirection).toBe('y')
  })

  it('15. Mecánica de Motor: Patrón Polar (Polar Pattern - Tornillería y Pernos de Culata)', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Culata_Motor')

    // Taladro inicial
    store.openTaskPanel('hole', 'Perno Culata', { diameter: 8, depth: 40 })
    store.applyTaskPanel()

    // Patrón Polar de 6 pernos a 45 mm de radio en 360°
    store.openTaskPanel('polar_pattern', 'Círculo de Pernos', {
      patternOccurrences: 6,
      patternRadius: 45,
      patternAngle: 360,
    })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    expect(updatedBody?.features.length).toBe(2)

    const polPat = updatedBody?.features.find((f) => f.type === 'polar_pattern')
    expect(polPat).toBeDefined()
    expect(polPat?.parameters.patternOccurrences).toBe(6)
    expect(polPat?.parameters.patternRadius).toBe(45)
    expect(polPat?.parameters.patternAngle).toBe(360)
  })

  it('16. Mecánica de Motor: Taladros Normalizados ISO Métrica con Avellanado', () => {
    const store = useDocumentStore.getState()
    const body = store.createBody('Bloque_Carter')

    store.openTaskPanel('hole', 'Taladro M8 Avellanado', {
      diameter: 6.8,
      depth: 35,
      holeStandard: 'ISO_METRIC',
      holeThread: 'M8',
      holeType: 'counterbore',
    })
    store.applyTaskPanel()

    const updatedBody = useDocumentStore.getState().bodies.find((b) => b.id === body.id)
    const hole = updatedBody?.features.find((f) => f.type === 'hole')

    expect(hole).toBeDefined()
    expect(hole?.parameters.diameter).toBe(6.8)
    expect(hole?.parameters.depth).toBe(35)
  })
})
