import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { useDocumentStore } from '../core/documentStore'

type ModelType = 'flange' | 'bracket' | 'cabinet' | 'csg'

export function Landing3DViewer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const theme = useDocumentStore((s) => s.theme)
  const [activeModel, setActiveModel] = useState<ModelType>('flange')
  const [wireframe, setWireframe] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [materialColor, setMaterialColor] = useState('#0284c7')

  const sceneRef = useRef<THREE.Scene | null>(null)
  const currentMeshRef = useRef<THREE.Group | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Scene setup
    const scene = new THREE.Scene()
    sceneRef.current = scene
    scene.background = new THREE.Color(theme === 'dark' ? '#0f172a' : '#f1f5f9')

    // Camera setup
    const width = container.clientWidth
    const height = container.clientHeight
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
    camera.position.set(120, 90, 140)

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.maxDistance = 400
    controls.minDistance = 30
    controlsRef.current = controls

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7)
    scene.add(ambientLight)

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.4)
    dirLight1.position.set(100, 150, 100)
    dirLight1.castShadow = true
    dirLight1.shadow.mapSize.width = 1024
    dirLight1.shadow.mapSize.height = 1024
    scene.add(dirLight1)

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.8)
    dirLight2.position.set(-100, -50, -80)
    scene.add(dirLight2)

    // Engineering Grid Floor
    const gridColor1 = theme === 'dark' ? 0x334155 : 0x94a3b8
    const gridColor2 = theme === 'dark' ? 0x1e293b : 0xcbd5e1
    const gridHelper = new THREE.GridHelper(200, 20, gridColor1, gridColor2)
    gridHelper.position.y = -25
    scene.add(gridHelper)

    // Render loop
    let reqId: number
    const animate = () => {
      reqId = requestAnimationFrame(animate)
      if (autoRotate && currentMeshRef.current) {
        currentMeshRef.current.rotation.y += 0.005
      }
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // Resize observer
    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(reqId)
      renderer.dispose()
      if (container) container.innerHTML = ''
    }
  }, [])

  // Sincronizar color de fondo 3D al cambiar de tema (Modo Oscuro / Claro)
  useEffect(() => {
    if (!sceneRef.current) return
    sceneRef.current.background = new THREE.Color(theme === 'dark' ? '#0f172a' : '#f1f5f9')
  }, [theme])

  // Build model when activeModel, wireframe or materialColor change
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return

    if (currentMeshRef.current) {
      scene.remove(currentMeshRef.current)
    }

    const group = new THREE.Group()

    const mainMaterial = new THREE.MeshStandardMaterial({
      color: materialColor,
      metalness: 0.5,
      roughness: 0.3,
      wireframe: wireframe
    })

    const accentMaterial = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      metalness: 0.8,
      roughness: 0.2,
      wireframe: wireframe
    })

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.4,
      roughness: 0.6,
      wireframe: wireframe
    })

    if (activeModel === 'flange') {
      // Industrial Flange ISO-286
      // Base disc
      const baseGeo = new THREE.CylinderGeometry(40, 40, 10, 32)
      const baseMesh = new THREE.Mesh(baseGeo, mainMaterial)
      baseMesh.castShadow = true
      baseMesh.receiveShadow = true
      group.add(baseMesh)

      // Raised hub
      const hubGeo = new THREE.CylinderGeometry(24, 24, 20, 32)
      const hubMesh = new THREE.Mesh(hubGeo, accentMaterial)
      hubMesh.position.y = 15
      hubMesh.castShadow = true
      group.add(hubMesh)

      // Central hole (dark inner cylinder)
      const boreGeo = new THREE.CylinderGeometry(12, 12, 42, 32)
      const boreMesh = new THREE.Mesh(boreGeo, darkMaterial)
      boreMesh.position.y = 15
      group.add(boreMesh)

      // 4 Bolt holes
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2
        const boltGeo = new THREE.CylinderGeometry(4, 4, 12, 16)
        const boltMesh = new THREE.Mesh(boltGeo, darkMaterial)
        boltMesh.position.set(Math.cos(angle) * 30, 0, Math.sin(angle) * 30)
        group.add(boltMesh)
      }
    } else if (activeModel === 'bracket') {
      // CNC L-Bracket with Stiffener
      // Horizontal plate
      const horizGeo = new THREE.BoxGeometry(60, 8, 40)
      const horizMesh = new THREE.Mesh(horizGeo, mainMaterial)
      horizMesh.position.set(10, 0, 0)
      group.add(horizMesh)

      // Vertical plate
      const vertGeo = new THREE.BoxGeometry(8, 60, 40)
      const vertMesh = new THREE.Mesh(vertGeo, mainMaterial)
      vertMesh.position.set(-16, 26, 0)
      group.add(vertMesh)

      // Stiffener gusset (triangular wedge via custom geometry or rotated box)
      const gussetGeo = new THREE.BoxGeometry(30, 6, 4)
      const gussetMesh = new THREE.Mesh(gussetGeo, accentMaterial)
      gussetMesh.position.set(0, 15, 0)
      gussetMesh.rotation.z = Math.PI / 4
      group.add(gussetMesh)

      // Mounting slot
      const slotGeo = new THREE.CylinderGeometry(5, 5, 12, 16)
      const slotMesh = new THREE.Mesh(slotGeo, darkMaterial)
      slotMesh.position.set(24, 0, 0)
      group.add(slotMesh)
    } else if (activeModel === 'cabinet') {
      // Panelizer Modular Cabinet Box
      // Bottom panel
      const botGeo = new THREE.BoxGeometry(60, 4, 40)
      const botMesh = new THREE.Mesh(botGeo, mainMaterial)
      botMesh.position.y = -20
      group.add(botMesh)

      // Top panel
      const topGeo = new THREE.BoxGeometry(60, 4, 40)
      const topMesh = new THREE.Mesh(topGeo, mainMaterial)
      topMesh.position.y = 20
      group.add(topMesh)

      // Left panel
      const leftGeo = new THREE.BoxGeometry(4, 36, 40)
      const leftMesh = new THREE.Mesh(leftGeo, mainMaterial)
      leftMesh.position.set(-28, 0, 0)
      group.add(leftMesh)

      // Right panel
      const rightGeo = new THREE.BoxGeometry(4, 36, 40)
      const rightMesh = new THREE.Mesh(rightGeo, mainMaterial)
      rightMesh.position.set(28, 0, 0)
      group.add(rightMesh)

      // Shelf
      const shelfGeo = new THREE.BoxGeometry(52, 3, 38)
      const shelfMesh = new THREE.Mesh(shelfGeo, accentMaterial)
      shelfMesh.position.set(0, 0, 0)
      group.add(shelfMesh)

      // Back panel (thin)
      const backGeo = new THREE.BoxGeometry(56, 36, 2)
      const backMesh = new THREE.Mesh(backGeo, darkMaterial)
      backMesh.position.set(0, 0, -19)
      group.add(backMesh)
    } else {
      // CSG Solid Intersection Model
      const cubeGeo = new THREE.BoxGeometry(45, 45, 45)
      const cubeMesh = new THREE.Mesh(cubeGeo, mainMaterial)
      group.add(cubeMesh)

      const sphereGeo = new THREE.SphereGeometry(28, 32, 32)
      const sphereMesh = new THREE.Mesh(sphereGeo, accentMaterial)
      group.add(sphereMesh)

      const cylGeo = new THREE.CylinderGeometry(14, 14, 55, 32)
      const cylMesh = new THREE.Mesh(cylGeo, darkMaterial)
      group.add(cylMesh)
    }

    // Add subtle edges to meshes if not wireframe
    if (!wireframe) {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const edgeGeo = new THREE.EdgesGeometry(child.geometry, 25)
          const edgeMat = new THREE.LineBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.6 })
          const line = new THREE.LineSegments(edgeGeo, edgeMat)
          child.add(line)
        }
      })
    }

    scene.add(group)
    currentMeshRef.current = group
  }, [activeModel, wireframe, materialColor])

  const resetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset()
    }
    if (currentMeshRef.current) {
      currentMeshRef.current.rotation.set(0, 0, 0)
    }
  }

  const modelMetadata = {
    flange: {
      title: 'Brida Mecánica ISO-286',
      dim: 'Ø 80 mm × 30 mm',
      wb: 'PartDesign',
      desc: 'Pieza de acoplamiento cilíndrica con taladros métricos M8 y cubo concéntrico.'
    },
    bracket: {
      title: 'Soporte Mecánico L-Bracket',
      dim: '60 × 60 × 40 mm',
      wb: 'Part / Sketcher',
      desc: 'Soporte estructural reforzado con nervio triangular y ranuras de montaje CNC.'
    },
    cabinet: {
      title: 'Módulo Modular Panelizer',
      dim: '600 × 400 × 400 mm (1:10)',
      wb: 'Panelizer (Mobiliario)',
      desc: 'Caja paramétrica con balda interior regulable y despiece de tableros de 18 mm.'
    },
    csg: {
      title: 'Operación Booleana CSG',
      dim: '45 × 45 × 45 mm',
      wb: 'Part / OpenSCAD',
      desc: 'Intersección compuesta de cubo primitivo, esfera centrada y barreno cilíndrico.'
    }
  }

  const currentMeta = modelMetadata[activeModel]

  return (
    <div className="landing-3d-viewer relative w-full h-[460px] sm:h-[520px] rounded-2xl bg-gradient-to-b from-[#0f172a] to-[#020617] border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col">
      {/* 3D Canvas Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Floating Controls Overlay */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Model Switcher Pills */}
        <div className="landing-3d-hud flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700 shadow-lg pointer-events-auto">
          {(['flange', 'bracket', 'cabinet', 'csg'] as ModelType[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setActiveModel(m)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                activeModel === m
                  ? 'bg-blue-600 shadow-md shadow-blue-500/30'
                  : 'hover:bg-slate-800'
              }`}
              style={{ color: activeModel === m ? '#ffffff' : '#e2e8f0' }}
            >
              {m === 'flange' && 'Brida ISO'}
              {m === 'bracket' && 'Soporte CNC'}
              {m === 'cabinet' && 'Mueble Panelizer'}
              {m === 'csg' && 'Booleana CSG'}
            </button>
          ))}
        </div>

        {/* View Tools */}
        <div className="landing-3d-hud flex items-center gap-1 p-1 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700 shadow-lg pointer-events-auto">
          <button
            type="button"
            onClick={() => setWireframe(!wireframe)}
            className={`px-2 py-1 rounded-md text-xs font-mono transition-colors ${
              wireframe ? 'bg-cyan-500/30 border border-cyan-400/40' : 'hover:bg-slate-800'
            }`}
            style={{ color: wireframe ? '#67e8f9' : '#e2e8f0' }}
            title="Alternar Malla Alámbrica"
          >
            {wireframe ? '🕸️ Wireframe' : '🧊 Sólido'}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate(!autoRotate)}
            className={`px-2 py-1 rounded-md text-xs font-mono transition-colors ${
              autoRotate ? 'bg-blue-500/30 border border-blue-400/40' : 'hover:bg-slate-800'
            }`}
            style={{ color: autoRotate ? '#67e8f9' : '#e2e8f0' }}
            title="Auto-rotación"
          >
            {autoRotate ? '⏸️ Pausar' : '▶️ Girar'}
          </button>

          <button
            type="button"
            onClick={resetCamera}
            className="px-2 py-1 rounded-md text-xs hover:bg-slate-800 cursor-pointer transition-colors"
            style={{ color: '#e2e8f0' }}
            title="Resetear Cámara"
          >
            🔄 Reset
          </button>
        </div>
      </div>

      {/* Bottom Information Card */}
      <div className="landing-3d-hud absolute bottom-3 left-3 right-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 shadow-xl pointer-events-auto">
        <div className="flex items-center gap-3">
          <div
            className={`badge-3d w-9 h-9 rounded-lg flex items-center justify-center font-black text-sm shrink-0 border transition-colors ${
              theme === 'light'
                ? 'bg-blue-100 border-blue-300 text-blue-950 shadow-xs'
                : 'bg-blue-600/30 border-blue-400/50 text-cyan-300'
            }`}
            style={{ color: theme === 'light' ? '#0f2756' : '#38bdf8' }}
          >
            3D
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                className="font-bold text-sm"
                style={{ color: '#ffffff' }}
              >
                {currentMeta.title}
              </span>
              <span
                className="text-[10px] font-mono bg-blue-500/30 px-1.5 py-0.5 rounded border border-blue-400/40 font-bold"
                style={{ color: '#38bdf8' }}
              >
                {currentMeta.wb}
              </span>
            </div>
            <p
              className="text-xs line-clamp-1"
              style={{ color: '#cbd5e1' }}
            >
              {currentMeta.desc}
            </p>
          </div>
        </div>

        {/* Color Palette Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="text-[11px] font-mono font-semibold"
            style={{ color: '#e2e8f0' }}
          >
            Color PBR:
          </span>
          <div className="flex items-center gap-1.5">
            {[
              { label: 'Azul CAD', color: '#0284c7' },
              { label: 'Cian Tech', color: '#06b6d4' },
              { label: 'Titanio', color: '#64748b' },
              { label: 'Ámbar Madera', color: '#d97706' },
              { label: 'Esmeralda', color: '#059669' }
            ].map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => setMaterialColor(c.color)}
                style={{ backgroundColor: c.color }}
                className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-125 ${
                  materialColor === c.color ? 'ring-2 ring-white scale-110 border-transparent' : 'border-slate-500'
                }`}
                title={c.label}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

