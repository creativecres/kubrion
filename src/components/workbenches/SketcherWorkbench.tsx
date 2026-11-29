import { useState, useRef, useEffect, useCallback } from 'react'
import { useDocumentStore } from '../../core/documentStore'
import type { SketchLine, SketchCircle, SketchRect, SketchPoint, SketchConstraint } from '../../types/cad'
import { QtTooltip } from '../common/QtTooltip'

type ToolMode = 'select' | 'point' | 'line' | 'polyline' | 'rectangle' | 'circle' | 'slot'
type ConstraintType = 'coincident' | 'horizontal' | 'vertical' | 'parallel' | 'perpendicular' | 'tangent' | 'equal' | 'lock' | 'hdist' | 'vdist' | 'length' | 'angle'

export function SketcherWorkbench() {
  const setActiveWorkbench = useDocumentStore((s) => s.setActiveWorkbench)
  const openTaskPanel = useDocumentStore((s) => s.openTaskPanel)
  const addLog = useDocumentStore((s) => s.addLog)
  const sketches = useDocumentStore((s) => s.sketches)
  const activeSketchId = useDocumentStore((s) => s.activeSketchId)
  const updateSketch = useDocumentStore((s) => s.updateSketch)
  const createSketch = useDocumentStore((s) => s.createSketch)

  const currentSketch = sketches.find((s) => s.id === activeSketchId) || sketches[0]

  useEffect(() => {
    if (!currentSketch && sketches.length === 0) {
      createSketch('xy')
    }
  }, [currentSketch, sketches.length, createSketch])

  const svgRef = useRef<SVGSVGElement | null>(null)

  // Zoom & Pan del Lienzo 2D
  const [zoom, setZoom] = useState(1.0)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const panStartRef = useRef<{ x: number; y: number } | null>(null)
  const rightDownPosRef = useRef<{ x: number; y: number } | null>(null)

  // Herramienta Activa y Selección
  const [activeTool, setActiveTool] = useState<ToolMode>('select')
  const [selectedEntity, setSelectedEntity] = useState<{
    type: 'rect' | 'line' | 'circle' | 'point' | 'vertex'
    id: string
    vertexIdx?: number
  } | null>(null)

  // Estado de Dibujo en Vivo
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null)
  const [currentMouse, setCurrentMouse] = useState<{ x: number; y: number } | null>(null)
  const isMouseDownRef = useRef(false)

  // Arrastre de Vértices en Modo Selección
  const [draggingVertex, setDraggingVertex] = useState<{
    entityType: 'rect' | 'line' | 'point'
    id: string
    vertexIdx?: number
  } | null>(null)

  // Edición In-Canvas de Cotas Paramétricas al Hacer Doble Clic (Comportamiento Canónico FreeCAD)
  const [editingDim, setEditingDim] = useState<{
    type: 'rectW' | 'rectH' | 'line' | 'circle'
    id: string
    currentValue: number
    screenX: number
    screenY: number
    label: string
  } | null>(null)
  const [dimInputVal, setDimInputVal] = useState<string>('')

  const handleStartEditDim = (
    e: React.MouseEvent,
    type: 'rectW' | 'rectH' | 'line' | 'circle',
    id: string,
    currentValue: number,
    label: string
  ) => {
    e.stopPropagation()
    e.preventDefault()
    setEditingDim({
      type,
      id,
      currentValue: Math.round(currentValue),
      screenX: e.clientX,
      screenY: e.clientY,
      label,
    })
    setDimInputVal(String(Math.round(currentValue)))
  }

  const handleApplyDim = () => {
    if (!editingDim || !currentSketch) return
    const newVal = Math.max(1, Number(dimInputVal))
    if (isNaN(newVal)) {
      setEditingDim(null)
      return
    }

    if (editingDim.type === 'rectW') {
      const updatedRects = currentSketch.rectangles.map((r) =>
        r.id === editingDim.id ? { ...r, w: newVal } : r
      )
      const updatedConstraints = currentSketch.constraints.map((c) =>
        c.entityIds.includes(editingDim.id) && c.type === 'distanceX' ? { ...c, value: newVal } : c
      )
      updateSketch(currentSketch.id, {
        rectangles: updatedRects,
        constraints: updatedConstraints,
        dof: Math.max(0, currentSketch.dof - 1),
      })
      addLog('success', `Sketcher: Cota horizontal modificada a ${newVal} mm.`)
    } else if (editingDim.type === 'rectH') {
      const updatedRects = currentSketch.rectangles.map((r) =>
        r.id === editingDim.id ? { ...r, h: newVal } : r
      )
      const updatedConstraints = currentSketch.constraints.map((c) =>
        c.entityIds.includes(editingDim.id) && c.type === 'distanceY' ? { ...c, value: newVal } : c
      )
      updateSketch(currentSketch.id, {
        rectangles: updatedRects,
        constraints: updatedConstraints,
        dof: Math.max(0, currentSketch.dof - 1),
      })
      addLog('success', `Sketcher: Cota vertical modificada a ${newVal} mm.`)
    } else if (editingDim.type === 'line') {
      const targetLine = currentSketch.lines.find((l) => l.id === editingDim.id)
      if (targetLine) {
        const angle = Math.atan2(targetLine.y2 - targetLine.y1, targetLine.x2 - targetLine.x1)
        const updatedLines = currentSketch.lines.map((l) =>
          l.id === editingDim.id
            ? {
              ...l,
              x2: Math.round(l.x1 + Math.cos(angle) * newVal),
              y2: Math.round(l.y1 + Math.sin(angle) * newVal),
            }
            : l
        )
        updateSketch(currentSketch.id, {
          lines: updatedLines,
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('success', `Sketcher: Longitud de línea modificada a ${newVal} mm.`)
      }
    } else if (editingDim.type === 'circle') {
      const updatedCircles = currentSketch.circles.map((c) =>
        c.id === editingDim.id ? { ...c, r: newVal } : c
      )
      const updatedConstraints = currentSketch.constraints.map((c) =>
        c.entityIds.includes(editingDim.id) && c.type === 'radius' ? { ...c, value: newVal } : c
      )
      updateSketch(currentSketch.id, {
        circles: updatedCircles,
        constraints: updatedConstraints,
        dof: Math.max(0, currentSketch.dof - 1),
      })
      addLog('success', `Sketcher: Radio de círculo modificado a ${newVal} mm (Ø${newVal * 2} mm).`)
    }

    setEditingDim(null)
  }

  // Proyección exacta W3C de pantalla (clientX, clientY) a coordenadas métricas CAD (mm)
  const getSvgCoordinates = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const svg = svgRef.current
      if (!svg) return { x: 0, y: 0 }
      const pt = svg.createSVGPoint()
      pt.x = clientX
      pt.y = clientY
      const ctm = svg.getScreenCTM()
      if (!ctm) return { x: 0, y: 0 }
      const svgP = pt.matrixTransform(ctm.inverse())
      return {
        x: Math.round((svgP.x - pan.x) / zoom),
        y: Math.round((svgP.y - pan.y) / zoom),
      }
    },
    [pan.x, pan.y, zoom]
  )

  // Atajos de teclado del Sketcher (Supr, Escape, H, V, C, D, L)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'Escape') {
        setDrawStart(null)
        setCurrentMouse(null)
        setActiveTool('select')
        setSelectedEntity(null)
        addLog('info', 'Sketcher: Herramienta cancelada. Regreso a modo Selección.')
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!selectedEntity || !currentSketch) return
        e.preventDefault()
        if (selectedEntity.type === 'rect') {
          updateSketch(currentSketch.id, {
            rectangles: currentSketch.rectangles.filter((r) => r.id !== selectedEntity.id),
          })
          addLog('info', 'Sketcher: Rectángulo eliminado.')
        } else if (selectedEntity.type === 'line') {
          updateSketch(currentSketch.id, {
            lines: currentSketch.lines.filter((l) => l.id !== selectedEntity.id),
          })
          addLog('info', 'Sketcher: Línea eliminada.')
        } else if (selectedEntity.type === 'circle') {
          updateSketch(currentSketch.id, {
            circles: currentSketch.circles.filter((c) => c.id !== selectedEntity.id),
          })
          addLog('info', 'Sketcher: Círculo eliminado.')
        } else if (selectedEntity.type === 'point') {
          updateSketch(currentSketch.id, {
            points: (currentSketch.points || []).filter((p) => p.id !== selectedEntity.id),
          })
          addLog('info', 'Sketcher: Punto eliminado.')
        }
        setSelectedEntity(null)
      } else if (e.key.toLowerCase() === 'h') {
        applyConstraint('horizontal', 'Horizontal')
      } else if (e.key.toLowerCase() === 'v') {
        applyConstraint('vertical', 'Vertical')
      } else if (e.key.toLowerCase() === 'c') {
        applyConstraint('coincident', 'Coincidencia')
      } else if (e.key.toLowerCase() === 'l') {
        applyConstraint('lock', 'Bloqueo')
      } else if (e.key.toLowerCase() === 'd') {
        applyConstraint('length', 'Longitud')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedEntity, currentSketch, updateSketch, addLog])

  // Finalizar y crear entidad geométrica
  const commitEntity = (x1: number, y1: number, x2: number, y2: number) => {
    if (!currentSketch) return

    const dist = Math.hypot(x2 - x1, y2 - y1)

    if (activeTool === 'line') {
      if (dist < 3) return
      const newLine: SketchLine = {
        id: `line_${Date.now()}`,
        x1,
        y1,
        x2,
        y2,
      }
      const updatedLines = [...(currentSketch.lines || []), newLine]
      updateSketch(currentSketch.id, {
        lines: updatedLines,
        dof: Math.max(0, currentSketch.dof + 2),
      })
      setSelectedEntity({ type: 'line', id: newLine.id })
      setActiveTool('select')
      addLog('success', `Sketcher: Línea creada de (${x1}, ${y1}) a (${x2}, ${y2}) mm. Longitud: ${Math.round(dist)} mm.`)
    } else if (activeTool === 'polyline') {
      if (dist < 3) return

      // Comprobar si se hace clic cerca del primer punto de la polilínea para cerrar el contorno
      const firstLine = currentSketch.lines[currentSketch.lines.length - 1]
      const isLoopClosing = firstLine && Math.hypot(x2 - firstLine.x1, y2 - firstLine.y1) < 15

      const endX = isLoopClosing ? firstLine.x1 : x2
      const endY = isLoopClosing ? firstLine.y1 : y2

      const newLine: SketchLine = {
        id: `line_${Date.now()}`,
        x1,
        y1,
        x2: endX,
        y2: endY,
      }
      const updatedLines = [...(currentSketch.lines || []), newLine]
      updateSketch(currentSketch.id, {
        lines: updatedLines,
        dof: Math.max(0, currentSketch.dof + (isLoopClosing ? 0 : 1)),
      })
      setSelectedEntity({ type: 'line', id: newLine.id })

      if (isLoopClosing) {
        setDrawStart(null)
        setCurrentMouse(null)
        setActiveTool('select')
        addLog('success', `Sketcher: Polilínea cerrada en bucle continuo.`)
        return
      }

      // Continuar polilínea desde el nuevo punto
      setDrawStart({ x: endX, y: endY })
      setCurrentMouse({ x: endX, y: endY })
      addLog('info', `Sketcher: Tramo de polilínea añadido. Clic para continuar o Clic derecho/Escape para terminar.`)
      return
    } else if (activeTool === 'rectangle') {
      const rx = Math.min(x1, x2)
      const ry = Math.min(y1, y2)
      const rw = Math.abs(x2 - x1)
      const rh = Math.abs(y2 - y1)
      if (rw < 5 || rh < 5) return
      const newRect: SketchRect = {
        id: `rect_${Date.now()}`,
        x: rx,
        y: ry,
        w: rw,
        h: rh,
      }
      const updatedRects = [...(currentSketch.rectangles || []), newRect]
      updateSketch(currentSketch.id, {
        rectangles: updatedRects,
        dof: Math.max(0, currentSketch.dof + 2),
      })
      setSelectedEntity({ type: 'rect', id: newRect.id })
      setActiveTool('select')
      addLog('success', `Sketcher: Rectángulo ${rw} × ${rh} mm creado.`)
    } else if (activeTool === 'circle') {
      const radius = Math.round(dist)
      if (radius < 4) return
      const newCircle: SketchCircle = {
        id: `circ_${Date.now()}`,
        cx: x1,
        cy: y1,
        r: radius,
      }
      const updatedCircles = [...(currentSketch.circles || []), newCircle]
      updateSketch(currentSketch.id, {
        circles: updatedCircles,
        dof: Math.max(0, currentSketch.dof + 1),
      })
      setSelectedEntity({ type: 'circle', id: newCircle.id })
      setActiveTool('select')
      addLog('success', `Sketcher: Círculo con radio R${radius} mm (Ø${radius * 2} mm) creado.`)
    } else if (activeTool === 'slot') {
      const rw = Math.max(20, Math.abs(x2 - x1))
      const rh = Math.max(16, Math.abs(y2 - y1))
      const newSlot: SketchRect = {
        id: `slot_${Date.now()}`,
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        w: rw,
        h: rh,
        isSlot: true,
      }
      const updatedRects = [...(currentSketch.rectangles || []), newSlot]
      updateSketch(currentSketch.id, {
        rectangles: updatedRects,
        dof: Math.max(0, currentSketch.dof + 2),
      })
      setSelectedEntity({ type: 'rect', id: newSlot.id })
      setActiveTool('select')
      addLog('success', `Sketcher: Ranura paramétrica (Slot) creada (${rw} × ${rh} mm).`)
    }

    setDrawStart(null)
    setCurrentMouse(null)
  }

  // Eventos de Ratón en el Canvas
  const handleMouseDownCanvas = (e: React.MouseEvent<SVGSVGElement>) => {
    // Botón central (1) o derecho (2) = Paneo (Pan)
    if (e.button === 1 || e.button === 2) {
      e.preventDefault()
      setIsPanning(true)
      panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
      if (e.button === 2) {
        rightDownPosRef.current = { x: e.clientX, y: e.clientY }
      }
      return
    }

    // Botón Izquierdo (0)
    if (e.button === 0 && currentSketch) {
      isMouseDownRef.current = true
      const coords = getSvgCoordinates(e.clientX, e.clientY)

      if (activeTool === 'select') {
        setSelectedEntity(null)
        return
      }

      if (activeTool === 'point') {
        const newPt: SketchPoint = {
          id: `pt_${Date.now()}`,
          x: coords.x,
          y: coords.y,
        }
        const updatedPts = [...(currentSketch.points || []), newPt]
        updateSketch(currentSketch.id, {
          points: updatedPts,
          dof: Math.max(0, currentSketch.dof + 2),
        })
        setSelectedEntity({ type: 'point', id: newPt.id })
        addLog('info', `Sketcher: Punto 2D colocado en (${coords.x}, ${coords.y}) mm.`)
        return
      }

      if (!drawStart) {
        // Inicio de trazo (Primer clic)
        setDrawStart(coords)
        setCurrentMouse(coords)
      } else {
        // Segundo clic: completar figura
        commitEntity(drawStart.x, drawStart.y, coords.x, coords.y)
      }
    }
  }

  const handleMouseMoveCanvas = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isPanning && panStartRef.current) {
      setPan({
        x: e.clientX - panStartRef.current.x,
        y: e.clientY - panStartRef.current.y,
      })
      return
    }

    const coords = getSvgCoordinates(e.clientX, e.clientY)
    setCurrentMouse(coords)

    // Arrastre interactivo de vértices en modo Selección
    if (draggingVertex && currentSketch) {
      if (draggingVertex.entityType === 'rect') {
        const updatedRects = currentSketch.rectangles.map((r) => {
          if (r.id !== draggingVertex.id) return r
          if (draggingVertex.vertexIdx === 0) {
            return { ...r, x: coords.x, y: coords.y, w: r.x + r.w - coords.x, h: r.y + r.h - coords.y }
          } else if (draggingVertex.vertexIdx === 1) {
            return { ...r, y: coords.y, w: coords.x - r.x, h: r.y + r.h - coords.y }
          } else if (draggingVertex.vertexIdx === 2) {
            return { ...r, w: coords.x - r.x, h: coords.y - r.y }
          } else {
            return { ...r, x: coords.x, w: r.x + r.w - coords.x, h: coords.y - r.y }
          }
        })
        updateSketch(currentSketch.id, { rectangles: updatedRects })
      } else if (draggingVertex.entityType === 'line') {
        const updatedLines = currentSketch.lines.map((l) => {
          if (l.id !== draggingVertex.id) return l
          if (draggingVertex.vertexIdx === 1) return { ...l, x1: coords.x, y1: coords.y }
          return { ...l, x2: coords.x, y2: coords.y }
        })
        updateSketch(currentSketch.id, { lines: updatedLines })
      }
    }
  }

  const handleMouseUpCanvas = (e: React.MouseEvent<SVGSVGElement>) => {
    isMouseDownRef.current = false
    setIsPanning(false)
    setDraggingVertex(null)

    // Clic derecho: si fue un clic rápido (< 6px) sin arrastrar, cancelar trazo o deseleccionar
    if (e.button === 2 && rightDownPosRef.current) {
      const dist = Math.hypot(e.clientX - rightDownPosRef.current.x, e.clientY - rightDownPosRef.current.y)
      rightDownPosRef.current = null
      if (dist < 6) {
        if (drawStart) {
          setDrawStart(null)
          setCurrentMouse(null)
          if (activeTool === 'polyline') {
            setActiveTool('select')
          }
          addLog('info', 'Sketcher: Trazo finalizado.')
        } else if (selectedEntity) {
          setSelectedEntity(null)
        } else if (activeTool !== 'select') {
          setActiveTool('select')
        }
      }
      return
    }

    // Si el usuario arrastró con el ratón (Click-and-Drag) y la distancia es suficiente, completar
    if (drawStart && activeTool !== 'select' && activeTool !== 'point' && activeTool !== 'polyline') {
      const coords = getSvgCoordinates(e.clientX, e.clientY)
      const dist = Math.hypot(coords.x - drawStart.x, coords.y - drawStart.y)
      if (dist >= 10) {
        commitEntity(drawStart.x, drawStart.y, coords.x, coords.y)
      }
    }
  }

  const handleWheelCanvas = (e: React.WheelEvent) => {
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.15 : 0.85
    setZoom((z) => Math.min(5.0, Math.max(0.2, Number((z * factor).toFixed(2)))))
  }

  // Aplicación de Restricciones Geométricas en el Croquis (Canon FreeCAD 1.1.4)
  const applyConstraint = (type: ConstraintType, name: string) => {
    if (!currentSketch) return

    // Auto-selección inteligente: si no hay entidad seleccionada, identificar automáticamente la forma activa
    let target = selectedEntity
    if (!target) {
      if (type === 'horizontal' || type === 'vertical' || type === 'parallel' || type === 'perpendicular') {
        if (currentSketch.lines && currentSketch.lines.length > 0) {
          target = { type: 'line', id: currentSketch.lines[currentSketch.lines.length - 1].id }
        } else if (currentSketch.rectangles && currentSketch.rectangles.length > 0) {
          target = { type: 'rect', id: currentSketch.rectangles[0].id }
        }
      } else if (type === 'hdist' || type === 'vdist' || type === 'length') {
        if (currentSketch.rectangles && currentSketch.rectangles.length > 0) {
          target = { type: 'rect', id: currentSketch.rectangles[0].id }
        } else if (currentSketch.lines && currentSketch.lines.length > 0) {
          target = { type: 'line', id: currentSketch.lines[currentSketch.lines.length - 1].id }
        } else if (currentSketch.circles && currentSketch.circles.length > 0) {
          target = { type: 'circle', id: currentSketch.circles[0].id }
        }
      } else if (type === 'coincident') {
        if (currentSketch.rectangles && currentSketch.rectangles.length > 0) {
          target = { type: 'rect', id: currentSketch.rectangles[0].id }
        } else if (currentSketch.lines && currentSketch.lines.length > 0) {
          target = { type: 'line', id: currentSketch.lines[0].id }
        }
      } else if (type === 'lock') {
        if (currentSketch.rectangles && currentSketch.rectangles.length > 0) {
          target = { type: 'rect', id: currentSketch.rectangles[0].id }
        } else if (currentSketch.lines && currentSketch.lines.length > 0) {
          target = { type: 'line', id: currentSketch.lines[0].id }
        }
      }
      if (target) {
        setSelectedEntity(target)
      }
    }

    if (type === 'horizontal') {
      if (target?.type === 'line') {
        const updatedLines = currentSketch.lines.map((l) => (l.id === target.id ? { ...l, y2: l.y1 } : l))
        const newConstraint: SketchConstraint = {
          id: `c_h_${Date.now()}`,
          type: 'horizontal',
          entityIds: [target.id],
        }
        updateSketch(currentSketch.id, {
          lines: updatedLines,
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('success', `Sketcher: Restricción Horizontal (H) aplicada a la línea.`)
      } else if (target?.type === 'rect') {
        const newConstraint: SketchConstraint = {
          id: `c_h_${Date.now()}`,
          type: 'horizontal',
          entityIds: [target.id],
        }
        updateSketch(currentSketch.id, {
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('success', `Sketcher: Restricción Horizontal fijada al rectángulo.`)
      }
    } else if (type === 'vertical') {
      if (target?.type === 'line') {
        const updatedLines = currentSketch.lines.map((l) => (l.id === target.id ? { ...l, x2: l.x1 } : l))
        const newConstraint: SketchConstraint = {
          id: `c_v_${Date.now()}`,
          type: 'vertical',
          entityIds: [target.id],
        }
        updateSketch(currentSketch.id, {
          lines: updatedLines,
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('success', `Sketcher: Restricción Vertical (V) aplicada a la línea.`)
      } else if (target?.type === 'rect') {
        const newConstraint: SketchConstraint = {
          id: `c_v_${Date.now()}`,
          type: 'vertical',
          entityIds: [target.id],
        }
        updateSketch(currentSketch.id, {
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('success', `Sketcher: Restricción Vertical fijada al rectángulo.`)
      }
    } else if (type === 'parallel') {
      if (target?.type === 'line') {
        const otherLine = currentSketch.lines.find((l) => l.id !== target.id)
        let angle = 0
        if (otherLine) {
          angle = Math.atan2(otherLine.y2 - otherLine.y1, otherLine.x2 - otherLine.x1)
        }
        const targetLine = currentSketch.lines.find((l) => l.id === target.id)
        if (targetLine) {
          const len = Math.hypot(targetLine.x2 - targetLine.x1, targetLine.y2 - targetLine.y1)
          const updatedLines = currentSketch.lines.map((l) =>
            l.id === target.id
              ? {
                ...l,
                x2: Math.round(l.x1 + Math.cos(angle) * len),
                y2: Math.round(l.y1 + Math.sin(angle) * len),
              }
              : l
          )
          const newConstraint: SketchConstraint = {
            id: `c_par_${Date.now()}`,
            type: 'parallel',
            entityIds: [target.id],
          }
          updateSketch(currentSketch.id, {
            lines: updatedLines,
            constraints: [...currentSketch.constraints, newConstraint],
            dof: Math.max(0, currentSketch.dof - 1),
          })
          addLog('success', `Sketcher: Restricción de Paralelismo aplicada.`)
        }
      } else {
        const newConstraint: SketchConstraint = {
          id: `c_par_${Date.now()}`,
          type: 'parallel',
          entityIds: target ? [target.id] : [],
        }
        updateSketch(currentSketch.id, {
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('info', `Sketcher: Restricción de Paralelismo registrada.`)
      }
    } else if (type === 'perpendicular') {
      if (target?.type === 'line') {
        const targetLine = currentSketch.lines.find((l) => l.id === target.id)
        if (targetLine) {
          const currentAngle = Math.atan2(targetLine.y2 - targetLine.y1, targetLine.x2 - targetLine.x1)
          const newAngle = currentAngle + Math.PI / 2
          const len = Math.hypot(targetLine.x2 - targetLine.x1, targetLine.y2 - targetLine.y1)
          const updatedLines = currentSketch.lines.map((l) =>
            l.id === target.id
              ? {
                ...l,
                x2: Math.round(l.x1 + Math.cos(newAngle) * len),
                y2: Math.round(l.y1 + Math.sin(newAngle) * len),
              }
              : l
          )
          const newConstraint: SketchConstraint = {
            id: `c_perp_${Date.now()}`,
            type: 'perpendicular',
            entityIds: [target.id],
          }
          updateSketch(currentSketch.id, {
            lines: updatedLines,
            constraints: [...currentSketch.constraints, newConstraint],
            dof: Math.max(0, currentSketch.dof - 1),
          })
          addLog('success', `Sketcher: Restricción Perpendicular aplicada (+90°).`)
        }
      }
    } else if (type === 'coincident') {
      if (target?.type === 'rect') {
        // Fijar vértice superior/izquierdo al origen (0, 0)
        const updatedRects = currentSketch.rectangles.map((r) =>
          r.id === target.id ? { ...r, x: 0, y: 0 } : r
        )
        const newConstraint: SketchConstraint = {
          id: `c_coinc_${Date.now()}`,
          type: 'coincident',
          entityIds: [target.id],
        }
        updateSketch(currentSketch.id, {
          rectangles: updatedRects,
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 2),
        })
        addLog('success', `Sketcher: Vértice de rectángulo anclado al origen (0,0) mediante Coincidencia (C).`)
      } else if (target?.type === 'line') {
        const updatedLines = currentSketch.lines.map((l) =>
          l.id === target.id ? { ...l, x2: l.x2 - l.x1, y2: l.y2 - l.y1, x1: 0, y1: 0 } : l
        )
        const newConstraint: SketchConstraint = {
          id: `c_coinc_${Date.now()}`,
          type: 'coincident',
          entityIds: [target.id],
        }
        updateSketch(currentSketch.id, {
          lines: updatedLines,
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 2),
        })
        addLog('success', `Sketcher: Extremo de línea anclado al origen (0,0).`)
      } else if (target?.type === 'circle') {
        const updatedCircles = currentSketch.circles.map((c) =>
          c.id === target.id ? { ...c, cx: 0, cy: 0 } : c
        )
        updateSketch(currentSketch.id, {
          circles: updatedCircles,
          dof: Math.max(0, currentSketch.dof - 2),
        })
        addLog('success', `Sketcher: Centro de círculo anclado al origen (0,0).`)
      } else {
        const newConstraint: SketchConstraint = {
          id: `c_coinc_${Date.now()}`,
          type: 'coincident',
          entityIds: target ? [target.id] : [],
        }
        updateSketch(currentSketch.id, {
          constraints: [...currentSketch.constraints, newConstraint],
          dof: Math.max(0, currentSketch.dof - 1),
        })
        addLog('success', `Sketcher: Restricción de Coincidencia (C) aplicada.`)
      }
    } else if (type === 'lock') {
      const newConstraint: SketchConstraint = {
        id: `c_lock_${Date.now()}`,
        type: 'coincident',
        entityIds: target ? [target.id] : [],
      }
      updateSketch(currentSketch.id, {
        constraints: [...currentSketch.constraints, newConstraint],
        dof: 0, // Totalmente restringido FreeCAD
      })
      addLog('success', `Sketcher: Restricción de Bloqueo (L) aplicada. ¡Croquis totalmente restringido!`)
    } else if (type === 'hdist' || type === 'vdist') {
      const isVDist = type === 'vdist'
      if (target?.type === 'rect') {
        const targetRect = currentSketch.rectangles.find((r) => r.id === target.id)
        if (targetRect) {
          const currentVal = isVDist ? targetRect.h : targetRect.w
          setEditingDim({
            type: isVDist ? 'rectH' : 'rectW',
            id: targetRect.id,
            currentValue: Math.round(currentVal),
            screenX: window.innerWidth / 2,
            screenY: window.innerHeight / 2 - 40,
            label: isVDist ? 'Cota de Distancia Vertical (Shift+V)' : 'Cota de Distancia Horizontal (Shift+H)',
          })
          setDimInputVal(String(Math.round(currentVal)))
        }
      } else if (target?.type === 'line') {
        const targetLine = currentSketch.lines.find((l) => l.id === target.id)
        if (targetLine) {
          const currentVal = isVDist
            ? Math.abs(targetLine.y2 - targetLine.y1)
            : Math.abs(targetLine.x2 - targetLine.x1)
          setEditingDim({
            type: 'line',
            id: targetLine.id,
            currentValue: Math.round(Math.max(10, currentVal)),
            screenX: window.innerWidth / 2,
            screenY: window.innerHeight / 2 - 40,
            label: isVDist ? 'Cota de Distancia Vertical (Línea)' : 'Cota de Distancia Horizontal (Línea)',
          })
          setDimInputVal(String(Math.round(Math.max(10, currentVal))))
        }
      }
    } else if (type === 'length') {
      if (target?.type === 'line') {
        const targetLine = currentSketch.lines.find((l) => l.id === target.id)
        if (targetLine) {
          const len = Math.hypot(targetLine.x2 - targetLine.x1, targetLine.y2 - targetLine.y1)
          setEditingDim({
            type: 'line',
            id: targetLine.id,
            currentValue: Math.round(len),
            screenX: window.innerWidth / 2,
            screenY: window.innerHeight / 2 - 40,
            label: 'Cota de Longitud / Distancia (D)',
          })
          setDimInputVal(String(Math.round(len)))
        }
      } else if (target?.type === 'circle') {
        const targetCirc = currentSketch.circles.find((c) => c.id === target.id)
        if (targetCirc) {
          setEditingDim({
            type: 'circle',
            id: targetCirc.id,
            currentValue: Math.round(targetCirc.r),
            screenX: window.innerWidth / 2,
            screenY: window.innerHeight / 2 - 40,
            label: 'Radio del Círculo (R)',
          })
          setDimInputVal(String(Math.round(targetCirc.r)))
        }
      } else if (target?.type === 'rect') {
        const targetRect = currentSketch.rectangles.find((r) => r.id === target.id)
        if (targetRect) {
          setEditingDim({
            type: 'rectW',
            id: targetRect.id,
            currentValue: Math.round(targetRect.w),
            screenX: window.innerWidth / 2,
            screenY: window.innerHeight / 2 - 40,
            label: 'Cota de Longitud (Ancho)',
          })
          setDimInputVal(String(Math.round(targetRect.w)))
        }
      }
    }
  }

  // Dimensiones primarias del primer rectángulo para referencia
  const primaryRect = currentSketch?.rectangles[0]

  return (
    <div
      className="flex flex-col w-full h-full bg-[#14171d] text-slate-200 select-none overflow-hidden relative"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* ── BARRA SUPERIOR INTEGRADA DE CROQUIS (PARAMÉTRICA Y SOLVER DOF) ── */}
      <div className="flex flex-wrap h-auto min-h-[36px] items-center justify-between px-2.5 py-1 bg-[#181b22] border-b border-slate-800 text-xs shrink-0 z-20 gap-2">
        {/* Izquierda: Identificador de plano y cotas paramétricas */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#202530] px-2 py-0.5 rounded border border-slate-700 font-mono text-[11px]">
            <span className="text-cyan-400 font-bold">📐 {currentSketch?.name || 'Croquis'}</span>
            <span className="text-slate-400">[{currentSketch?.plane?.toUpperCase() || 'XY'}]</span>
          </div>

          {primaryRect && (
            <div className="flex items-center gap-1.5 bg-[#1b1f28] px-2 py-0.5 rounded border border-slate-700/80 font-mono text-[11px]">
              <span className="text-amber-400 font-bold">Rectángulo:</span>
              <span className="text-slate-300">
                {Math.round(primaryRect.w)} × {Math.round(primaryRect.h)} mm
              </span>
            </div>
          )}

          {/* Grados de Libertad (Solver DOF estilo FreeCAD) */}
          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${(currentSketch?.dof ?? 0) === 0
              ? 'bg-emerald-950/80 border-emerald-500/80 text-emerald-300 font-bold'
              : 'bg-amber-950/80 border-amber-500/80 text-amber-300'
              }`}
          >
            <span className="w-2 h-2 rounded-full inline-block animate-pulse bg-current" />
            <span>
              {(currentSketch?.dof ?? 0) === 0
                ? 'Croquis Totalmente Restringido (0 DOF)'
                : `${currentSketch?.dof ?? 1} Grados de Libertad`}
            </span>
          </div>
        </div>

        {/* Derecha: Acciones Rápidas (Cerrar Croquis y Extruir a 3D) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveWorkbench('partdesign')
              addLog('info', 'Sketcher: Croquis cerrado. Regreso al visor 3D.')
            }}
            title="Cerrar la edición del croquis (Shift+Esc)"
            className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            <img src="/freecad-icons/Sketcher_LeaveSketch.svg" alt="" className="w-3.5 h-3.5" />
            <span>Cerrar Croquis</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveWorkbench('partdesign')
              const w = primaryRect ? Math.round(primaryRect.w) : 300
              const h = primaryRect ? Math.round(primaryRect.h) : 200
              openTaskPanel('pad', 'Parámetros de Extrusión (Pad)', { length: 50, symmetric: false, width: w, height: h })
              addLog('info', `PartDesign: Extruyendo croquis '${currentSketch?.name || 'Croquis'}' (${w}×${h} mm) a 3D.`)
            }}
            title="Extruir este croquis a un sólido 3D con PartDesign Pad"
            className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white border border-blue-400 rounded text-xs font-bold cursor-pointer shadow-xs transition-colors"
          >
            <img src="/freecad-icons/PartDesign_Pad.svg" alt="" className="w-3.5 h-3.5" />
            <span>Extruir Pad ➔</span>
          </button>
        </div>
      </div>

      {/* ── BARRA INTEGRADA DE HERRAMIENTAS DE CROQUIS (SUB-TOOLBAR FREECAD QT) ── */}
      <div className="flex items-center flex-wrap gap-2 px-2 py-1 bg-[#1a1e27] border-b border-slate-800 text-xs shrink-0 z-20 shadow-xs">
        {/* Grupo 1: Geometrías 2D (Iconos Oficiales FreeCAD) */}
        <div className="flex items-center gap-0.5 bg-[#14171f] border border-slate-700/80 rounded px-1.5 py-0.5 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400 px-1 border-r border-slate-700 select-none hidden sm:inline">
            📐 Geometrías:
          </span>

          {/* Herramienta Selección */}
          <QtTooltip
            title="Herramienta de Selección"
            description="Selecciona aristas, curvas o arrastra vértices para modificar cotas métricas en tiempo real."
            shortcut="Escape"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('select')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer text-xs font-bold ${activeTool === 'select'
                ? 'bg-blue-600 border border-blue-400 text-white'
                : 'hover:bg-slate-700 text-slate-300'
                }`}
            >
              🖱️
            </button>
          </QtTooltip>

          {/* Rectángulo */}
          <QtTooltip
            title="Rectángulo 2D"
            description="Traza un rectángulo paramétrico mediante dos clics o arrastre con cotas métricas en vivo."
            shortcut="R"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('rectangle')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${activeTool === 'rectangle'
                ? 'bg-blue-600 border border-blue-400'
                : 'hover:bg-slate-700'
                }`}
            >
              <img src="/freecad-icons/Sketcher_CreateRectangle.svg" alt="Rectángulo" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          {/* Línea */}
          <QtTooltip
            title="Línea 2D"
            description="Dibuja un segmento de recta entre dos puntos con longitud y ángulo interactivo."
            shortcut="L"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('line')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${activeTool === 'line'
                ? 'bg-blue-600 border border-blue-400'
                : 'hover:bg-slate-700'
                }`}
            >
              <img src="/freecad-icons/Sketcher_CreateLine.svg" alt="Línea" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          {/* Polilínea */}
          <QtTooltip
            title="Polilínea Continua"
            description="Dibuja una secuencia de tramos conectados; al hacer clic cerca del punto inicial cierra el contorno."
            shortcut="M"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('polyline')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${activeTool === 'polyline'
                ? 'bg-blue-600 border border-blue-400'
                : 'hover:bg-slate-700'
                }`}
            >
              <img src="/freecad-icons/Sketcher_CreatePolyline.svg" alt="Polilínea" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          {/* Círculo */}
          <QtTooltip
            title="Círculo 2D"
            description="Traza una circunferencia definiendo centro y radio métrico con cotas automáticas."
            shortcut="C"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('circle')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${activeTool === 'circle'
                ? 'bg-blue-600 border border-blue-400'
                : 'hover:bg-slate-700'
                }`}
            >
              <img src="/freecad-icons/Sketcher_CreateCircle.svg" alt="Círculo" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          {/* Punto */}
          <QtTooltip
            title="Punto 2D de Referencia"
            description="Coloca un punto geométrico de referencia para centros de taladros o anclajes de cotas."
            shortcut="P"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('point')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${activeTool === 'point'
                ? 'bg-blue-600 border border-blue-400'
                : 'hover:bg-slate-700'
                }`}
            >
              <img src="/freecad-icons/Sketcher_CreatePoint.svg" alt="Punto" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          {/* Ranura */}
          <QtTooltip
            title="Ranura Paramétrica (Slot)"
            description="Genera una ranura o coliso con extremos semicirculares tangentes y eje de simetría central."
            shortcut="S"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTool('slot')
                setDrawStart(null)
              }}
              className={`w-7 h-7 flex items-center justify-center rounded p-1 transition-colors cursor-pointer ${activeTool === 'slot'
                ? 'bg-blue-600 border border-blue-400'
                : 'hover:bg-slate-700'
                }`}
            >
              <img src="/freecad-icons/Sketcher_CreateSlot.svg" alt="Ranura" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>
        </div>

        <div className="h-4 border-r border-slate-700 shrink-0" />

        {/* Grupo 2: Restricciones Geométricas y Cotas (Color Rojo Canónico FreeCAD) */}
        <div className="flex items-center gap-0.5 bg-[#201318] border border-rose-900/80 rounded px-1.5 py-0.5 shadow-xs">
          <span className="text-[10px] uppercase font-bold tracking-wider text-rose-400 px-1 border-r border-rose-800/80 select-none hidden sm:inline">
            🔒 Restricciones:
          </span>

          <QtTooltip
            title="Restricción Coincidente"
            description="Une dos puntos en uno o ancla un vértice directamente al origen métrico (0,0)."
            shortcut="C"
          >
            <button
              type="button"
              onClick={() => applyConstraint('coincident', 'Coincidencia')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-rose-900/60 border border-transparent hover:border-rose-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Coincident.svg" alt="Coincidente" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Restricción Horizontal"
            description="Alinea una línea o eje de simetría de forma exactamente paralela al eje horizontal X."
            shortcut="H"
          >
            <button
              type="button"
              onClick={() => applyConstraint('horizontal', 'Horizontal')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-rose-900/60 border border-transparent hover:border-rose-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Horizontal.svg" alt="Horizontal" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Restricción Vertical"
            description="Alinea una línea o eje de forma exactamente paralela al eje vertical Y."
            shortcut="V"
          >
            <button
              type="button"
              onClick={() => applyConstraint('vertical', 'Vertical')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-rose-900/60 border border-transparent hover:border-rose-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Vertical.svg" alt="Vertical" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Restricción de Paralelismo"
            description="Fuerza a dos líneas o aristas a mantener idéntico ángulo de inclinación angular."
            shortcut="Shift+P"
          >
            <button
              type="button"
              onClick={() => applyConstraint('parallel', 'Paralelismo')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-rose-900/60 border border-transparent hover:border-rose-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Parallel.svg" alt="Paralelo" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Restricción Perpendicular"
            description="Fija un ángulo recto exacto de 90° entre dos líneas o ejes ortogonales."
            shortcut="N"
          >
            <button
              type="button"
              onClick={() => applyConstraint('perpendicular', 'Perpendicularidad')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-rose-900/60 border border-transparent hover:border-rose-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Perpendicular.svg" alt="Perpendicular" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Restricción de Bloqueo (Lock)"
            description="Fija la posición espacial y cotas dimensionales, alcanzando 0 Grados de Libertad (Totalmente Restringido)."
            shortcut="L"
          >
            <button
              type="button"
              onClick={() => applyConstraint('lock', 'Bloqueo')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-rose-900/60 border border-transparent hover:border-rose-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Block.svg" alt="Bloqueo" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <div className="h-4 border-r border-rose-800/80 mx-0.5" />

          {/* Cotas Numéricas */}
          <QtTooltip
            title="Cota de Distancia Horizontal"
            description="Abre editor paramétrico para fijar el ancho o longitud horizontal en milímetros (mm)."
            shortcut="Shift+H"
          >
            <button
              type="button"
              onClick={() => applyConstraint('hdist', 'Distancia Horizontal')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-amber-900/60 border border-transparent hover:border-amber-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_HorizontalDistance.svg" alt="Distancia H" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Cota de Distancia Vertical"
            description="Abre editor paramétrico para fijar la altura o distancia vertical en milímetros (mm)."
            shortcut="Shift+V"
          >
            <button
              type="button"
              onClick={() => applyConstraint('vdist', 'Distancia Vertical')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-amber-900/60 border border-transparent hover:border-amber-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_VerticalDistance.svg" alt="Distancia V" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>

          <QtTooltip
            title="Cota de Longitud / Radio"
            description="Fija la longitud métrica de una línea o el radio paramétrico de un círculo en milímetros (mm)."
            shortcut="D"
          >
            <button
              type="button"
              onClick={() => applyConstraint('length', 'Longitud')}
              className="w-7 h-7 flex items-center justify-center rounded p-1 hover:bg-amber-900/60 border border-transparent hover:border-amber-500/40 cursor-pointer transition-colors"
            >
              <img src="/freecad-icons/Constraint_Dimension.svg" alt="Cota Distancia" className="w-5 h-5 pointer-events-none" />
            </button>
          </QtTooltip>
        </div>

        {/* Botón Borrar Selección */}
        {selectedEntity && (
          <button
            type="button"
            onClick={() => {
              if (!currentSketch) return
              if (selectedEntity.type === 'rect') {
                updateSketch(currentSketch.id, {
                  rectangles: currentSketch.rectangles.filter((r) => r.id !== selectedEntity.id),
                })
              } else if (selectedEntity.type === 'line') {
                updateSketch(currentSketch.id, {
                  lines: currentSketch.lines.filter((l) => l.id !== selectedEntity.id),
                })
              } else if (selectedEntity.type === 'circle') {
                updateSketch(currentSketch.id, {
                  circles: currentSketch.circles.filter((c) => c.id !== selectedEntity.id),
                })
              } else if (selectedEntity.type === 'point') {
                updateSketch(currentSketch.id, {
                  points: (currentSketch.points || []).filter((p) => p.id !== selectedEntity.id),
                })
              }
              setSelectedEntity(null)
              addLog('info', 'Sketcher: Objeto eliminado.')
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-800/60 hover:bg-rose-700 text-rose-200 border border-rose-600 text-xs cursor-pointer ml-auto"
            title="Eliminar entidad seleccionada (Tecla Supr / Delete)"
          >
            <span>🗑️</span>
            <span>Borrar (Supr)</span>
          </button>
        )}
      </div>

      {/* ── LIENZO SVG 2D TOTALMENTE INTERACTIVO PARA DIBUJAR ── */}
      <div className="relative flex-1 w-full h-full flex items-center justify-center overflow-hidden">
        <svg
          ref={svgRef}
          className="w-full h-full cursor-crosshair select-none"
          viewBox="-500 -350 1000 700"
          onMouseDown={handleMouseDownCanvas}
          onMouseMove={handleMouseMoveCanvas}
          onMouseUp={handleMouseUpCanvas}
          onWheel={handleWheelCanvas}
          onContextMenu={(e) => e.preventDefault()}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Cuadrícula Métrica Paramétrica (CAD Grid) */}
            <defs>
              <pattern id="cadGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#252b37" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect x="-4000" y="-4000" width="8000" height="8000" fill="url(#cadGrid)" />

            {/* Ejes Principales X e Y (Rojo = X horizontal, Verde = Y vertical) */}
            <line x1="-4000" y1="0" x2="4000" y2="0" stroke="#f97316" strokeWidth="1.2" strokeOpacity="0.7" />
            <line x1="0" y1="-4000" x2="0" y2="4000" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.7" />

            {/* Origen (0, 0) */}
            <circle cx="0" cy="0" r="4" fill="#3b82f6" stroke="#ffffff" strokeWidth="1" />
            <text x="8" y="16" fill="#94a3b8" fontSize="10" fontFamily="monospace">
              (0, 0)
            </text>

            {/* 1. RENDERIZADO DE RECTÁNGULOS Y RANURAS (SLOTS) */}
            {currentSketch?.rectangles.map((rect) => {
              const isSelected = selectedEntity?.id === rect.id
              const isFullyConstrained = (currentSketch.dof ?? 1) === 0
              const shapeStroke = isSelected ? '#38bdf8' : isFullyConstrained ? '#00ff7f' : '#fbbf24'

              if (rect.isSlot) {
                const radius = rect.h / 2
                return (
                  <g key={rect.id}>
                    <rect
                      x={rect.x}
                      y={rect.y}
                      width={rect.w}
                      height={rect.h}
                      rx={radius}
                      ry={radius}
                      fill={isSelected ? 'rgba(56, 189, 248, 0.2)' : 'rgba(59, 130, 246, 0.08)'}
                      stroke={shapeStroke}
                      strokeWidth={isSelected ? '2.5' : '1.8'}
                      className="cursor-pointer hover:stroke-sky-300 transition-colors"
                      onMouseDown={(e) => {
                        if (e.button === 1 || e.button === 2) return
                        e.stopPropagation()
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedEntity({ type: 'rect', id: rect.id })
                        setActiveTool('select')
                      }}
                    />
                    {/* Eje Central Ranura */}
                    <line
                      x1={rect.x + radius}
                      y1={rect.y + radius}
                      x2={rect.x + rect.w - radius}
                      y2={rect.y + radius}
                      stroke="#ef4444"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                    <circle cx={rect.x + radius} cy={rect.y + radius} r="3" fill="#ef4444" />
                    <circle cx={rect.x + rect.w - radius} cy={rect.y + radius} r="3" fill="#ef4444" />

                    {/* Vértices / Puntos de Arrastre de la Ranura */}
                    {[
                      { x: rect.x + radius, y: rect.y + radius, idx: 0 },
                      { x: rect.x + rect.w - radius, y: rect.y + radius, idx: 2 },
                    ].map((v) => (
                      <circle
                        key={`${rect.id}_slot_v_${v.idx}`}
                        cx={v.x}
                        cy={v.y}
                        r="5"
                        fill={selectedEntity?.type === 'vertex' && selectedEntity.id === rect.id && selectedEntity.vertexIdx === v.idx ? '#38bdf8' : '#ef4444'}
                        stroke="#ffffff"
                        strokeWidth="1.2"
                        className="cursor-grab active:cursor-grabbing hover:scale-125"
                        onMouseDown={(e) => {
                          if (e.button === 1 || e.button === 2) return
                          e.stopPropagation()
                          setDraggingVertex({ entityType: 'rect', id: rect.id, vertexIdx: v.idx })
                          setSelectedEntity({ type: 'vertex', id: rect.id, vertexIdx: v.idx })
                        }}
                      />
                    ))}

                    {/* Cota Horizontal Ranura */}
                    <g
                      transform={`translate(${rect.x + rect.w / 2}, ${rect.y + rect.h + 18})`}
                      className="cursor-pointer hover:opacity-90"
                      onDoubleClick={(e) => handleStartEditDim(e, 'rectW', rect.id, rect.w, 'Cota Horizontal Ranura')}
                    >
                      <line x1={-rect.w / 2} y1="0" x2={rect.w / 2} y2="0" stroke="#ef4444" strokeWidth="1" />
                      <rect x="-30" y="-10" width="60" height="20" fill="#181b22" rx="3" stroke="#ef4444" strokeWidth="0.8" />
                      <text x="0" y="4" fill="#fca5a5" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {Math.round(rect.w)}.0 mm
                      </text>
                    </g>
                  </g>
                )
              }

              return (
                <g key={rect.id}>
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={rect.w}
                    height={rect.h}
                    fill={isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(59, 130, 246, 0.08)'}
                    stroke={shapeStroke}
                    strokeWidth={isSelected ? '2.5' : '1.8'}
                    className="cursor-pointer hover:stroke-sky-300 transition-colors"
                    onMouseDown={(e) => {
                      if (e.button === 1 || e.button === 2) return
                      e.stopPropagation()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedEntity({ type: 'rect', id: rect.id })
                      setActiveTool('select')
                    }}
                  />

                  {/* Vértices del Rectángulo (Arrastrables) */}
                  {[
                    { x: rect.x, y: rect.y, idx: 0 },
                    { x: rect.x + rect.w, y: rect.y, idx: 1 },
                    { x: rect.x + rect.w, y: rect.y + rect.h, idx: 2 },
                    { x: rect.x, y: rect.y + rect.h, idx: 3 },
                  ].map((v) => (
                    <circle
                      key={`${rect.id}_v_${v.idx}`}
                      cx={v.x}
                      cy={v.y}
                      r="5"
                      fill={selectedEntity?.type === 'vertex' && selectedEntity.id === rect.id && selectedEntity.vertexIdx === v.idx ? '#38bdf8' : '#ef4444'}
                      stroke="#ffffff"
                      strokeWidth="1.2"
                      className="cursor-grab active:cursor-grabbing hover:scale-125"
                      onMouseDown={(e) => {
                        if (e.button === 1 || e.button === 2) return
                        e.stopPropagation()
                        setDraggingVertex({ entityType: 'rect', id: rect.id, vertexIdx: v.idx })
                        setSelectedEntity({ type: 'vertex', id: rect.id, vertexIdx: v.idx })
                      }}
                    />
                  ))}

                  {/* Marcadores Visuales de Restricción FreeCAD */}
                  <g transform={`translate(${rect.x + rect.w / 2}, ${rect.y - 6})`}>
                    <rect x="-8" y="-7" width="16" height="12" fill="#991b1b" rx="2" stroke="#f87171" strokeWidth="0.8" />
                    <text x="0" y="2" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      H
                    </text>
                  </g>
                  <g transform={`translate(${rect.x - 6}, ${rect.y + rect.h / 2})`}>
                    <rect x="-8" y="-7" width="16" height="12" fill="#991b1b" rx="2" stroke="#f87171" strokeWidth="0.8" />
                    <text x="0" y="2" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      V
                    </text>
                  </g>

                  {/* Cota Horizontal */}
                  <g
                    transform={`translate(${rect.x + rect.w / 2}, ${rect.y + rect.h + 18})`}
                    className="cursor-pointer hover:opacity-90"
                    onDoubleClick={(e) => handleStartEditDim(e, 'rectW', rect.id, rect.w, 'Cota Horizontal (Ancho)')}
                  >
                    <line x1={-rect.w / 2} y1="0" x2={rect.w / 2} y2="0" stroke="#ef4444" strokeWidth="1" />
                    <rect x="-30" y="-10" width="60" height="20" fill="#181b22" rx="3" stroke="#ef4444" strokeWidth="0.8" />
                    <text x="0" y="4" fill="#fca5a5" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {Math.round(rect.w)}.0 mm
                    </text>
                  </g>

                  {/* Cota Vertical */}
                  <g
                    transform={`translate(${rect.x + rect.w + 18}, ${rect.y + rect.h / 2}) rotate(90)`}
                    className="cursor-pointer hover:opacity-90"
                    onDoubleClick={(e) => handleStartEditDim(e, 'rectH', rect.id, rect.h, 'Cota Vertical (Alto)')}
                  >
                    <line x1={-rect.h / 2} y1="0" x2={rect.h / 2} y2="0" stroke="#ef4444" strokeWidth="1" />
                    <rect x="-30" y="-10" width="60" height="20" fill="#181b22" rx="3" stroke="#ef4444" strokeWidth="0.8" />
                    <text x="0" y="4" fill="#fca5a5" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                      {Math.round(rect.h)}.0 mm
                    </text>
                  </g>
                </g>
              )
            })}

            {/* 2. RENDERIZADO DE LÍNEAS */}
            {currentSketch?.lines?.map((line) => {
              const isSelected = selectedEntity?.id === line.id
              const isFullyConstrained = (currentSketch.dof ?? 1) === 0
              const shapeStroke = isSelected ? '#38bdf8' : isFullyConstrained ? '#00ff7f' : '#fbbf24'
              const isHoriz = Math.abs(line.y2 - line.y1) < 2
              const isVert = Math.abs(line.x2 - line.x1) < 2

              return (
                <g key={line.id}>
                  <line
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke={shapeStroke}
                    strokeWidth={isSelected ? '3' : '2'}
                    className="cursor-pointer hover:stroke-sky-300"
                    onMouseDown={(e) => {
                      if (e.button === 1 || e.button === 2) return
                      e.stopPropagation()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedEntity({ type: 'line', id: line.id })
                      setActiveTool('select')
                    }}
                  />
                  <circle
                    cx={line.x1}
                    cy={line.y1}
                    r="5"
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    className="cursor-grab"
                    onMouseDown={(e) => {
                      if (e.button === 1 || e.button === 2) return
                      e.stopPropagation()
                      setDraggingVertex({ entityType: 'line', id: line.id, vertexIdx: 1 })
                    }}
                  />
                  <circle
                    cx={line.x2}
                    cy={line.y2}
                    r="5"
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    className="cursor-grab"
                    onMouseDown={(e) => {
                      if (e.button === 1 || e.button === 2) return
                      e.stopPropagation()
                      setDraggingVertex({ entityType: 'line', id: line.id, vertexIdx: 2 })
                    }}
                  />

                  {/* Marcador H o V en Línea */}
                  {isHoriz && (
                    <g transform={`translate(${(line.x1 + line.x2) / 2}, ${(line.y1 + line.y2) / 2 - 8})`}>
                      <rect x="-6" y="-6" width="12" height="10" fill="#991b1b" rx="2" stroke="#f87171" strokeWidth="0.6" />
                      <text x="0" y="2" fill="#ffffff" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        H
                      </text>
                    </g>
                  )}
                  {isVert && (
                    <g transform={`translate(${(line.x1 + line.x2) / 2 - 8}, ${(line.y1 + line.y2) / 2})`}>
                      <rect x="-6" y="-6" width="12" height="10" fill="#991b1b" rx="2" stroke="#f87171" strokeWidth="0.6" />
                      <text x="0" y="2" fill="#ffffff" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        V
                      </text>
                    </g>
                  )}

                  {/* Longitud de la línea */}
                  <text
                    x={(line.x1 + line.x2) / 2}
                    y={(line.y1 + line.y2) / 2 + 14}
                    fill="#ef4444"
                    fontSize="10"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="cursor-pointer hover:font-bold hover:fill-rose-300"
                    onDoubleClick={(e) =>
                      handleStartEditDim(
                        e,
                        'line',
                        line.id,
                        Math.hypot(line.x2 - line.x1, line.y2 - line.y1),
                        'Longitud de Línea'
                      )
                    }
                  >
                    {Math.round(Math.hypot(line.x2 - line.x1, line.y2 - line.y1))} mm
                  </text>
                </g>
              )
            })}

            {/* 3. RENDERIZADO DE CÍRCULOS */}
            {currentSketch?.circles?.map((circ) => {
              const isSelected = selectedEntity?.id === circ.id
              const isFullyConstrained = (currentSketch.dof ?? 1) === 0
              const shapeStroke = isSelected ? '#38bdf8' : isFullyConstrained ? '#00ff7f' : '#fbbf24'

              return (
                <g key={circ.id}>
                  <circle
                    cx={circ.cx}
                    cy={circ.cy}
                    r={circ.r}
                    fill={isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(59, 130, 246, 0.05)'}
                    stroke={shapeStroke}
                    strokeWidth={isSelected ? '2.5' : '1.8'}
                    className="cursor-pointer hover:stroke-sky-300"
                    onMouseDown={(e) => {
                      if (e.button === 1 || e.button === 2) return
                      e.stopPropagation()
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedEntity({ type: 'circle', id: circ.id })
                      setActiveTool('select')
                    }}
                  />
                  <circle cx={circ.cx} cy={circ.cy} r="3" fill="#3b82f6" />
                  <text
                    x={circ.cx}
                    y={circ.cy - circ.r - 6}
                    fill="#ef4444"
                    fontSize="10"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="cursor-pointer hover:font-bold hover:fill-rose-300"
                    onDoubleClick={(e) =>
                      handleStartEditDim(e, 'circle', circ.id, circ.r, 'Radio de Círculo')
                    }
                  >
                    R{circ.r} mm (Ø{circ.r * 2} mm)
                  </text>
                </g>
              )
            })}

            {/* 4. RENDERIZADO DE PUNTOS */}
            {currentSketch?.points?.map((pt) => (
              <circle
                key={pt.id}
                cx={pt.x}
                cy={pt.y}
                r="5"
                fill={selectedEntity?.id === pt.id ? '#f59e0b' : '#38bdf8'}
                stroke="#ffffff"
                strokeWidth="1.2"
                className="cursor-pointer hover:scale-125"
                onMouseDown={(e) => {
                  if (e.button === 1 || e.button === 2) return
                  e.stopPropagation()
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedEntity({ type: 'point', id: pt.id })
                  setActiveTool('select')
                }}
              />
            ))}

            {/* PREVISUALIZACIÓN EN VIVO AL DIBUJAR (RUBBER-BAND CAD) */}
            {drawStart && currentMouse && (
              <g className="pointer-events-none opacity-85">
                {(activeTool === 'line' || activeTool === 'polyline') && (
                  <>
                    <line
                      x1={drawStart.x}
                      y1={drawStart.y}
                      x2={currentMouse.x}
                      y2={currentMouse.y}
                      stroke="#38bdf8"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    <circle cx={drawStart.x} cy={drawStart.y} r="4" fill="#38bdf8" />
                    <circle cx={currentMouse.x} cy={currentMouse.y} r="4" fill="#38bdf8" />
                    <text
                      x={(drawStart.x + currentMouse.x) / 2}
                      y={(drawStart.y + currentMouse.y) / 2 - 10}
                      fill="#38bdf8"
                      fontSize="11"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {Math.round(Math.hypot(currentMouse.x - drawStart.x, currentMouse.y - drawStart.y))} mm
                    </text>
                  </>
                )}
                {activeTool === 'rectangle' && (
                  <>
                    <rect
                      x={Math.min(drawStart.x, currentMouse.x)}
                      y={Math.min(drawStart.y, currentMouse.y)}
                      width={Math.abs(currentMouse.x - drawStart.x)}
                      height={Math.abs(currentMouse.y - drawStart.y)}
                      fill="rgba(56, 189, 248, 0.15)"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={Math.min(drawStart.x, currentMouse.x) + Math.abs(currentMouse.x - drawStart.x) / 2}
                      y={Math.max(drawStart.y, currentMouse.y) + 15}
                      fill="#38bdf8"
                      fontSize="10"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {Math.round(Math.abs(currentMouse.x - drawStart.x))} × {Math.round(Math.abs(currentMouse.y - drawStart.y))} mm
                    </text>
                  </>
                )}
                {activeTool === 'circle' && (
                  <>
                    <circle
                      cx={drawStart.x}
                      cy={drawStart.y}
                      r={Math.hypot(currentMouse.x - drawStart.x, currentMouse.y - drawStart.y)}
                      fill="rgba(56, 189, 248, 0.1)"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={drawStart.x}
                      y1={drawStart.y}
                      x2={currentMouse.x}
                      y2={currentMouse.y}
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                    <text
                      x={currentMouse.x}
                      y={currentMouse.y - 8}
                      fill="#38bdf8"
                      fontSize="10"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      R{Math.round(Math.hypot(currentMouse.x - drawStart.x, currentMouse.y - drawStart.y))} mm
                    </text>
                  </>
                )}
                {activeTool === 'slot' && (
                  <rect
                    x={Math.min(drawStart.x, currentMouse.x)}
                    y={Math.min(drawStart.y, currentMouse.y)}
                    width={Math.abs(currentMouse.x - drawStart.x)}
                    height={Math.max(30, Math.abs(currentMouse.y - drawStart.y))}
                    rx="15"
                    fill="rgba(56, 189, 248, 0.15)"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                )}
              </g>
            )}
          </g>
        </svg>

        {/* Indicador de Ayuda de Navegación del Ratón en Canvas */}
        <div className="absolute bottom-2 right-3 flex items-center gap-2 text-[10px] text-slate-300 font-mono select-none pointer-events-none bg-[#181b22]/95 px-2.5 py-1 rounded border border-slate-700 shadow-md">
          <span>Herramienta: <strong className="text-sky-300 font-bold uppercase">{activeTool}</strong></span>
          <span>•</span>
          <span>Rueda: Zoom</span>
          <span>•</span>
          <span>Botón Central / Der: Paneo</span>
          <span>•</span>
          <span>Clic o Arrastrar: Trazar</span>
          <span>•</span>
          <span>Esc / Clic Der: Cancelar</span>
        </div>

        {/* Diálogo Flotante de Edición de Cota (Doble Clic Canónico FreeCAD) */}
        {editingDim && (
          <div
            style={{
              top: `${Math.min(window.innerHeight - 150, Math.max(60, editingDim.screenY - 40))}px`,
              left: `${Math.min(window.innerWidth - 260, Math.max(20, editingDim.screenX - 100))}px`,
            }}
            className="fixed z-50 bg-[#1e222b] border border-blue-500 rounded-md shadow-2xl p-2.5 flex flex-col gap-2 min-w-[220px] font-sans text-xs text-white animate-in zoom-in-95 duration-100"
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-1">
              <span className="font-bold text-sky-400">{editingDim.label}</span>
              <span className="text-[10px] text-slate-400 font-mono">mm</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                type="number"
                value={dimInputVal}
                onChange={(e) => setDimInputVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplyDim()
                  if (e.key === 'Escape') setEditingDim(null)
                }}
                className="flex-1 bg-[#15181f] border border-blue-500/80 rounded px-2 py-1 text-white font-mono font-bold text-sm focus:outline-none focus:ring-1 focus:ring-blue-400 text-right"
              />
              <span className="text-slate-400 font-mono">mm</span>
            </div>
            <div className="flex items-center justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setEditingDim(null)}
                className="px-2.5 py-1 rounded bg-[#282d38] hover:bg-slate-700 text-slate-300 font-semibold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApplyDim}
                className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                OK (Enter)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
