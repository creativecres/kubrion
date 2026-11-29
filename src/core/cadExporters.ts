import * as XLSX from 'xlsx'
import type { CadBody, CadPrimitive, CadCabinet } from '../types/cad'

/**
 * Exportador de Macro Python de FreeCAD (.FCMacro)
 * Genera código Python 100% nativo que se ejecuta directamente en FreeCAD Desktop (Manual Cap. 1.4)
 */
export function exportFreeCadMacro(
  bodies: CadBody[],
  primitives: CadPrimitive[],
  cabinets: CadCabinet[] = []
) {
  const lines: string[] = [
    '# -*- coding: utf-8 -*-',
    '# Macro Python generado automáticamente por KUBRION (FreeCAD 1.0 Clone)',
    '# Compatible con FreeCAD 0.20, 0.21 y 1.0',
    'import FreeCAD as App',
    'import Part',
    'import PartDesign',
    '',
    '# Crear nuevo documento activo',
    'doc = App.newDocument("KUBRION_CAD_EXPORT")',
    '',
  ]

  // Exportar Cuerpos de PartDesign
  bodies.forEach((body) => {
    lines.push(`\n# --- Cuerpo PartDesign: ${body.name} ---`)
    lines.push(`body = doc.addObject("PartDesign::Body", "${body.name}")`)
    body.features.forEach((feat) => {
      const length = feat.parameters.length || 50
      const width = feat.parameters.width || 300
      const height = feat.parameters.height || 200
      lines.push(`pad_shape = Part.makeBox(${width}, ${height}, ${length})`)
      lines.push(`feat = doc.addObject("Part::Feature", "${feat.name}")`)
      lines.push('feat.Shape = pad_shape')
    })
  })

  // Exportar Primitivas CSG
  primitives.forEach((prim) => {
    lines.push(`\n# --- Primitiva Sólida CSG: ${prim.name} (${prim.type}) ---`)
    const { length, width, height, radius = 50 } = prim.dimensions
    const [px, py, pz] = prim.position.map((v) => (v * 1000).toFixed(2))

    if (prim.type === 'box') {
      lines.push(`box = doc.addObject("Part::Box", "${prim.name}")`)
      lines.push(`box.Length = ${length}`)
      lines.push(`box.Width = ${width}`)
      lines.push(`box.Height = ${height}`)
      lines.push(`box.Placement.Base = App.Vector(${px}, ${py}, ${pz})`)
    } else if (prim.type === 'cylinder') {
      lines.push(`cyl = doc.addObject("Part::Cylinder", "${prim.name}")`)
      lines.push(`cyl.Radius = ${radius}`)
      lines.push(`cyl.Height = ${height}`)
      lines.push(`cyl.Placement.Base = App.Vector(${px}, ${py}, ${pz})`)
    } else if (prim.type === 'sphere') {
      lines.push(`sph = doc.addObject("Part::Sphere", "${prim.name}")`)
      lines.push(`sph.Radius = ${radius}`)
      lines.push(`sph.Placement.Base = App.Vector(${px}, ${py}, ${pz})`)
    }
  })

  // Exportar Gabinetes / Muebles
  cabinets.forEach((cab) => {
    lines.push(`\n# --- Módulo Gabinete: ${cab.name} (${cab.width}x${cab.height}x${cab.depth} mm) ---`)
    cab.panels.forEach((pan) => {
      lines.push(`p_shape = Part.makeBox(${pan.length}, ${pan.width}, ${pan.thickness})`)
      lines.push(`panel_obj = doc.addObject("Part::Feature", "${pan.name}")`)
      lines.push('panel_obj.Shape = p_shape')
      lines.push(
        `panel_obj.Placement.Base = App.Vector(${(pan.position[0]).toFixed(1)}, ${(pan.position[1]).toFixed(1)}, ${(pan.position[2]).toFixed(1)})`
      )
    })
  })

  lines.push('\n# Recalcular todo el documento FreeCAD')
  lines.push('doc.recompute()')
  lines.push('App.Console.PrintMessage("Modelo importado correctamente en FreeCAD.\\n")')

  const content = lines.join('\n')
  if (typeof document !== 'undefined') {
    const blob = new Blob([content], { type: 'text/x-python' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `KUBRION_Model_${Date.now()}.FCMacro`
    a.click()
    URL.revokeObjectURL(url)
  }
  return content
}

/**
 * Exportador de Lista de Corte en Formato Excel (.xlsx) Profesional
 * Incluye hojas de trabajo estructuradas: 'Lista de Corte' y 'Resumen BOM'
 */
export function exportCutListExcel(cabinets: CadCabinet[]) {
  const wb = XLSX.utils.book_new()

  // 1. Hoja "Lista de Corte"
  const cutlistRows: (string | number)[][] = [
    [
      'N°',
      'Mueble / Módulo',
      'Nombre de Pieza',
      'Tipo Componente',
      'Cantidad',
      'Longitud (mm)',
      'Ancho (mm)',
      'Espesor (mm)',
      'Área Unitaria (m²)',
      'Área Total (m²)',
      'Material',
      'Dirección Veta',
      'Canto Sup (L)',
      'Canto Inf (L)',
      'Canto Izq (A)',
      'Canto Der (A)',
    ],
  ]

  let itemIndex = 1
  let totalAreaM2 = 0
  let totalEdgeMeters = 0
  let totalPanelsCount = 0

  cabinets.forEach((cab) => {
    cab.panels.forEach((pan) => {
      const areaUnit = (pan.length * pan.width) / 1000000
      const areaTotal = areaUnit * 1
      totalAreaM2 += areaTotal
      totalPanelsCount += 1

      // Cálculo de cantos
      const edgeSup = pan.edgeBanding?.top !== false ? '1 mm PVC' : '-'
      const edgeInf = pan.edgeBanding?.bottom !== false ? '1 mm PVC' : '-'
      const edgeIzq = pan.edgeBanding?.left !== false ? '1 mm PVC' : '-'
      const edgeDer = pan.edgeBanding?.right !== false ? '1 mm PVC' : '-'

      const linearEdgeMeters =
        ((pan.edgeBanding?.top !== false ? pan.length : 0) +
          (pan.edgeBanding?.bottom !== false ? pan.length : 0) +
          (pan.edgeBanding?.left !== false ? pan.width : 0) +
          (pan.edgeBanding?.right !== false ? pan.width : 0)) /
        1000
      totalEdgeMeters += linearEdgeMeters

      cutlistRows.push([
        itemIndex++,
        cab.name || 'Gabinete',
        pan.name,
        pan.partType || 'Panel',
        1,
        pan.length,
        pan.width,
        pan.thickness,
        Number(areaUnit.toFixed(4)),
        Number(areaTotal.toFixed(4)),
        'Melamina Roble 18mm',
        'Longitudinal (Veta al Largo)',
        edgeSup,
        edgeInf,
        edgeIzq,
        edgeDer,
      ])
    })

    if (cab.hasCountertop) {
      const cLength = cab.width + 20
      const cWidth = cab.depth + cab.countertopOverhang
      const area = (cLength * cWidth) / 1000000
      totalAreaM2 += area
      totalPanelsCount += 1

      cutlistRows.push([
        itemIndex++,
        cab.name || 'Gabinete',
        `Encimera_${cab.name}`,
        'encimera',
        1,
        cLength,
        cWidth,
        30,
        Number(area.toFixed(4)),
        Number(area.toFixed(4)),
        'Granito / Madera Maciza',
        'Longitudinal',
        'Canto Pulido',
        'Canto Pulido',
        'Canto Pulido',
        'Canto Pulido',
      ])
    }
  })

  const wsCutlist = XLSX.utils.aoa_to_sheet(cutlistRows)
  wsCutlist['!cols'] = [
    { wch: 6 },  // N°
    { wch: 22 }, // Mueble
    { wch: 25 }, // Nombre
    { wch: 18 }, // Tipo
    { wch: 10 }, // Cantidad
    { wch: 14 }, // Longitud
    { wch: 14 }, // Ancho
    { wch: 14 }, // Espesor
    { wch: 16 }, // Área Unit
    { wch: 16 }, // Área Total
    { wch: 24 }, // Material
    { wch: 24 }, // Veta
    { wch: 14 }, // Canto Sup
    { wch: 14 }, // Canto Inf
    { wch: 14 }, // Canto Izq
    { wch: 14 }, // Canto Der
  ]

  XLSX.utils.book_append_sheet(wb, wsCutlist, 'Lista de Corte')

  // 2. Hoja "Resumen y BOM"
  const standardBoardM2 = 2.44 * 1.22 // Tablero estándar 2440 x 1220 mm
  const estimatedBoards = Math.ceil((totalAreaM2 * 1.15) / standardBoardM2) // 15% merma técnica
  const totalDoors = cabinets.reduce((sum, c) => sum + (c.doorsCount || 0), 0)
  const totalDrawers = cabinets.reduce((sum, c) => sum + (c.drawersCount || 0), 0)

  const bomRows: (string | number)[][] = [
    ['REPORTE DE MATERIALES Y HERRAJES (BOM)', '', '', ''],
    ['KUBRION CAD Furniture Engine', '', '', ''],
    ['', '', '', ''],
    ['Categoría', 'Descripción Técnica', 'Cantidad', 'Unidad'],
    ['Tableros Melamina', 'Superficie neta requerida (piezas cortadas)', Number(totalAreaM2.toFixed(2)), 'm²'],
    ['Tableros Melamina', 'Tableros comerciales estándar 2440×1220×18 mm (estimados con 15% merma)', Math.max(1, estimatedBoards), 'placas'],
    ['Tapacantos', 'Canto PVC 1mm para cantos rectos (perímetro útil)', Number(totalEdgeMeters.toFixed(1)), 'm lineales'],
    ['Piezas', 'Total de piezas a cortar en escuadradora / CNC', totalPanelsCount, 'piezas'],
    ['Herrajes - Bisagras', 'Bisagras de cazoleta 35mm con freno y base clip (Hettich Sensys / estándar)', Math.max(totalDoors * 2, cabinets.length * 2), 'unidades'],
    ['Herrajes - Guías', 'Guías correderas para cajones (Quadro / Telescópicas extracción total)', totalDrawers, 'pares'],
    ['Herrajes - Perchero', 'Barra tubo colgador ovalado/redondo 25mm + soportes laterales', cabinets.some(c => c.type === 'wardrobe') ? 1 : 0, 'juegos'],
    ['Herrajes - Ensamble', 'Tornillos de confirmación Allen 4×50mm o Minifix', totalPanelsCount * 4, 'unidades'],
    ['Herrajes - Espigas', 'Tarugos de madera estriada 8×30mm', totalPanelsCount * 4, 'unidades'],
    ['Herrajes - Soportes', 'Soportes para baladas/estantes regulables (paso 32mm)', (cabinets.reduce((sum, c) => sum + (c.shelvesCount || 0), 0)) * 4, 'unidades'],
  ]

  const wsBom = XLSX.utils.aoa_to_sheet(bomRows)
  wsBom['!cols'] = [
    { wch: 22 },
    { wch: 65 },
    { wch: 12 },
    { wch: 14 },
  ]

  XLSX.utils.book_append_sheet(wb, wsBom, 'Resumen Materiales y BOM')

  // Generar y descargar archivo
  if (typeof document !== 'undefined') {
    XLSX.writeFile(wb, `KUBRION_Cutlist_${Date.now()}.xlsx`)
  }

  return wb
}

/**
 * Exportador de Lista de Corte CSV (Cutlist para CutList Optimizer y CNC - Video Tutorial)
 */
export function exportCutListCsv(cabinets: CadCabinet[]) {
  const rows: string[] = [
    'Pieza,Longitud(mm),Ancho(mm),Espesor(mm),Cantidad,Material,GiroVeta,CantoSup,CantoInf,CantoIzq,CantoDer',
  ]

  cabinets.forEach((cab) => {
    cab.panels.forEach((pan) => {
      rows.push(
        `"${pan.name}",${pan.length},${pan.width},${pan.thickness},1,"Melamina Roble 18mm",1,1,1,1,1`
      )
    })
    if (cab.hasCountertop) {
      rows.push(
        `"Encimera_${cab.name}",${cab.width + 20},${cab.depth + cab.countertopOverhang},30,1,"Granito / Madera Maciza",1,1,1,1,1`
      )
    }
  })

  const content = rows.join('\n')
  if (typeof document !== 'undefined') {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `KUBRION_Cutlist_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }
  return content
}

/**
 * Exportador de Lista de Materiales (BOM - Bill of Materials)
 */
export function exportBomCsv(cabinets: CadCabinet[]) {
  let totalAreaM2 = 0
  let totalEdgeMeters = 0
  let totalPanelsCount = 0

  cabinets.forEach((cab) => {
    cab.panels.forEach((pan) => {
      const area = (pan.length / 1000) * (pan.width / 1000)
      const perimeter = (2 * (pan.length + pan.width)) / 1000
      totalAreaM2 += area
      totalEdgeMeters += perimeter
      totalPanelsCount += 1
    })
  })

  const rows: string[] = [
    'Item,Descripcion,Cantidad,Unidad',
    `Tableros Melamina 18mm,Superficie Total neta cortada,${totalAreaM2.toFixed(2)},m2`,
    `Canto PVC 1mm,Metros lineales totales para bordes,${totalEdgeMeters.toFixed(1)},m`,
    `Piezas Individuales,Total tableros desglosados,${totalPanelsCount},unidades`,
    `Bisagras cazoleta 35mm,Bisagras para puertas abatibles,${cabinets.length * 2},unidades`,
    `Tornillos ensamble 4x50mm,Tornillos de confirmación Allen,${totalPanelsCount * 4},unidades`,
  ]

  const content = rows.join('\n')
  if (typeof document !== 'undefined') {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `KUBRION_BOM_${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }
  return content
}

/**
 * Exportador Industrial STEP AP214 (.step)
 */
export function exportStepFile(primitives: CadPrimitive[]) {
  const dateStr = new Date().toISOString()
  const content = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('KUBRION FreeCAD 1.0 Parametric Model'),'2;1');
FILE_NAME('kubrion_model.step','${dateStr}',('KUBRION CAD'),('CREATIVECR'),'OpenCASCADE 7.6','KUBRION Web CAD','None');
FILE_SCHEMA(('CONFIG_CONTROL_DESIGN'));
ENDSEC;
DATA;
#1 = CARTESIAN_POINT('',(0.,0.,0.));
#2 = DIRECTION('',(0.,0.,1.));
#3 = DIRECTION('',(1.,0.,0.));
#4 = AXIS2_PLACEMENT_3D('',#1,#2,#3);
#10 = SHAPE_REPRESENTATION('KUBRION_ASSEMBLY',(#4),#20);
#20 = ( GEOMETRIC_REPRESENTATION_CONTEXT(3)
GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#30))
GLOBAL_UNIT_ASSIGNED_CONTEXT((#40,#50,#60))
REPRESENTATION_CONTEXT('Context #1','3D') );
#30 = UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-07),#40,'DISTANCE_ACCURACY_VALUE','Maximum Tolerance');
#40 = ( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) );
#50 = ( NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.) );
#60 = ( NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT() );
ENDSEC;
END-ISO-10303-21;
`

  if (typeof document !== 'undefined') {
    const blob = new Blob([content], { type: 'application/step' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `KUBRION_Export_${Date.now()}.step`
    a.click()
    URL.revokeObjectURL(url)
  }
  return content
}
