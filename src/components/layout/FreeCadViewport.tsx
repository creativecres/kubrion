import { useRef, useEffect, useState, useMemo } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls, Grid, GizmoHelper, GizmoViewcube, GizmoViewport, TransformControls, Html, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { WebGLPathTracer, DenoiseMaterial } from 'three-gpu-pathtracer'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { useDocumentStore } from '../../core/documentStore'
import { getOrCreateThreeTexture } from '../../core/pbrTextures'
import { renderBridge, createStudioGradientTexture } from '../../core/renderBridge'
import type { CadPrimitive, CadBody, CadCabinet, CabinetPanel, CadDatumPlane, RenderLightingPreset } from '../../types/cad'

// --- 1. RENDERIZADO DE PRIMITIVAS CSG (PART WORKBENCH - MANUAL CAPÍTULO 1.3.2) ---
function PrimitiveMesh({ prim }: { prim: CadPrimitive }) {
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)
  const setSelectedFace = useDocumentStore((s) => s.setSelectedFace)
  const addLog = useDocumentStore((s) => s.addLog)
  const triggerFocus = useDocumentStore((s) => s.triggerFocus)
  const displayMode = useDocumentStore((s) => s.displayMode)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const isSelected = activeWorkbench !== 'render' && selectedObjectId === prim.id

  if (!prim.visible) return null

  // Configuración PBR y mapas de textura (Poliigon / 3DTextures)
  const matConfig = prim.materialConfig
  const albedoTexture = matConfig?.mapUrl ? getOrCreateThreeTexture(matConfig.mapUrl, matConfig.tileX, matConfig.tileY) : null
  const normalTexture = matConfig?.normalMapUrl ? getOrCreateThreeTexture(matConfig.normalMapUrl, matConfig.tileX, matConfig.tileY) : null

  // Convertir dimensiones mm a escala 3D visual (1000mm = 1 unidad de escena)
  const sx = prim.dimensions.length / 1000
  const sy = prim.dimensions.height / 1000
  const sz = prim.dimensions.width / 1000
  const r = (prim.dimensions.radius || 50) / 1000

  const wireframe = displayMode === 'wireframe'

  const handlePointerDown = (e: any) => {
    e.stopPropagation()
    setSelectedObjectId(prim.id)
    if (e.face && e.face.normal) {
      const normal = e.face.normal
      let plane: 'xy' | 'xz' | 'yz' = 'xy'
      if (Math.abs(normal.y) >= Math.abs(normal.x) && Math.abs(normal.y) >= Math.abs(normal.z)) {
        plane = 'xz'
      } else if (Math.abs(normal.x) >= Math.abs(normal.y) && Math.abs(normal.x) >= Math.abs(normal.z)) {
        plane = 'yz'
      } else {
        plane = 'xy'
      }
      setSelectedFace({
        objectId: prim.id,
        objectName: prim.name,
        normal: [normal.x, normal.y, normal.z],
        point: [e.point.x, e.point.y, e.point.z],
        plane,
      })
      addLog('info', `Part: Cara de '${prim.name}' seleccionada (Plano ${plane.toUpperCase()}).`)
    }
  }

  return (
    <group
      position={prim.position}
      rotation={prim.rotation}
      onClick={handlePointerDown}
      onDoubleClick={(e) => {
        e.stopPropagation()
        setSelectedObjectId(prim.id)
        triggerFocus()
      }}
      onContextMenu={(e) => {
        e.stopPropagation()
        setSelectedObjectId(prim.id)
      }}
    >
      {prim.type === 'box' && (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial
            color={isSelected ? '#60a5fa' : (albedoTexture ? '#ffffff' : prim.color)}
            wireframe={wireframe}
            roughness={matConfig?.roughness ?? 0.4}
            metalness={matConfig?.metalness ?? 0.2}
            map={albedoTexture}
            normalMap={normalTexture}
            emissive={isSelected ? '#1d4ed8' : '#000000'}
            emissiveIntensity={isSelected ? 0.35 : 0}
            transparent={prim.transparency ? prim.transparency > 0 : false}
            opacity={1 - (prim.transparency || 0)}
          />
        </mesh>
      )}

      {prim.type === 'cylinder' && (
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[r, r, sy, 32]} />
          <meshStandardMaterial
            color={isSelected ? '#60a5fa' : (albedoTexture ? '#ffffff' : prim.color)}
            wireframe={wireframe}
            roughness={matConfig?.roughness ?? 0.4}
            metalness={matConfig?.metalness ?? 0.2}
            map={albedoTexture}
            normalMap={normalTexture}
            emissive={isSelected ? '#1d4ed8' : '#000000'}
            emissiveIntensity={isSelected ? 0.35 : 0}
          />
        </mesh>
      )}

      {prim.type === 'sphere' && (
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[r, 32, 32]} />
          <meshStandardMaterial
            color={isSelected ? '#60a5fa' : (albedoTexture ? '#ffffff' : prim.color)}
            wireframe={wireframe}
            roughness={matConfig?.roughness ?? 0.3}
            metalness={matConfig?.metalness ?? 0.1}
            map={albedoTexture}
            normalMap={normalTexture}
          />
        </mesh>
      )}

      {prim.type === 'cone' && (
        <mesh castShadow receiveShadow>
          <coneGeometry args={[r, sy, 32]} />
          <meshStandardMaterial
            color={isSelected ? '#60a5fa' : (albedoTexture ? '#ffffff' : prim.color)}
            wireframe={wireframe}
            roughness={matConfig?.roughness ?? 0.4}
            metalness={matConfig?.metalness ?? 0.2}
            map={albedoTexture}
            normalMap={normalTexture}
          />
        </mesh>
      )}

      {prim.type === 'torus' && (
        <mesh castShadow receiveShadow>
          <torusGeometry args={[r, r * 0.3, 16, 48]} />
          <meshStandardMaterial
            color={isSelected ? '#60a5fa' : prim.color}
            wireframe={wireframe}
            roughness={matConfig?.roughness ?? 0.4}
            metalness={matConfig?.metalness ?? 0.2}
            map={albedoTexture}
            normalMap={normalTexture}
          />
        </mesh>
      )}

      {/* Aristas técnicas estilo FreeCAD (Flat Lines) */}
      {activeWorkbench !== 'render' && (displayMode === 'shaded_edges' || isSelected) && (
        <lineSegments>
          <edgesGeometry
            args={[
              prim.type === 'box'
                ? new THREE.BoxGeometry(sx, sy, sz)
                : prim.type === 'cylinder'
                  ? new THREE.CylinderGeometry(r, r, sy, 16)
                  : prim.type === 'cone'
                    ? new THREE.ConeGeometry(r, sy, 16)
                    : prim.type === 'torus'
                      ? new THREE.TorusGeometry(r, r * 0.3, 16, 24)
                      : new THREE.SphereGeometry(r, 16, 16),
            ]}
          />
          <lineBasicMaterial
            color={isSelected ? '#ffffff' : '#1e293b'}
            linewidth={isSelected ? 2 : 1}
          />
        </lineSegments>
      )
      }
    </group >
  )
}

// --- 2. RENDERIZADO DE CUERPOS DE PARTDESIGN (MANUAL CAPÍTULO 1.3.4 - LEGO / PIEZAS) ---
function BodyMesh({ body }: { body: CadBody }) {
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)
  const setSelectedFace = useDocumentStore((s) => s.setSelectedFace)
  const addLog = useDocumentStore((s) => s.addLog)
  const triggerFocus = useDocumentStore((s) => s.triggerFocus)
  const displayMode = useDocumentStore((s) => s.displayMode)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const isSelected = activeWorkbench !== 'render' && selectedObjectId === body.id

  if (!body.visible) return null

  // Configuración PBR y mapas de textura (Poliigon / 3DTextures)
  const matConfig = body.materialConfig
  const albedoTexture = matConfig?.mapUrl ? getOrCreateThreeTexture(matConfig.mapUrl, matConfig.tileX, matConfig.tileY) : null
  const normalTexture = matConfig?.normalMapUrl ? getOrCreateThreeTexture(matConfig.normalMapUrl, matConfig.tileX, matConfig.tileY) : null

  // Calcular operaciones activas del cuerpo (usar la versión más reciente en la lista de features)
  const padFeature = [...body.features].reverse().find((f) => f.type === 'pad')
  const pocketFeature = [...body.features].reverse().find((f) => f.type === 'pocket')
  const holeFeature = [...body.features].reverse().find((f) => f.type === 'hole')
  const filletFeature = [...body.features].reverse().find((f) => f.type === 'fillet')
  const chamferFeature = [...body.features].reverse().find((f) => f.type === 'chamfer')
  const revolveFeature = [...body.features].reverse().find((f) => f.type === 'revolve')
  const pipeFeature = [...body.features].reverse().find((f) => f.type === 'pipe')
  const mirrorFeature = [...body.features].reverse().find((f) => f.type === 'mirror')
  const linearPatternFeature = [...body.features].reverse().find((f) => f.type === 'linear_pattern')
  const polarPatternFeature = [...body.features].reverse().find((f) => f.type === 'polar_pattern')

  const hasSolid = padFeature || revolveFeature || pipeFeature || body.features.length > 0

  const padLengthMm = padFeature?.parameters.length || 50
  const padWidthMm = padFeature?.parameters.width || 400
  const padHeightMm = padFeature?.parameters.height || 250

  const sx = padWidthMm / 1000
  const sy = padLengthMm / 1000 // Extrusión en Y o Z
  const sz = padHeightMm / 1000

  const holeRadius = ((holeFeature?.parameters.diameter || 10) / 2) / 1000
  const holeDepth = (holeFeature?.parameters.depth || 30) / 1000

  // Parámetros de Barrido Tubular (Additive Pipe / Sweep - Cuadros y Colectores)
  const pipeR = (pipeFeature?.parameters.pipeRadius ?? 16) / 1000
  const pipeTh = (pipeFeature?.parameters.pipeThickness ?? 1.5) / 1000
  const pipeLen = (pipeFeature?.parameters.pipeLength ?? 450) / 1000
  const pipeCurv = (pipeFeature?.parameters.pipeCurvature ?? 0) / 1000
  const pipeHollow = pipeFeature?.parameters.pipeHollow ?? true

  // Parámetros de Simetría Paramétrica (Mirror Feature)
  const mirrorScale: [number, number, number] = useMemo(() => {
    if (!mirrorFeature) return [1, 1, 1]
    const p = mirrorFeature.parameters.mirrorPlane || 'xz'
    if (p === 'xz') return [1, 1, -1] // Simetría longitudinal central (cuadros bici / motor)
    if (p === 'xy') return [1, -1, 1] // Simetría horizontal
    return [-1, 1, 1] // Simetría transversal
  }, [mirrorFeature])

  const pipeGeom = useMemo(() => {
    if (!pipeFeature) return null
    if (pipeCurv > 0) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -pipeLen / 2, 0),
        new THREE.Vector3(pipeCurv, 0, 0),
        new THREE.Vector3(0, pipeLen / 2, 0),
      ])
      return new THREE.TubeGeometry(curve, 32, pipeR, 24, false)
    }
    return new THREE.CylinderGeometry(pipeR, pipeR, pipeLen, 32, 1, false)
  }, [pipeFeature, pipeR, pipeLen, pipeCurv])

  const wireframe = displayMode === 'wireframe'

  const handlePointerDown = (e: any) => {
    e.stopPropagation()
    setSelectedObjectId(body.id)
    if (e.face && e.face.normal) {
      const normal = e.face.normal
      let plane: 'xy' | 'xz' | 'yz' = 'xy'
      if (Math.abs(normal.y) >= Math.abs(normal.x) && Math.abs(normal.y) >= Math.abs(normal.z)) {
        plane = 'xz'
      } else if (Math.abs(normal.x) >= Math.abs(normal.y) && Math.abs(normal.x) >= Math.abs(normal.z)) {
        plane = 'yz'
      } else {
        plane = 'xy'
      }
      setSelectedFace({
        objectId: body.id,
        objectName: body.name,
        normal: [normal.x, normal.y, normal.z],
        point: [e.point.x, e.point.y, e.point.z],
        plane,
      })
      addLog('info', `PartDesign: Cara de '${body.name}' seleccionada (Plano ${plane.toUpperCase()}).`)
    }
  }

  // Geometría del sólido con soporte para Fillet (Redondeo) o Chamfer (Chaflán)
  let solidGeometry: THREE.BufferGeometry
  if (filletFeature) {
    const filletRadiusMm = Number(filletFeature.parameters.radius) || 5
    const r = Math.max(0.001, Math.min(filletRadiusMm / 1000, Math.min(sx, sy, sz) * 0.45))
    solidGeometry = new RoundedBoxGeometry(sx, sy, sz, 4, r)
  } else if (chamferFeature) {
    const chamferSizeMm = Number(chamferFeature.parameters.size) || 2
    const c = Math.max(0.001, Math.min(chamferSizeMm / 1000, Math.min(sx, sy, sz) * 0.45))
    solidGeometry = new RoundedBoxGeometry(sx, sy, sz, 1, c)
  } else {
    solidGeometry = new THREE.BoxGeometry(sx, sy, sz)
  }

  const renderSolidTree = (isClone = false) => (
    <group key={isClone ? 'mirror_clone' : 'main_solid'}>
      {/* 1. Sólido Extruido (Pad) con soporte de redondeo y chaflán */}
      {padFeature && !revolveFeature && !pipeFeature && (
        <group position={[0, sy / 2, 0]}>
          <mesh geometry={solidGeometry} castShadow receiveShadow>
            <meshStandardMaterial
              color={isSelected ? '#60a5fa' : (albedoTexture ? '#ffffff' : (body.color || '#3b82f6'))}
              roughness={matConfig?.roughness ?? 0.3}
              metalness={matConfig?.metalness ?? 0.25}
              map={albedoTexture}
              normalMap={normalTexture}
              wireframe={wireframe}
              emissive={isSelected ? '#1e40af' : '#000000'}
              emissiveIntensity={isSelected ? 0.4 : 0}
            />
          </mesh>

          {/* Aristas técnicas del sólido */}
          {activeWorkbench !== 'render' && (displayMode === 'shaded_edges' || isSelected) && (
            <lineSegments>
              <edgesGeometry args={[solidGeometry]} />
              <lineBasicMaterial
                color={isSelected ? '#ffffff' : '#0f172a'}
                linewidth={isSelected ? 2 : 1}
              />
            </lineSegments>
          )}

          {/* Taladro Cilíndrico Normalizado (Hole ISO Metric) */}
          {holeFeature && (
            <group position={[0, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[holeRadius, holeRadius, sy * 1.01, 32]} />
                <meshStandardMaterial color="#0f172a" roughness={0.9} />
              </mesh>
              {holeFeature.parameters.holeType === 'counterbore' && (
                <mesh position={[0, sy / 2 - 0.004, 0]}>
                  <cylinderGeometry args={[holeRadius * 1.65, holeRadius * 1.65, 0.01, 32]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
              )}
              {holeFeature.parameters.holeType === 'countersunk' && (
                <mesh position={[0, sy / 2 - 0.003, 0]}>
                  <coneGeometry args={[holeRadius * 1.8, 0.008, 32]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
              )}
              <lineSegments position={[0, sy / 2 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <edgesGeometry args={[new THREE.CircleGeometry(holeRadius, 32)]} />
                <lineBasicMaterial color="#ffffff" linewidth={2} />
              </lineSegments>
              <lineSegments position={[0, -sy / 2 - 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <edgesGeometry args={[new THREE.CircleGeometry(holeRadius, 32)]} />
                <lineBasicMaterial color="#ffffff" linewidth={2} />
              </lineSegments>
            </group>
          )}
        </group>
      )}

      {/* 2. Sólido de Revolución (PartDesign Revolution) */}
      {revolveFeature && !pipeFeature && (
        <group position={[0, sy / 2, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry
              args={[
                sz / 2,
                sz / 2,
                sy,
                32,
                1,
                false,
                0,
                ((revolveFeature.parameters.angle || 360) * Math.PI) / 180,
              ]}
            />
            <meshStandardMaterial
              color={isSelected ? '#60a5fa' : (albedoTexture ? '#ffffff' : (body.color || '#3b82f6'))}
              roughness={matConfig?.roughness ?? 0.3}
              metalness={matConfig?.metalness ?? 0.25}
              map={albedoTexture}
              normalMap={normalTexture}
              wireframe={wireframe}
            />
          </mesh>
        </group>
      )}

      {/* 3. Barrido Tubular Paramétrico (Additive Pipe / Sweep - Cuadros y Tubos) */}
      {pipeFeature && pipeGeom && (
        <group position={[0, pipeLen / 2, 0]}>
          <mesh geometry={pipeGeom} castShadow receiveShadow>
            <meshStandardMaterial
              color={isSelected ? '#60a5fa' : body.color || '#0284c7'}
              roughness={matConfig?.roughness ?? 0.25}
              metalness={matConfig?.metalness ?? 0.7}
              map={albedoTexture}
              normalMap={normalTexture}
              wireframe={wireframe}
              emissive={isSelected ? '#0369a1' : '#000000'}
              emissiveIntensity={isSelected ? 0.35 : 0}
            />
          </mesh>
          {activeWorkbench !== 'render' && (displayMode === 'shaded_edges' || isSelected) && (
            <lineSegments>
              <edgesGeometry args={[pipeGeom]} />
              <lineBasicMaterial
                color={isSelected ? '#ffffff' : '#0f172a'}
                linewidth={isSelected ? 2 : 1}
              />
            </lineSegments>
          )}
          {pipeHollow && (
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[Math.max(0.001, pipeR - pipeTh), Math.max(0.001, pipeR - pipeTh), pipeLen * 1.002, 32]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>
          )}
        </group>
      )}

      {/* 4. Cajeado / Vaciado (Pocket) */}
      {pocketFeature && (
        <group position={[0, sy - (pocketFeature.parameters.depth || 20) / 2000, 0]}>
          <mesh>
            <boxGeometry
              args={[
                ((pocketFeature.parameters.width || 120) / 1000),
                ((pocketFeature.parameters.depth || 20) / 1000),
                ((pocketFeature.parameters.length || 100) / 1000),
              ]}
            />
            <meshStandardMaterial
              color="#0f172a"
              wireframe={wireframe}
              roughness={0.9}
            />
          </mesh>
        </group>
      )}
    </group>
  )

  return (
    <group
      position={body.position}
      onClick={handlePointerDown}
      onDoubleClick={(e) => {
        e.stopPropagation()
        setSelectedObjectId(body.id)
        triggerFocus()
      }}
      onContextMenu={(e) => {
        e.stopPropagation()
        setSelectedObjectId(body.id)
      }}
    >
      {/* Sólido principal */}
      {hasSolid && renderSolidTree(false)}

      {/* Réplica de Simetría Paramétrica (PartDesign Mirrored) */}
      {hasSolid && mirrorFeature && (
        <group scale={mirrorScale}>
          {renderSolidTree(true)}
        </group>
      )}

      {/* Instancias de Patrón Lineal (Linear Pattern - Aletas de refrigeración de motor / cilindro) */}
      {hasSolid && linearPatternFeature && (
        <>
          {Array.from({ length: Math.min(25, Math.max(1, (linearPatternFeature.parameters.patternOccurrences || 6) - 1)) }).map((_, idx) => {
            const step = (idx + 1) * ((linearPatternFeature.parameters.patternSpacing || 15) / 1000)
            const dir = linearPatternFeature.parameters.patternDirection || 'y'
            const offset: [number, number, number] = [
              dir === 'x' ? step : 0,
              dir === 'y' ? step : 0,
              dir === 'z' ? step : 0,
            ]
            return (
              <group key={`lin_inst_${idx}`} position={offset}>
                {renderSolidTree(false)}
              </group>
            )
          })}
        </>
      )}

      {/* Instancias de Patrón Polar / Circular (Polar Pattern - Tornillería de culata y cilindros) */}
      {hasSolid && polarPatternFeature && (
        <>
          {Array.from({ length: Math.min(36, Math.max(1, polarPatternFeature.parameters.patternOccurrences || 6)) }).map((_, idx) => {
            const totalN = polarPatternFeature.parameters.patternOccurrences || 6
            const totalAngleDeg = polarPatternFeature.parameters.patternAngle || 360
            const radMm = polarPatternFeature.parameters.patternRadius || 40
            const rM = radMm / 1000
            const theta = ((idx * (totalAngleDeg / totalN)) * Math.PI) / 180
            const px = rM * Math.cos(theta)
            const pz = rM * Math.sin(theta)
            return (
              <group key={`pol_inst_${idx}`} position={[px, 0, pz]}>
                {holeFeature ? (
                  <group position={[0, sy / 2, 0]}>
                    <mesh>
                      <cylinderGeometry args={[holeRadius, holeRadius, sy * 1.02, 16]} />
                      <meshStandardMaterial color="#0f172a" roughness={0.9} />
                    </mesh>
                    <lineSegments position={[0, sy / 2 + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <edgesGeometry args={[new THREE.CircleGeometry(holeRadius, 16)]} />
                      <lineBasicMaterial color="#ffffff" linewidth={1.5} />
                    </lineSegments>
                  </group>
                ) : (
                  <mesh position={[0, sy / 2, 0]}>
                    <cylinderGeometry args={[0.005, 0.005, sy * 1.01, 16]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.9} />
                  </mesh>
                )}
              </group>
            )
          })}
        </>
      )}

      {/* Si el cuerpo no tiene sólidos aún: Referencia de Origen Datum de PartDesign */}
      {!hasSolid && (
        <group position={[0, 0, 0]}>
          <axesHelper args={[0.3]} />
          <gridHelper args={[0.4, 8, '#ef4444', '#475569']} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <gridHelper args={[0.4, 8, '#22c55e', '#475569']} position={[0, 0, 0]} />
        </group>
      )}
    </group>
  )
}

// --- 2.5 RENDERIZADO DE PLANOS DATUM (PARTDESIGN DATUM PLANE - MECÁNICA AVANZADA) ---
function DatumPlaneMesh({ plane }: { plane: CadDatumPlane }) {
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)
  const isSelected = selectedObjectId === plane.id

  if (!plane.visible) return null

  // Orientación angular
  const rotX = ((plane.angleX || 0) * Math.PI) / 180
  const rotY = ((plane.angleY || 0) * Math.PI) / 180
  const rotZ = ((plane.angleZ || 0) * Math.PI) / 180

  const offM = (plane.offset || 0) / 1000

  let baseRot: [number, number, number] = [0, 0, 0]
  let posOffset: [number, number, number] = [0, 0, offM]
  if (plane.basePlane === 'xz') {
    baseRot = [-Math.PI / 2, 0, 0]
    posOffset = [0, offM, 0]
  } else if (plane.basePlane === 'yz') {
    baseRot = [0, Math.PI / 2, 0]
    posOffset = [offM, 0, 0]
  }

  const posX = (plane.position?.[0] || 0) + posOffset[0]
  const posY = (plane.position?.[1] || 0) + posOffset[1]
  const posZ = (plane.position?.[2] || 0) + posOffset[2]

  return (
    <group
      position={[posX, posY, posZ]}
      rotation={[baseRot[0] + rotX, baseRot[1] + rotY, baseRot[2] + rotZ]}
      onClick={(e) => {
        e.stopPropagation()
        setSelectedObjectId(plane.id)
      }}
    >
      {/* Plano semi-transparente estilo FreeCAD Datum Plane */}
      <mesh>
        <planeGeometry args={[0.5, 0.5]} />
        <meshBasicMaterial
          color={isSelected ? '#f59e0b' : '#38bdf8'}
          transparent
          opacity={isSelected ? 0.45 : 0.25}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Borde del plano datum */}
      <lineSegments>
        <edgesGeometry args={[new THREE.PlaneGeometry(0.5, 0.5)]} />
        <lineBasicMaterial color={isSelected ? '#fbbf24' : '#0284c7'} linewidth={2} />
      </lineSegments>

      {/* Ejes locales Datum (X rojo, Y verde) */}
      <axesHelper args={[0.15]} />

      {/* Etiqueta HTML 3D de FreeCAD */}
      <Html position={[0.26, 0.26, 0]} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
        <div className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap shadow-sm border ${isSelected
          ? 'bg-amber-500 text-black border-amber-300'
          : 'bg-sky-900/90 text-sky-200 border-sky-600'
          }`}>
          {plane.name} {plane.angleY ? `(${plane.angleY}°)` : ''}
        </div>
      </Html>
    </group>
  )
}

// --- 3. RENDERIZADO DE GABINETES Y MUEBLES (CABINET WORKBENCH - VIDEO TUTORIAL) ---
function CabinetMesh({ cabinet }: { cabinet: CadCabinet }) {
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)
  const displayMode = useDocumentStore((s) => s.displayMode)
  const updateCabinet = useDocumentStore((s) => s.updateCabinet)
  const addLog = useDocumentStore((s) => s.addLog)
  const triggerFocus = useDocumentStore((s) => s.triggerFocus)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const isSelected = activeWorkbench !== 'render' && selectedObjectId === cabinet.id

  if (!cabinet.visible) return null

  const wireframe = displayMode === 'wireframe'

  return (
    <group
      position={cabinet.position}
      onClick={(e) => {
        e.stopPropagation()
        setSelectedObjectId(cabinet.id)
      }}
      onDoubleClick={(e) => {
        e.stopPropagation()
        setSelectedObjectId(cabinet.id)
        triggerFocus()
      }}
      onContextMenu={(e) => {
        e.stopPropagation()
        setSelectedObjectId(cabinet.id)
      }}
    >
      {/* Paneles desglosados del gabinete */}
      {cabinet.panels.map((panel) => {
        const isPanelSelected = activeWorkbench !== 'render' && selectedObjectId === panel.id
        // Convertir dimensiones a metros
        const pw = panel.length / 1000
        const ph = panel.width / 1000
        const pt = panel.thickness / 1000

        // El panel se modela según su orientación (ej. lateral vs suelo)
        const isLateral = panel.partType === 'lateral_izq' || panel.partType === 'lateral_der' || panel.partType === 'division_vertical'
        const isFloorCeil = panel.partType === 'suelo' || panel.partType === 'techo' || panel.partType === 'estante'
        const isBar = panel.partType === 'barra_perchero'
        const isHardware = panel.partType === 'herraje'
        const isDrawer = panel.partType === 'cajon'
        const isDoor = panel.partType === 'puerta'

        const panelMat = panel.materialConfig || cabinet.materialConfig
        const albedoTexture = panelMat?.mapUrl ? getOrCreateThreeTexture(panelMat.mapUrl, panelMat.tileX, panelMat.tileY) : null
        const normalTexture = panelMat?.normalMapUrl ? getOrCreateThreeTexture(panelMat.normalMapUrl, panelMat.tileX, panelMat.tileY) : null

        // 1. Barra Perchero Cromada Ø25mm con Bridas Laterales de Fijación
        if (isBar) {
          return (
            <group
              key={panel.id}
              position={[panel.position[0] / 1000, panel.position[1] / 1000, panel.position[2] / 1000]}
              onClick={(e) => {
                e.stopPropagation()
                setSelectedObjectId(panel.id)
              }}
              onDoubleClick={(e) => {
                e.stopPropagation()
                setSelectedObjectId(panel.id)
                triggerFocus()
              }}
            >
              {/* Barra cilíndrica de acero cromado */}
              <mesh castShadow receiveShadow rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.0125, 0.0125, pw - 0.01, 32]} />
                <meshStandardMaterial
                  color={isPanelSelected ? '#60a5fa' : '#e2e8f0'}
                  metalness={0.96}
                  roughness={0.12}
                  wireframe={wireframe}
                />
              </mesh>
              {/* Brida de fijación lateral izquierda */}
              <mesh position={[-pw / 2 + 0.005, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.022, 0.022, 0.01, 24]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
              </mesh>
              {/* Brida de fijación lateral derecha */}
              <mesh position={[pw / 2 - 0.005, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.022, 0.022, 0.01, 24]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          )
        }

        // 2. Bisagras Ocultas Hettich Sensys 8645i (Cazoleta Ø35mm + Brazo de Clip)
        if (isHardware) {
          return (
            <group
              key={panel.id}
              position={[panel.position[0] / 1000, panel.position[1] / 1000, panel.position[2] / 1000]}
              rotation={panel.rotation}
              onClick={(e) => {
                e.stopPropagation()
                setSelectedObjectId(panel.id)
              }}
              onDoubleClick={(e) => {
                e.stopPropagation()
                setSelectedObjectId(panel.id)
                triggerFocus()
              }}
            >
              {/* Cazoleta Hettich Sensys Ø35 mm */}
              <mesh castShadow receiveShadow position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.0175, 0.0175, 0.012, 24]} />
                <meshStandardMaterial
                  color={isPanelSelected ? '#60a5fa' : '#94a3b8'}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              {/* Brazo y placa base atornillada con clip de cierre suave */}
              <mesh castShadow receiveShadow position={[0, 0, -0.01]}>
                <boxGeometry args={[0.038, 0.018, 0.022]} />
                <meshStandardMaterial
                  color={isPanelSelected ? '#60a5fa' : '#64748b'}
                  metalness={0.85}
                  roughness={0.25}
                />
              </mesh>
            </group>
          )
        }

        // 3. Cajón de 180mm con Interior Hueco Real, Fondo Visible y Apertura Individual
        if (isDrawer) {
          const currentOffsets = cabinet.drawerOpenOffsets || {}
          // Si el cajón tiene offset específico individual lo usa; si no, hereda el general
          const drawerOffset = currentOffsets[panel.id] ?? cabinet.drawerOpenOffset ?? 0
          const drawerSlideZ = drawerOffset / 1000

          // Dimensiones de la caja interior de madera
          const boxDepth = 0.46 // 460 mm de fondo útil
          const boxHeight = ph - 0.035 // 145 mm altura de costados para frente de 180 mm
          const boxWidth = pw - 0.032 // ancho interior dejando 16 mm para guías correderas
          const wallT = 0.015 // 15 mm grosor de costados y trasera
          const bottomT = 0.008 // 8 mm tablero de fondo del cajón
          const boxY = -0.005 // centrado vertical respecto al frente
          const boxZ = -boxDepth / 2 // se extiende hacia atrás desde la cara interior del frente
          const bottomY = boxY - boxHeight / 2 + bottomT / 2

          return (
            <group
              key={panel.id}
              position={[
                panel.position[0] / 1000,
                panel.position[1] / 1000,
                panel.position[2] / 1000 + drawerSlideZ,
              ]}
              rotation={panel.rotation}
              onClick={(e) => {
                e.stopPropagation()
                setSelectedObjectId(panel.id)
              }}
              onDoubleClick={(e) => {
                e.stopPropagation()
                const offsets = { ...(cabinet.drawerOpenOffsets || {}) }
                const cur = offsets[panel.id] ?? cabinet.drawerOpenOffset ?? 0
                const next = cur > 50 ? 0 : 320
                offsets[panel.id] = next
                updateCabinet(cabinet.id, { drawerOpenOffsets: offsets })
                addLog('info', next > 0 ? `${panel.name}: Abierto 320 mm (interior visible).` : `${panel.name}: Cerrado.`)
              }}
            >
              {/* Frente de cajón en roble */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[pw, ph, pt]} />
                <meshStandardMaterial
                  color={
                    activeWorkbench === 'render'
                      ? (albedoTexture ? '#ffffff' : (panelMat?.color || panel.color))
                      : isPanelSelected
                        ? '#60a5fa'
                        : isSelected
                          ? '#fbbf24'
                          : (albedoTexture ? '#ffffff' : (panelMat?.color || panel.color))
                  }
                  wireframe={wireframe}
                  roughness={panelMat?.roughness ?? 0.45}
                  metalness={panelMat?.metalness ?? 0.08}
                  map={albedoTexture}
                  normalMap={normalTexture}
                />
              </mesh>

              {/* Uñero semicircular tallado al centro superior del frente */}
              <mesh position={[0, ph / 2 - 0.016, pt / 2 + 0.001]} rotation={[0, 0, Math.PI]}>
                <cylinderGeometry args={[0.045, 0.045, 0.004, 32, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#451a03" roughness={0.8} />
              </mesh>

              {/* ── CAVIDAD INTERIOR HUECA DEL CAJÓN (COSTADOS + TRASERA + FONDO VISIBLE) ── */}
              {/* 1. Costado Izquierdo de madera */}
              <mesh castShadow receiveShadow position={[-boxWidth / 2 + wallT / 2, boxY, boxZ]}>
                <boxGeometry args={[wallT, boxHeight, boxDepth]} />
                <meshStandardMaterial color="#c89666" roughness={0.52} />
              </mesh>

              {/* 2. Costado Derecho de madera */}
              <mesh castShadow receiveShadow position={[boxWidth / 2 - wallT / 2, boxY, boxZ]}>
                <boxGeometry args={[wallT, boxHeight, boxDepth]} />
                <meshStandardMaterial color="#c89666" roughness={0.52} />
              </mesh>

              {/* 3. Trasera de madera del cajón */}
              <mesh castShadow receiveShadow position={[0, boxY, -boxDepth + wallT / 2]}>
                <boxGeometry args={[boxWidth - 2 * wallT, boxHeight, wallT]} />
                <meshStandardMaterial color="#b58252" roughness={0.55} />
              </mesh>

              {/* 4. FONDO INTERIOR REAL DEL CAJÓN (Suelo horizontal de la gaveta donde se apoyan los objetos) */}
              <mesh castShadow receiveShadow position={[0, bottomY, boxZ]}>
                <boxGeometry args={[boxWidth - 2 * wallT, bottomT, boxDepth - wallT]} />
                <meshStandardMaterial color="#9c6d3f" roughness={0.58} metalness={0.03} />
              </mesh>

              {/* 5. Guías Metálicas Ocultas Inferiores (Hettich Quadro V6 Soft-Close) */}
              <mesh position={[-boxWidth / 2 - 0.002, boxY - boxHeight / 2 - 0.007, boxZ]}>
                <boxGeometry args={[0.012, 0.018, boxDepth]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
              </mesh>
              <mesh position={[boxWidth / 2 + 0.002, boxY - boxHeight / 2 - 0.007, boxZ]}>
                <boxGeometry args={[0.012, 0.018, boxDepth]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
              </mesh>

              {activeWorkbench !== 'render' && (displayMode === 'shaded_edges' || isPanelSelected || isSelected) && (
                <lineSegments>
                  <edgesGeometry args={[new THREE.BoxGeometry(pw, ph, pt)]} />
                  <lineBasicMaterial
                    color={isPanelSelected ? '#ffffff' : '#451a03'}
                    linewidth={isPanelSelected ? 2 : 1}
                  />
                </lineSegments>
              )}
            </group>
          )
        }

        // 4. Puertas Batientes con Uñero Lateral de Apertura
        if (isDoor) {
          const uñeroSideX = panel.id.includes('puerta_izq_1')
            ? pw / 2 - 0.008
            : panel.id.includes('puerta_der')
              ? -pw / 2 + 0.008
              : -pw / 2 + 0.008

          return (
            <group
              key={panel.id}
              position={[panel.position[0] / 1000, panel.position[1] / 1000, panel.position[2] / 1000]}
              rotation={panel.rotation}
              onClick={(e) => {
                e.stopPropagation()
                setSelectedObjectId(panel.id)
              }}
              onDoubleClick={(e) => {
                e.stopPropagation()
                const cur = cabinet.doorOpenAngle || 0
                const next = cur > 15 ? 0 : 90
                updateCabinet(cabinet.id, { doorOpenAngle: next })
                addLog('info', next > 0 ? 'Puertas: Abiertas a 90° para inspección interior.' : 'Puertas: Cerradas.')
              }}
            >
              {/* Hoja de puerta en roble */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[pw, ph, pt]} />
                <meshStandardMaterial
                  color={isPanelSelected ? '#60a5fa' : isSelected ? '#fbbf24' : (albedoTexture ? '#ffffff' : (panelMat?.color || panel.color))}
                  wireframe={wireframe}
                  roughness={panelMat?.roughness ?? 0.45}
                  metalness={panelMat?.metalness ?? 0.08}
                  map={albedoTexture}
                  normalMap={normalTexture}
                />
              </mesh>
              {/* Uñero curvo de apertura en el canto de la puerta */}
              <mesh position={[uñeroSideX, 0, pt / 2 + 0.001]} rotation={[0, 0, panel.id.includes('puerta_izq_1') ? Math.PI / 2 : -Math.PI / 2]}>
                <cylinderGeometry args={[0.035, 0.035, 0.004, 24, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#451a03" roughness={0.8} />
              </mesh>
              {activeWorkbench !== 'render' && (displayMode === 'shaded_edges' || isPanelSelected || isSelected) && (
                <lineSegments>
                  <edgesGeometry args={[new THREE.BoxGeometry(pw, ph, pt)]} />
                  <lineBasicMaterial
                    color={isPanelSelected ? '#ffffff' : '#451a03'}
                    linewidth={isPanelSelected ? 2 : 1}
                  />
                </lineSegments>
              )}
            </group>
          )
        }

        const argsBox: [number, number, number] = isLateral
          ? [pt, pw, ph]
          : isFloorCeil
            ? [pw, pt, ph]
            : [pw, ph, pt]

        return (
          <group
            key={panel.id}
            position={[panel.position[0] / 1000, panel.position[1] / 1000, panel.position[2] / 1000]}
            rotation={panel.rotation}
            onClick={(e) => {
              e.stopPropagation()
              setSelectedObjectId(panel.id)
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              setSelectedObjectId(panel.id)
              triggerFocus()
            }}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={argsBox} />
              <meshStandardMaterial
                color={
                  isPanelSelected
                    ? '#60a5fa'
                    : isSelected
                      ? '#fbbf24'
                      : (albedoTexture ? '#ffffff' : (panelMat?.color || panel.color))
                }
                wireframe={wireframe}
                roughness={panelMat?.roughness ?? 0.5}
                metalness={panelMat?.metalness ?? 0.1}
                map={albedoTexture}
                normalMap={normalTexture}
                emissive={isPanelSelected ? '#1e40af' : '#000000'}
                emissiveIntensity={isPanelSelected ? 0.3 : 0}
              />
            </mesh>

            {activeWorkbench !== 'render' && (displayMode === 'shaded_edges' || isPanelSelected || isSelected) && (
              <lineSegments>
                <edgesGeometry args={[new THREE.BoxGeometry(...argsBox)]} />
                <lineBasicMaterial
                  color={isPanelSelected ? '#ffffff' : '#451a03'}
                  linewidth={isPanelSelected ? 2 : 1}
                />
              </lineSegments>
            )}
          </group>
        )
      })}

      {/* Encimera / Tapa Superior (Countertop) si está activa */}
      {cabinet.hasCountertop && (
        <group
          position={[
            0,
            (cabinet.height + 15) / 1000 + cabinet.explodedOffset / 1000,
            (cabinet.countertopOverhang / 2) / 1000,
          ]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry
              args={[
                (cabinet.width + 20) / 1000,
                0.03, // 30mm encimera
                (cabinet.depth + cabinet.countertopOverhang) / 1000,
              ]}
            />
            <meshStandardMaterial
              color="#e2e8f0" // Mármol blanco / granito
              roughness={0.2}
              metalness={0.1}
            />
          </mesh>
          {activeWorkbench !== 'render' && displayMode === 'shaded_edges' && (
            <lineSegments>
              <edgesGeometry
                args={[
                  new THREE.BoxGeometry(
                    (cabinet.width + 20) / 1000,
                    0.03,
                    (cabinet.depth + cabinet.countertopOverhang) / 1000
                  ),
                ]}
              />
              <lineBasicMaterial color="#334155" />
            </lineSegments>
          )}
        </group>
      )}

      {/* Patas / Zócalo inferior */}
      {cabinet.plinthHeight > 0 && (
        <group position={[0, -cabinet.plinthHeight / 2000, 0]}>
          <mesh position={[-cabinet.width / 2500, 0, cabinet.depth / 2500]}>
            <cylinderGeometry args={[0.02, 0.02, cabinet.plinthHeight / 1000, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[cabinet.width / 2500, 0, cabinet.depth / 2500]}>
            <cylinderGeometry args={[0.02, 0.02, cabinet.plinthHeight / 1000, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[-cabinet.width / 2500, 0, -cabinet.depth / 2500]}>
            <cylinderGeometry args={[0.02, 0.02, cabinet.plinthHeight / 1000, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[cabinet.width / 2500, 0, -cabinet.depth / 2500]}>
            <cylinderGeometry args={[0.02, 0.02, cabinet.plinthHeight / 1000, 16]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      )}
    </group>
  )
}

function FaceSelectionHighlight() {
  const selectedFace = useDocumentStore((s) => s.selectedFace)
  if (!selectedFace) return null

  // Orientar el plano de selección según el plano de la cara
  const rotation: [number, number, number] =
    selectedFace.plane === 'xz'
      ? [-Math.PI / 2, 0, 0]
      : selectedFace.plane === 'yz'
        ? [0, Math.PI / 2, 0]
        : [0, 0, 0]

  return (
    <group position={selectedFace.point} rotation={rotation}>
      <mesh>
        <planeGeometry args={[0.3, 0.3]} />
        <meshBasicMaterial
          color="#f59e0b"
          side={THREE.DoubleSide}
          transparent
          opacity={0.45}
        />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[new THREE.PlaneGeometry(0.3, 0.3)]} />
        <lineBasicMaterial color="#fbbf24" linewidth={2} />
      </lineSegments>
    </group>
  )
}

function CabinetDimensionsOverlay({ cabinet }: { cabinet: CadCabinet }) {
  const showDimensions3D = useDocumentStore((s) => s.showDimensions3D)
  const theme = useDocumentStore((s) => s.theme)
  if (!showDimensions3D) return null

  const isLight = theme === 'light'
  const w = cabinet.width / 1000
  const h = cabinet.height / 1000
  const d = cabinet.depth / 1000
  const [cx, cy, cz] = cabinet.position

  return (
    <group position={[cx, cy, cz]}>
      {/* 1. Cota Superior: Ancho Total (1800 mm) */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                -w / 2, h + 0.12, 0,
                w / 2, h + 0.12, 0,
                -w / 2, h + 0.08, 0,
                -w / 2, h + 0.16, 0,
                w / 2, h + 0.08, 0,
                w / 2, h + 0.16, 0,
              ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={isLight ? '#0284c7' : '#38bdf8'} />
      </lineSegments>
      <Html position={[0, h + 0.17, 0]} center>
        <div
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[9px] font-semibold shadow-xs whitespace-nowrap select-none pointer-events-none backdrop-blur-xs ${isLight
            ? 'bg-white/90 border-sky-400/80 text-sky-950 shadow-slate-300/30'
            : 'bg-slate-900/90 border-sky-500/80 text-sky-200 shadow-md'
            }`}
        >
          <span>↔</span>
          <span>{cabinet.width} mm</span>
        </div>
      </Html>

      {/* 2. Cota Lateral Izquierda: Altura Total (2200 mm) */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                -w / 2 - 0.16, 0, 0,
                -w / 2 - 0.16, h, 0,
                -w / 2 - 0.20, 0, 0,
                -w / 2 - 0.12, 0, 0,
                -w / 2 - 0.20, h, 0,
                -w / 2 - 0.12, h, 0,
              ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={isLight ? '#059669' : '#34d399'} />
      </lineSegments>
      <Html position={[-w / 2 - 0.20, h / 2, 0]} center>
        <div
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[9px] font-semibold shadow-xs whitespace-nowrap select-none pointer-events-none backdrop-blur-xs ${isLight
            ? 'bg-white/90 border-emerald-400/80 text-emerald-950 shadow-slate-300/30'
            : 'bg-slate-900/90 border-emerald-500/80 text-emerald-200 shadow-md'
            }`}
        >
          <span>↕</span>
          <span>{cabinet.height} mm</span>
        </div>
      </Html>

      {/* 3. Cota Lateral Derecha: Fondo (600 mm) */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                w / 2 + 0.16, 0.05, -d / 2,
                w / 2 + 0.16, 0.05, d / 2,
                w / 2 + 0.12, 0.05, -d / 2,
                w / 2 + 0.20, 0.05, -d / 2,
                w / 2 + 0.12, 0.05, d / 2,
                w / 2 + 0.20, 0.05, d / 2,
              ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={isLight ? '#d97706' : '#fbbf24'} />
      </lineSegments>
      <Html position={[w / 2 + 0.22, 0.05, 0]} center>
        <div
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[9px] font-semibold shadow-xs whitespace-nowrap select-none pointer-events-none backdrop-blur-xs ${isLight
            ? 'bg-white/90 border-amber-400/80 text-amber-950 shadow-slate-300/30'
            : 'bg-slate-900/90 border-amber-500/80 text-amber-200 shadow-md'
            }`}
        >
          <span>↗</span>
          <span>{cabinet.depth} mm</span>
        </div>
      </Html>
    </group>
  )
}

function TransformGizmo({ orbitRef }: { orbitRef: React.RefObject<any> }) {
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const gizmoMode = useDocumentStore((s) => s.gizmoMode)
  const primitives = useDocumentStore((s) => s.primitives)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const bodies = useDocumentStore((s) => s.bodies)
  const updatePrimitive = useDocumentStore((s) => s.updatePrimitive)
  const updateCabinet = useDocumentStore((s) => s.updateCabinet)
  const updateBody = useDocumentStore((s) => s.updateBody)
  const addLog = useDocumentStore((s) => s.addLog)

  const transformRef = useRef<any>(null)

  const selectedPrim = primitives.find((p) => p.id === selectedObjectId)
  const selectedCab = cabinets.find(
    (c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)
  )
  const selectedBody = bodies.find((b) => b.id === selectedObjectId)

  if (gizmoMode === 'off' || (!selectedPrim && !selectedCab && !selectedBody)) {
    return null
  }

  // Colocar el gizmo a media altura del mueble para que las flechas queden en el centro visual visible
  const initialPos: [number, number, number] = selectedPrim
    ? selectedPrim.position
    : selectedCab
      ? [selectedCab.position[0], selectedCab.position[1] + selectedCab.height / 2000, selectedCab.position[2]]
      : selectedBody
        ? selectedBody.position
        : [0, 0, 0]

  const initialRot: [number, number, number] = selectedPrim
    ? selectedPrim.rotation
    : [0, 0, 0]

  return (
    <TransformControls
      key={`${selectedObjectId}_${gizmoMode}`}
      ref={transformRef}
      mode={gizmoMode === 'rotate' ? 'rotate' : 'translate'}
      size={0.8}
      onMouseDown={() => {
        if (orbitRef.current) orbitRef.current.enabled = false
      }}
      onMouseUp={() => {
        if (orbitRef.current) orbitRef.current.enabled = true
        if (transformRef.current?.object) {
          const obj = transformRef.current.object
          if (selectedPrim) {
            const newPos: [number, number, number] = [
              Number(obj.position.x.toFixed(3)),
              Number(obj.position.y.toFixed(3)),
              Number(obj.position.z.toFixed(3)),
            ]
            const newRot: [number, number, number] = [
              Number(obj.rotation.x.toFixed(3)),
              Number(obj.rotation.y.toFixed(3)),
              Number(obj.rotation.z.toFixed(3)),
            ]
            updatePrimitive(selectedPrim.id, { position: newPos, rotation: newRot })
          } else if (selectedCab) {
            const newY = Number((obj.position.y - selectedCab.height / 2000).toFixed(3))
            const newPos: [number, number, number] = [
              Number(obj.position.x.toFixed(3)),
              newY,
              Number(obj.position.z.toFixed(3)),
            ]
            updateCabinet(selectedCab.id, { position: newPos })
            addLog(
              'info',
              `Transform: Mueble '${selectedCab.name}' movido a posición [X: ${(newPos[0] * 1000).toFixed(0)}, Y: ${(newPos[1] * 1000).toFixed(0)}, Z: ${(newPos[2] * 1000).toFixed(0)}] mm.`
            )
          } else if (selectedBody) {
            const newPos: [number, number, number] = [
              Number(obj.position.x.toFixed(3)),
              Number(obj.position.y.toFixed(3)),
              Number(obj.position.z.toFixed(3)),
            ]
            updateBody(selectedBody.id, { position: newPos })
          }
        }
      }}
    >
      <group position={initialPos} rotation={initialRot} />
    </TransformControls>
  )
}

/**
 * Controlador de Cámara Inteligente CAD:
 * - Enfoca suavemente la pieza, panel o mueble seleccionado (Atajo 'F')
 * - Mueve el pivote de giro (OrbitControls target) al centro del objeto para que NUNCA se escape al rotar o hacer zoom
 */
function CameraController({ controlsRef }: { controlsRef: React.RefObject<any> }) {
  const { camera } = useThree()
  const focusSignal = useDocumentStore((s) => s.focusSignal)
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const primitives = useDocumentStore((s) => s.primitives)
  const bodies = useDocumentStore((s) => s.bodies)
  const addLog = useDocumentStore((s) => s.addLog)

  const animatingRef = useRef(false)
  const targetLookAt = useRef(new THREE.Vector3(0, 1.05, 0))
  const targetCamPos = useRef(new THREE.Vector3(2.4, 2.0, 3.2))

  useEffect(() => {
    if (focusSignal === 0 || !controlsRef.current) return

    const focusCenter = new THREE.Vector3(0, 1.05, 0)
    let focusRadius = 1.8
    let objectName = 'Modelo General'

    // Caso A: Panel individual de un mueble
    let foundPanel = false
    for (const cab of cabinets) {
      const panel = cab.panels.find((p) => p.id === selectedObjectId)
      if (panel) {
        foundPanel = true
        objectName = panel.name
        const wx = cab.position[0] + panel.position[0] / 1000
        const wy = cab.position[1] + panel.position[1] / 1000
        const wz = cab.position[2] + panel.position[2] / 1000
        focusCenter.set(wx, wy, wz)
        const dimM = Math.max(panel.length, panel.width, panel.thickness) / 1000
        focusRadius = Math.max(0.65, dimM * 1.4)
        break
      }
    }

    // Caso B: Gabinete completo
    if (!foundPanel) {
      const cab = cabinets.find((c) => c.id === selectedObjectId)
      if (cab) {
        objectName = cab.name
        focusCenter.set(
          cab.position[0],
          cab.position[1] + cab.height / 2000,
          cab.position[2]
        )
        focusRadius = (Math.max(cab.width, cab.height, cab.depth) / 1000) * 1.3
      } else {
        // Caso C: Primitiva CSG
        const prim = primitives.find((p) => p.id === selectedObjectId)
        if (prim) {
          objectName = prim.name
          focusCenter.set(prim.position[0], prim.position[1], prim.position[2])
          focusRadius = 1.2
        } else {
          // Caso D: Cuerpo PartDesign
          const body = bodies.find((b) => b.id === selectedObjectId)
          if (body) {
            objectName = body.name
            focusCenter.set(body.position[0], body.position[1], body.position[2])
            focusRadius = 1.2
          } else {
            // Caso E: Nada seleccionado -> Centrar todo el ropero o escena
            if (cabinets.length > 0) {
              const cab0 = cabinets[0]
              focusCenter.set(cab0.position[0], cab0.position[1] + cab0.height / 2000, cab0.position[2])
              focusRadius = 2.4
              objectName = 'Escena Completa'
            }
          }
        }
      }
    }

    // Dirección de cámara relativa al centro
    const currentDirection = new THREE.Vector3()
      .subVectors(camera.position, controlsRef.current.target)
      .normalize()

    if (currentDirection.lengthSq() < 0.1 || isNaN(currentDirection.x)) {
      currentDirection.set(0.6, 0.45, 0.75).normalize()
    }

    targetLookAt.current.copy(focusCenter)
    targetCamPos.current.copy(focusCenter).addScaledVector(currentDirection, focusRadius * 1.5)
    animatingRef.current = true

    addLog('info', `Cámara 3D: Enfocando y centrando vista en '${objectName}' (Atajo 'F').`)
  }, [focusSignal, selectedObjectId, cabinets, primitives, bodies, camera, addLog, controlsRef])

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return

    const t = Math.min(1, delta * 9)
    controlsRef.current.target.lerp(targetLookAt.current, t)
    camera.position.lerp(targetCamPos.current, t)
    controlsRef.current.update()

    if (
      controlsRef.current.target.distanceTo(targetLookAt.current) < 0.005 &&
      camera.position.distanceTo(targetCamPos.current) < 0.01
    ) {
      controlsRef.current.target.copy(targetLookAt.current)
      camera.position.copy(targetCamPos.current)
      controlsRef.current.update()
      animatingRef.current = false
    }
  })

  return null
}

function ViewportPathTracer({ active }: { active: boolean }) {
  const { gl, scene, camera } = useThree()
  const pathTracerRef = useRef<WebGLPathTracer | null>(null)
  const prevCamPos = useRef(new THREE.Vector3())
  const prevCamQuat = useRef(new THREE.Quaternion())

  const setSamples = useDocumentStore((s) => s.setViewportRaytracingSamples)
  const maxSamples = useDocumentStore((s) => s.viewportRaytracingMaxSamples)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const renderLightingPreset = useDocumentStore((s) => s.renderLightingPreset)
  const customHdrUrl = useDocumentStore((s) => s.customHdrUrl)
  const renderExposure = useDocumentStore((s) => s.renderExposure)

  useEffect(() => {
    if (!active) {
      if (pathTracerRef.current) {
        pathTracerRef.current.reset()
      }
      setSamples(0)
      return
    }

    if (!pathTracerRef.current) {
      const pt = new WebGLPathTracer(gl)
      pt.enablePathTracing = true
      pt.multipleImportanceSampling = true
      pt.bounces = 4
      pt.filterGlossyFactor = 0.5
      pt.renderScale = 1.0
      pt.tiles.set(1, 1)
      pt.synchronizeRenderSize = true
      pt.renderDelay = 0
      pt.minSamples = 1
      pt.fadeDuration = 0
      pt.dynamicLowRes = false
      pt.renderToCanvas = true

      pathTracerRef.current = pt
    }

    const pt = pathTracerRef.current
    try {
      pt.setScene(scene, camera)
      pt.updateEnvironment()
      pt.updateLights()
      pt.reset()
      setSamples(0)
    } catch (err) {
      console.warn('Error al actualizar escena en ViewportPathTracer:', err)
    }
  }, [active, gl, scene, camera, cabinets, activeWorkbench, renderLightingPreset, customHdrUrl, renderExposure, setSamples])

  useFrame(() => {
    if (active && pathTracerRef.current) {
      const pt = pathTracerRef.current
      const moved =
        camera.position.distanceToSquared(prevCamPos.current) > 1e-5 ||
        camera.quaternion.angleTo(prevCamQuat.current) > 1e-4

      if (moved) {
        prevCamPos.current.copy(camera.position)
        prevCamQuat.current.copy(camera.quaternion)
        pt.pausePathTracing = false
        pt.updateCamera()
        setSamples(0)
      }

      // Si ya se llegó a las muestras máximas deseadas, pausamos el cálculo de rayos (0% carga GPU),
      // pero seguimos ejecutando renderSample() para proyectar el resultado final acumulado sin pantalla negra
      pt.pausePathTracing = pt.samples >= maxSamples

      pt.renderSample()
      setSamples(pt.samples)
    } else {
      gl.render(scene, camera)
    }
  }, 1)

  return null
}

function RenderBridgeSync() {
  const { gl, scene, camera } = useThree()
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const renderLightingPreset = useDocumentStore((s) => s.renderLightingPreset)
  const customHdrUrl = useDocumentStore((s) => s.customHdrUrl)
  const renderExposure = useDocumentStore((s) => s.renderExposure)

  useEffect(() => {
    renderBridge.register(gl, scene, camera as THREE.PerspectiveCamera)
    return () => {
      renderBridge.unregister()
    }
  }, [gl, scene, camera])

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.outputColorSpace = THREE.SRGBColorSpace
    gl.toneMappingExposure = activeWorkbench === 'render' ? renderExposure : 1.05

    const persCamera = camera as THREE.PerspectiveCamera
    if (activeWorkbench === 'render') {
      let activeTexture: THREE.Texture | null = null

      if (renderLightingPreset === 'custom_hdr' && customHdrUrl) {
        new RGBELoader().load(customHdrUrl, (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping
          scene.environment = tex
          scene.background = tex
          activeTexture = tex
        })
      } else {
        const studioTexture = createStudioGradientTexture(renderLightingPreset)
        scene.environment = studioTexture
        scene.background = studioTexture
        activeTexture = studioTexture
      }

      if (persCamera && persCamera.fov) {
        persCamera.fov = 32
        persCamera.updateProjectionMatrix()
      }

      // Encuadre fotográfico 3/4 automático centrado en el modelo principal
      const firstCab = useDocumentStore.getState().cabinets[0]
      if (firstCab) {
        const cx = firstCab.position[0]
        const cy = firstCab.position[1] + firstCab.height / 2000
        const cz = firstCab.position[2]
        persCamera.position.set(cx + 1.8, cy + 0.35, cz + 2.5)
        persCamera.lookAt(cx, cy, cz)
      }

      return () => {
        scene.environment = null
        scene.background = null
        if (activeTexture) activeTexture.dispose()
      }
    } else {
      scene.environment = null
      scene.background = null
      if (persCamera && persCamera.fov) {
        persCamera.fov = 42
        persCamera.updateProjectionMatrix()
      }
    }
  }, [gl, scene, camera, activeWorkbench, renderLightingPreset, customHdrUrl, renderExposure])

  return null
}

function StudioGroundFloor({ preset }: { preset: RenderLightingPreset }) {
  const floorColor = useMemo(() => {
    if (preset === 'commercial_white') return '#ffffff'
    if (preset === 'dark_contrast') return '#0a0f1d'
    if (preset === 'warm_workshop') return '#f5ece1'
    return '#e2e8f0' // studio_softbox: Gris perla fotográfico neutro elegante
  }, [preset])

  return (
    <mesh position={[0, -0.002, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[25, 64]} />
      <meshStandardMaterial
        color={floorColor}
        roughness={preset === 'commercial_white' ? 0.28 : 0.42}
        metalness={0.02}
      />
    </mesh>
  )
}

function StudioLightingRig({ preset }: { preset: RenderLightingPreset }) {
  const isDark = preset === 'dark_contrast'
  const isWarm = preset === 'warm_workshop'
  const isWhite = preset === 'commercial_white'

  return (
    <group>
      {/* Luz ambiente difusa para rasterizador PBR */}
      <ambientLight intensity={isDark ? 0.4 : isWhite ? 1.0 : 0.75} />

      {/* Key Light: Luz Principal Calibrada a 45° */}
      <directionalLight
        position={[4.5, 6.5, 4.5]}
        intensity={isDark ? 3.5 : isWarm ? 3.0 : 2.6}
        color={isWarm ? '#fff1db' : '#fffaf2'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0001}
      />

      {/* Fill Light: Luz Difusa Lateral de Relleno */}
      <directionalLight
        position={[-4.5, 3.5, 2.5]}
        intensity={isDark ? 0.8 : isWhite ? 1.5 : 1.2}
        color={isWarm ? '#fed7aa' : '#e0f2fe'}
      />

      {/* Rim Light: Luz de Recorte de Aristas y Siluetas */}
      <directionalLight
        position={[0, 5.0, -4.0]}
        intensity={isDark ? 2.8 : 1.8}
        color="#f8fafc"
      />
    </group>
  )
}

function RoomEnclosure({ cabinets }: { cabinets: CadCabinet[] }) {
  const showRoomWalls = useDocumentStore((s) => s.showRoomWalls)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const theme = useDocumentStore((s) => s.theme)

  if (!showRoomWalls || cabinets.length === 0) return null

  // Calcular extensión total de todos los muebles de la composición
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  let maxY = -Infinity

  cabinets.forEach((c) => {
    const halfW = c.width / 2000
    const halfD = c.depth / 2000
    const topY = c.position[1] + c.height / 1000

    minX = Math.min(minX, c.position[0] - halfW)
    maxX = Math.max(maxX, c.position[0] + halfW)
    minZ = Math.min(minZ, c.position[2] - halfD)
    maxZ = Math.max(maxZ, c.position[2] + halfD)
    maxY = Math.max(maxY, topY)
  })

  // Margen arquitectónico natural
  const marginX = 0.8
  const wallWidth = Math.max(3.2, maxX - minX + marginX * 2)
  const wallCenterX = (minX + maxX) / 2
  const wallHeight = 2.8 // Techo estándar 2.80m
  const wallThickness = 0.12 // Muro tabique 12cm
  const wallZ = minZ - 0.005 // Pegado milimétricamente detrás de las traseras

  // Pared lateral izquierda (para formar una esquina arquitectónica natural)
  const sideWallWidth = Math.max(2.0, maxZ - minZ + 1.4)
  const sideWallZ = wallZ + sideWallWidth / 2
  const sideWallX = minX - marginX

  const wallColor = theme === 'dark' && activeWorkbench !== 'render' ? '#1c212d' : '#f8fafc'
  const baseboardColor = theme === 'dark' && activeWorkbench !== 'render' ? '#2d3748' : '#cbd5e1'

  return (
    <group name="Architectural_RoomEnclosure">
      {/* Pared Trasera Principal */}
      <mesh position={[wallCenterX, wallHeight / 2, wallZ - wallThickness / 2]} receiveShadow>
        <boxGeometry args={[wallWidth, wallHeight, wallThickness]} />
        <meshStandardMaterial color={wallColor} roughness={0.92} metalness={0.01} />
      </mesh>

      {/* Rodapié / Zócalo Trasero (80mm alto x 15mm grosor) */}
      <mesh position={[wallCenterX, 0.04, wallZ + 0.008]} receiveShadow>
        <boxGeometry args={[wallWidth, 0.08, 0.016]} />
        <meshStandardMaterial color={baseboardColor} roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Pared Lateral Izquierda (Esquina de Habitación) */}
      <mesh position={[sideWallX - wallThickness / 2, wallHeight / 2, sideWallZ]} receiveShadow>
        <boxGeometry args={[wallThickness, wallHeight, sideWallWidth]} />
        <meshStandardMaterial color={wallColor} roughness={0.92} metalness={0.01} />
      </mesh>

      {/* Rodapié Lateral */}
      <mesh position={[sideWallX + 0.008, 0.04, sideWallZ]} receiveShadow>
        <boxGeometry args={[0.016, 0.08, sideWallWidth]} />
        <meshStandardMaterial color={baseboardColor} roughness={0.35} metalness={0.05} />
      </mesh>
    </group>
  )
}

function SceneRenderer({ orbitRef }: { orbitRef: React.RefObject<any> }) {
  const primitives = useDocumentStore((s) => s.primitives)
  const bodies = useDocumentStore((s) => s.bodies)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const datumPlanes = useDocumentStore((s) => s.datumPlanes)

  const isEmpty = primitives.length === 0 && bodies.length === 0 && cabinets.length === 0 && datumPlanes.length === 0

  return (
    <>
      {/* Entorno Arquitectónico de Habitación (Paredes y Rodapié Paramétricos) */}
      <RoomEnclosure cabinets={cabinets} />
      {/* Sistema de Ejes Datum de Referencia en el Origen (estilo FreeCAD / CAD estándar) */}
      {isEmpty && (
        <group position={[0, 0, 0]}>
          <axesHelper args={[0.3]} />
        </group>
      )}

      {/* 1. Part Primitives */}
      {primitives.map((prim) => (
        <PrimitiveMesh key={prim.id} prim={prim} />
      ))}

      {/* 2. PartDesign Bodies */}
      {bodies.map((body) => (
        <BodyMesh key={body.id} body={body} />
      ))}

      {/* 2.5 Planos Datum de Referencia (Ingeniería Mecánica Avanzada) */}
      {datumPlanes.map((plane) => (
        <DatumPlaneMesh key={plane.id} plane={plane} />
      ))}

      {/* 3. Cabinets & Kitchen Units */}
      {cabinets.map((cab) => (
        <group key={cab.id}>
          <CabinetMesh cabinet={cab} />
          <CabinetDimensionsOverlay cabinet={cab} />
        </group>
      ))}

      {/* 4. Indicador de Cara 3D Seleccionada (Attachment MapMode) */}
      <FaceSelectionHighlight />

      {/* 5. Gizmo Interactivo 3D (TransformControls) */}
      <TransformGizmo orbitRef={orbitRef} />

      {/* 6. Controlador de Cámara y Enfoque CAD */}
      <CameraController controlsRef={orbitRef} />
    </>
  )
}

export function FreeCadViewport() {
  const theme = useDocumentStore((s) => s.theme)
  const viewOrientation = useDocumentStore((s) => s.viewOrientation)
  const setViewOrientation = useDocumentStore((s) => s.setViewOrientation)
  const selectedObjectId = useDocumentStore((s) => s.selectedObjectId)
  const setSelectedObjectId = useDocumentStore((s) => s.setSelectedObjectId)
  const selectedFace = useDocumentStore((s) => s.selectedFace)
  const setSelectedFace = useDocumentStore((s) => s.setSelectedFace)
  const deleteSelectedObject = useDocumentStore((s) => s.deleteSelectedObject)
  const toggleVisibility = useDocumentStore((s) => s.toggleVisibility)
  const renameObject = useDocumentStore((s) => s.renameObject)
  const createBody = useDocumentStore((s) => s.createBody)
  const createSketch = useDocumentStore((s) => s.createSketch)
  const addPrimitive = useDocumentStore((s) => s.addPrimitive)
  const addCabinet = useDocumentStore((s) => s.addCabinet)
  const openTaskPanel = useDocumentStore((s) => s.openTaskPanel)
  const currentTask = useDocumentStore((s) => s.currentTask)
  const closeTaskPanel = useDocumentStore((s) => s.closeTaskPanel)
  const applyTaskPanel = useDocumentStore((s) => s.applyTaskPanel)
  const bodies = useDocumentStore((s) => s.bodies)
  const primitives = useDocumentStore((s) => s.primitives)
  const cabinets = useDocumentStore((s) => s.cabinets)
  const gizmoMode = useDocumentStore((s) => s.gizmoMode)
  const setGizmoMode = useDocumentStore((s) => s.setGizmoMode)
  const showDimensions3D = useDocumentStore((s) => s.showDimensions3D)
  const toggleDimensions3D = useDocumentStore((s) => s.toggleDimensions3D)
  const openModal = useDocumentStore((s) => s.openModal)
  const triggerFocus = useDocumentStore((s) => s.triggerFocus)
  const updateCabinet = useDocumentStore((s) => s.updateCabinet)
  const updatePrimitive = useDocumentStore((s) => s.updatePrimitive)
  const addLog = useDocumentStore((s) => s.addLog)
  const navigationStyle = useDocumentStore((s) => s.navigationStyle)
  const activeWorkbench = useDocumentStore((s) => s.activeWorkbench)
  const renderLightingPreset = useDocumentStore((s) => s.renderLightingPreset)
  const viewportRaytracingEnabled = useDocumentStore((s) => s.viewportRaytracingEnabled)
  const setViewportRaytracingEnabled = useDocumentStore((s) => s.setViewportRaytracingEnabled)
  const viewportRaytracingSamples = useDocumentStore((s) => s.viewportRaytracingSamples)
  const viewportRaytracingMaxSamples = useDocumentStore((s) => s.viewportRaytracingMaxSamples)

  const orbitMouseButtons = useMemo(() => {
    // Rotación fluida tanto con Clic Izquierdo como con Botón Central (rueda),
    // y Paneo / Desplazamiento panorámico con Clic Derecho:
    return {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.PAN,
    }
  }, [])

  const controlsRef = useRef<any>(null)
  const rightPointerDownRef = useRef<{ x: number; y: number } | null>(null)
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean
    x: number
    y: number
  } | null>(null)
  const contextMenuRef = useRef<HTMLDivElement>(null)

  // Atajos de teclado para Gizmo, Cámara y Cotas Métricas (W: Mover, E: Rotar, Q/Esc: Off, F/.: Enfocar, Home: Ajustar Todo, D: Cotas)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return
      }
      if (e.key === 'w' || e.key === 'W') {
        setGizmoMode('translate')
      } else if (e.key === 'e' || e.key === 'E') {
        setGizmoMode('rotate')
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape') {
        setGizmoMode('off')
      } else if (e.key === 'd' || e.key === 'D') {
        toggleDimensions3D()
      } else if (e.key === 'f' || e.key === 'F' || e.key === '.') {
        e.preventDefault()
        triggerFocus()
      } else if (e.key === 'Home') {
        e.preventDefault()
        setSelectedObjectId(null)
        triggerFocus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setGizmoMode, toggleDimensions3D, triggerFocus, setSelectedObjectId])

  // Encontrar objeto seleccionado (si hay alguno)
  const selectedObject =
    bodies.find((b) => b.id === selectedObjectId) ||
    primitives.find((p) => p.id === selectedObjectId) ||
    cabinets.find((c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId))

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null)
      }
    }
    if (contextMenu?.visible) {
      window.addEventListener('mousedown', handleClickOutside)
    }
    return () => window.removeEventListener('mousedown', handleClickOutside)
  }, [contextMenu])

  useEffect(() => {
    if (!controlsRef.current) return
    const activeCab = cabinets.find(
      (c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)
    ) || cabinets[0]

    const cx = activeCab ? activeCab.position[0] : 0
    const cy = activeCab ? activeCab.position[1] + activeCab.height / 2000 : 1.05
    const cz = activeCab ? activeCab.position[2] : 0

    if (viewOrientation === 'isometric') {
      controlsRef.current.object.position.set(cx + 2.4, cy + 0.95, cz + 3.2)
    } else if (viewOrientation === 'front') {
      controlsRef.current.object.position.set(cx, cy, cz + 3.6)
    } else if (viewOrientation === 'top') {
      controlsRef.current.object.position.set(cx, cy + 3.8, cz + 0.001)
    } else if (viewOrientation === 'right') {
      controlsRef.current.object.position.set(cx + 3.6, cy, cz)
    } else if (viewOrientation === 'rear') {
      controlsRef.current.object.position.set(cx, cy, cz - 3.6)
    }
    controlsRef.current.target.set(cx, cy, cz)
    controlsRef.current.update()
  }, [viewOrientation, selectedObjectId, cabinets])

  const handleResetToOrigin = () => {
    const selCab =
      cabinets.find((c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)) ||
      cabinets[0]
    if (selCab) {
      updateCabinet(selCab.id, { position: [0, 0, 0] })
      addLog('info', `Posicionamiento 3D: Mueble '${selCab.name}' colocado en el Origen [0, 0, 0] mm.`)
      triggerFocus()
    } else if (selectedObjectId) {
      const prim = primitives.find((p) => p.id === selectedObjectId)
      if (prim) {
        updatePrimitive(prim.id, { position: [0, 0, 0] })
        addLog('info', `Posicionamiento 3D: '${prim.name}' colocado en el Origen [0, 0, 0].`)
        triggerFocus()
      }
    }
  }

  const handleSnapToGround = () => {
    const selCab =
      cabinets.find((c) => c.id === selectedObjectId || c.panels.some((p) => p.id === selectedObjectId)) ||
      cabinets[0]
    if (selCab) {
      updateCabinet(selCab.id, { position: [selCab.position[0], 0, selCab.position[2]] })
      addLog('info', `Posicionamiento 3D: Mueble '${selCab.name}' apoyado sobre el suelo (Y = 0 mm).`)
      triggerFocus()
    } else if (selectedObjectId) {
      const prim = primitives.find((p) => p.id === selectedObjectId)
      if (prim) {
        const halfH = (prim.dimensions.height || 100) / 2000
        updatePrimitive(prim.id, { position: [prim.position[0], halfH, prim.position[2]] })
        addLog('info', `Posicionamiento 3D: '${prim.name}' apoyado sobre el suelo (Y = 0 mm).`)
        triggerFocus()
      }
    }
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) {
      rightPointerDownRef.current = { x: e.clientX, y: e.clientY }
    }
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    if (rightPointerDownRef.current) {
      const dist = Math.hypot(
        e.clientX - rightPointerDownRef.current.x,
        e.clientY - rightPointerDownRef.current.y
      )
      rightPointerDownRef.current = null
      // Si el cursor se desplazó más de 5px manteniendo clic derecho, fue un Panorámica (Pan).
      // En ese caso no mostramos el menú contextual para no interrumpir el flujo de navegación 3D.
      if (dist > 5) {
        return
      }
    }
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
    })
  }

  const handleRename = () => {
    if (!selectedObjectId || !selectedObject) return
    const newName = window.prompt('Renombrar objeto (F2):', selectedObject.name)
    if (newName && newName.trim()) {
      renameObject(selectedObjectId, newName.trim())
    }
    setContextMenu(null)
  }

  return (
    <div
      className={`relative flex-1 w-full h-full overflow-hidden transition-colors ${theme === 'light' ? 'bg-[#e2e8f0]' : 'bg-[#181c24]'
        }`}
      onPointerDown={handlePointerDown}
      onContextMenu={handleContextMenu}
    >
      {/* Indicador Flotante Canónico de Cara 3D Seleccionada (Attachment MapMode) */}
      {selectedFace && (
        <div className={`absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg shadow-xl backdrop-blur-xs text-xs animate-in fade-in slide-in-from-top-2 duration-150 border ${theme === 'light'
          ? 'bg-white/95 border-amber-400 text-slate-800'
          : 'bg-[#1b202c]/95 border-amber-500/80 text-slate-100'
          }`}>
          <span className={theme === 'light' ? 'text-amber-700 font-bold' : 'text-amber-400 font-bold'}>Cara Seleccionada:</span>
          <span className={`font-mono font-semibold ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{selectedFace.objectName}</span>
          <span className={`font-bold px-1.5 py-0.5 rounded font-mono text-[10px] ${theme === 'light' ? 'bg-amber-100 text-amber-900' : 'bg-amber-500/20 text-amber-300'
            }`}>
            Plano {selectedFace.plane.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={() => createSketch(selectedFace.plane)}
            className="flex items-center gap-1 ml-2 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer shadow-md transition-colors"
          >
            <img src="/freecad-icons/Sketcher_NewSketch.svg" alt="" className="w-3.5 h-3.5" />
            <span>Crear Croquis en esta Cara</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedFace(null)}
            className={`${theme === 'light' ? 'text-slate-500 hover:text-slate-900' : 'text-slate-400 hover:text-white'} px-1 font-bold cursor-pointer text-sm`}
            title="Deseleccionar cara"
          >
            ✕
          </button>
        </div>
      )}

      {/* Canvas 3D Principal */}
      <Canvas
        camera={{ position: [2.4, 2.0, 3.2], fov: 42 }}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
        onPointerMissed={() => {
          setSelectedObjectId(null)
          setSelectedFace(null)
        }}
      >
        <RenderBridgeSync />
        <ViewportPathTracer active={activeWorkbench === 'render' && viewportRaytracingEnabled} />

        {activeWorkbench === 'render' ? (
          <>
            {/* Rig de Iluminación de Estudio Profesional de 3 Puntos */}
            <StudioLightingRig preset={renderLightingPreset} />

            {/* Suelo Circular Continuo de Estudio con Sombras de Contacto */}
            <StudioGroundFloor preset={renderLightingPreset} />

            {/* Sombras de Contacto Suaves de Oclusión Ambiental (solo en modo PBR; en Path Tracer las sombras se calculan físicamente) */}
            {!viewportRaytracingEnabled && (
              <ContactShadows
                position={[0, 0.001, 0]}
                opacity={renderLightingPreset === 'dark_contrast' ? 0.9 : 0.72}
                scale={14}
                blur={2.0}
                far={3.5}
                resolution={1024}
                color={renderLightingPreset === 'dark_contrast' ? '#000000' : '#0a0f1d'}
              />
            )}
          </>
        ) : (
          <>
            <ambientLight intensity={1.4} />
            <directionalLight position={[6, 12, 6]} intensity={1.3} castShadow />
            <directionalLight position={[-6, -6, -6]} intensity={0.4} />

            {/* Cuadrícula técnica de ingeniería FreeCAD */}
            <Grid
              args={[12, 12]}
              cellSize={0.1}
              cellColor={theme === 'dark' ? '#334155' : '#cbd5e1'}
              cellThickness={0.8}
              sectionSize={1}
              sectionColor={theme === 'dark' ? '#475569' : '#94a3b8'}
              sectionThickness={1.2}
              fadeDistance={28}
              fadeStrength={1}
              infiniteGrid
            />
          </>
        )}

        {/* Renderizado de toda la escena */}
        <SceneRenderer orbitRef={controlsRef} />

        {/* OrbitControls con navegación CAD de FreeCAD:
            - Centrado automáticamente a 1.05m (centro vertical del mueble)
            - Botón Central: Rotar / Orbitar
            - Shift + Central / Botón Derecho: Panorámica (Pan)
            - Rueda del ratón: Zoom
            - Clic Izquierdo: Selección */}
        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={[0, 1.05, 0]}
          mouseButtons={orbitMouseButtons}
          enableDamping={true}
          dampingFactor={0.08}
          screenSpacePanning={true}
        />

        {activeWorkbench !== 'render' && (
          <>
            {/* Cubo de Navegación 3D (ViewCube) con etiquetas en español (Manual Cap. 1.2.4.2) */}
            <GizmoHelper alignment="top-right" margin={[60, 60]}>
              <GizmoViewcube
                color={theme === 'dark' ? '#282d38' : '#e2e8f0'}
                hoverColor="#2563eb"
                textColor={theme === 'dark' ? '#ffffff' : '#0f172a'}
                strokeColor={theme === 'dark' ? '#475569' : '#94a3b8'}
                faces={['Derecha', 'Izquierda', 'Planta', 'Inferior', 'Frontal', 'Trasera']}
              />
            </GizmoHelper>

            {/* Triedro Coordenado XYZ (Ejes Rojo/Verde/Azul) */}
            <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
              <GizmoViewport labelColor={theme === 'dark' ? 'white' : '#1e293b'} axisHeadScale={1} />
            </GizmoHelper>
          </>
        )}
      </Canvas>

      {/* ── MENÚ CONTEXTUAL 3D FREECAD (CLIC DERECHO EN EL VISOR) ── */}
      {contextMenu?.visible && (
        <div
          ref={contextMenuRef}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className={`fixed z-50 min-w-[220px] rounded-md shadow-2xl py-1 text-xs select-none animate-in fade-in zoom-in-95 duration-100 border ${theme === 'light'
            ? 'bg-white border-slate-300 text-slate-800 shadow-slate-400/30'
            : 'bg-[#1e222b] border-slate-700 text-slate-200'
            }`}
        >
          {selectedObject ? (
            <>
              <div
                className={`px-3 py-1 font-bold border-b text-[11px] truncate flex items-center justify-between ${theme === 'light'
                  ? 'text-blue-700 border-slate-200'
                  : 'text-sky-400 border-slate-700/80'
                  }`}
              >
                <span className="truncate">{selectedObject.name}</span>
                <span className="text-[9px] uppercase font-mono opacity-60">Seleccionado</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  deleteSelectedObject()
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light'
                  ? 'text-rose-600 hover:bg-rose-50'
                  : 'text-rose-300 hover:bg-rose-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>🗑️</span>
                  <span>Eliminar</span>
                </div>
                <span className="text-[10px] opacity-60 font-mono">Supr</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleVisibility()
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light'
                  ? 'text-slate-700 hover:bg-slate-100'
                  : 'hover:bg-blue-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>👁️</span>
                  <span>Mostrar / Ocultar</span>
                </div>
                <span className="text-[10px] opacity-60 font-mono">Espacio</span>
              </button>

              <button
                type="button"
                onClick={handleRename}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light'
                  ? 'text-slate-700 hover:bg-slate-100'
                  : 'hover:bg-blue-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>✏️</span>
                  <span>Renombrar...</span>
                </div>
                <span className="text-[10px] opacity-60 font-mono">F2</span>
              </button>

              {/* Asignación de Texturas y Materiales PBR */}
              <button
                type="button"
                onClick={() => {
                  useDocumentStore.getState().openModal('materials')
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light'
                  ? 'text-amber-800 hover:bg-amber-100/70 font-bold bg-amber-50/50'
                  : 'text-amber-300 hover:bg-amber-500/20 font-bold bg-amber-950/20'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>🎨</span>
                  <span>Texturas & Material PBR...</span>
                </div>
                <span className="text-[10px] opacity-75 font-mono">Ctrl+M</span>
              </button>

              <div className={`h-px my-1 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-700/60'}`} />

              {/* Controles 3D y Cámara sobre el Objeto */}
              <button
                type="button"
                onClick={() => {
                  triggerFocus()
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-amber-50 text-amber-900' : 'hover:bg-amber-500/20 text-amber-200'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>🎯</span>
                  <span className="font-semibold">Enfocar Selección</span>
                </div>
                <span className="text-[10px] opacity-60 font-mono">F</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGizmoMode('translate')
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>✥</span>
                  <span>Mover en 3D (Gizmo)</span>
                </div>
                <span className="text-[10px] opacity-60 font-mono">W</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGizmoMode('rotate')
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>🔄</span>
                  <span>Rotar en 3D</span>
                </div>
                <span className="text-[10px] opacity-60 font-mono">E</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleResetToOrigin()
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>📍</span>
                  <span>Colocar en Origen (0,0)</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSnapToGround()
                  setContextMenu(null)
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span>⬇️</span>
                  <span>Apoyar en el Suelo (Y=0)</span>
                </div>
              </button>

              <div className={`h-px my-1 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-700/60'}`} />
            </>
          ) : (
            <div
              className={`px-3 py-1 font-bold border-b text-[11px] ${theme === 'light'
                ? 'text-slate-600 border-slate-200'
                : 'text-slate-400 border-slate-700/80'
                }`}
            >
              Visor 3D [KUBRION_CAD]
            </div>
          )}

          {/* Acciones de Creación Rápida */}
          <button
            type="button"
            onClick={() => {
              createBody()
              setContextMenu(null)
            }}
            className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
              }`}
          >
            <span>⚙️</span>
            <span>+ Nuevo Cuerpo (PartDesign Body)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              createSketch('xy')
              setContextMenu(null)
            }}
            className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-cyan-50 text-slate-700' : 'hover:bg-cyan-600 hover:text-white'
              }`}
          >
            <span>📐</span>
            <span>+ Nuevo Croquis (Sketcher XY)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              addPrimitive('box')
              setContextMenu(null)
            }}
            className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-700' : 'hover:bg-emerald-600 hover:text-white'
              }`}
          >
            <span>🧊</span>
            <span>Insertar Cubo Sólido (Part CSG)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              addPrimitive('cylinder')
              setContextMenu(null)
            }}
            className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-emerald-50 text-slate-700' : 'hover:bg-emerald-600 hover:text-white'
              }`}
          >
            <span>🥫</span>
            <span>Insertar Cilindro (Part CSG)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              openTaskPanel('cabinet', 'Insertar Gabinete Base de Cocina', { width: 600, height: 720, depth: 580 })
              setContextMenu(null)
            }}
            className={`w-full flex items-center gap-2 px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-amber-50 text-slate-700' : 'hover:bg-amber-600 hover:text-white'
              }`}
          >
            <span>🗄️</span>
            <span>Insertar Gabinete de Cocina (600mm)</span>
          </button>

          <div className={`h-px my-1 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-700/60'}`} />

          {/* Vistas Rápidas */}
          <button
            type="button"
            onClick={() => {
              setViewOrientation('isometric')
              setContextMenu(null)
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
              }`}
          >
            <div className="flex items-center gap-2">
              <span>🔍</span>
              <span>Ajustar Todo al Visor</span>
            </div>
            <span className="text-[10px] opacity-60 font-mono">V, F</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewOrientation('isometric')
              setContextMenu(null)
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
              }`}
          >
            <div className="flex items-center gap-2">
              <span>🧊</span>
              <span>Vista Isométrica</span>
            </div>
            <span className="text-[10px] opacity-60 font-mono">0</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setViewOrientation('front')
              setContextMenu(null)
            }}
            className={`w-full flex items-center justify-between px-3 py-1.5 text-left cursor-pointer transition-colors ${theme === 'light' ? 'hover:bg-blue-50 text-slate-700' : 'hover:bg-blue-600 hover:text-white'
              }`}
          >
            <div className="flex items-center gap-2">
              <span>⏹️</span>
              <span>Vista Frontal</span>
            </div>
            <span className="text-[10px] opacity-60 font-mono">1</span>
          </button>
        </div>
      )}
    </div>
  )
}
