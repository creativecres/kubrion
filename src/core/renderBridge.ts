import * as THREE from 'three'
import { WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer'
import type { RenderLightingPreset } from '../types/cad'

export interface ThreeContext {
  gl: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
}

/**
 * Genera un mapa de entorno HDRI de estudio procedural con gradiente y
 * rango dinámico compatible al 100% con WebGLPathTracer y WebGLRenderer (DataTexture HalfFloat).
 */
export function createStudioGradientTexture(
  preset: RenderLightingPreset = 'studio_softbox'
): GradientEquirectTexture {
  const tex = new GradientEquirectTexture(512)
  if (preset === 'commercial_white') {
    tex.topColor.set('#ffffff')
    tex.bottomColor.set('#e2e8f0')
    tex.exponent = 1.3
  } else if (preset === 'dark_contrast') {
    tex.topColor.set('#334155')
    tex.bottomColor.set('#020617')
    tex.exponent = 2.4
  } else if (preset === 'warm_workshop') {
    tex.topColor.set('#fff1db')
    tex.bottomColor.set('#29180d')
    tex.exponent = 1.8
  } else {
    // studio_softbox (predeterminado)
    tex.topColor.set('#ffffff')
    tex.bottomColor.set('#1e293b')
    tex.exponent = 1.8
  }
  tex.update()
  return tex
}

/**
 * Genera un mapa de entorno HDRI de estudio procedural con cajas de luz (softboxes)
 * difusas y luz cenital que generan reflejos realistas en metales, madera y lacas.
 */
export function createStudioEquirectTexture(
  preset: RenderLightingPreset = 'studio_softbox',
  forBackground: boolean = false
): THREE.Texture {
  if (typeof document === 'undefined') {
    return new THREE.Texture()
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return new THREE.Texture()

  // 1. Fondo base de estudio según preset
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 512)
  if (preset === 'commercial_white') {
    bgGrad.addColorStop(0, '#ffffff')
    bgGrad.addColorStop(0.48, '#f8fafc')
    bgGrad.addColorStop(0.52, '#f1f5f9')
    bgGrad.addColorStop(1, '#e2e8f0')
  } else if (preset === 'dark_contrast') {
    bgGrad.addColorStop(0, '#020617')
    bgGrad.addColorStop(0.48, '#0f172a')
    bgGrad.addColorStop(0.52, '#090d16')
    bgGrad.addColorStop(1, '#020617')
  } else if (preset === 'warm_workshop') {
    bgGrad.addColorStop(0, '#261b12')
    bgGrad.addColorStop(0.48, '#3d2b1f')
    bgGrad.addColorStop(0.52, '#2b1e16')
    bgGrad.addColorStop(1, '#18110b')
  } else {
    // studio_softbox (predeterminado)
    bgGrad.addColorStop(0, '#ffffff')
    bgGrad.addColorStop(0.48, '#e2e8f0')
    bgGrad.addColorStop(0.52, '#cbd5e1')
    bgGrad.addColorStop(1, '#64748b')
  }
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 1024, 512)

  // Si es para el fondo visible en 360°, devolvemos el degradado limpio sin cajas de luz
  if (forBackground) {
    const bgTex = new THREE.CanvasTexture(canvas)
    bgTex.mapping = THREE.EquirectangularReflectionMapping
    bgTex.colorSpace = THREE.SRGBColorSpace
    bgTex.needsUpdate = true
    return bgTex
  }

  // 2. Si es para el mapa de entorno reflectivo (IBL / Path Tracer), pintamos las cajas de luz
  const drawSoftbox = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    colorCenter: string,
    colorEdge: string
  ) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const rad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    rad.addColorStop(0, colorCenter)
    rad.addColorStop(0.45, colorCenter)
    rad.addColorStop(0.75, colorEdge)
    rad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rad
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Key Softbox Principal (Luz de 45° a la izquierda, brillante, destello especular)
  drawSoftbox(
    270,
    180,
    160,
    100,
    preset === 'warm_workshop' ? 'rgba(255,248,230,1.0)' : 'rgba(255,255,255,1.0)',
    preset === 'warm_workshop' ? 'rgba(254,215,170,0.5)' : 'rgba(224,242,254,0.45)'
  )

  // Fill Softbox Lateral (Luz de relleno suave a la derecha)
  drawSoftbox(
    750,
    210,
    130,
    90,
    preset === 'warm_workshop' ? 'rgba(255,237,213,0.85)' : 'rgba(224,242,254,0.85)',
    'rgba(186,230,253,0.3)'
  )

  // Overhead / Rim Strip (Luz superior continua para recortar biseles y cantos)
  drawSoftbox(512, 80, 240, 45, 'rgba(255,255,255,0.95)', 'rgba(224,235,255,0.35)')

  const texture = new THREE.CanvasTexture(canvas)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

class RenderBridge {
  private ctx: ThreeContext | null = null
  private pathTracer: WebGLPathTracer | null = null

  public register(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.ctx = { gl, scene, camera }
  }

  public unregister() {
    this.ctx = null
  }

  public registerContext(ctx: ThreeContext) {
    this.ctx = ctx
  }

  public getContext(): ThreeContext | null {
    return this.ctx
  }

  /**
   * Captura una instantánea en modo Estudio PBR de alta velocidad (< 1s)
   * con Tone Mapping fílmico ACES y entorno IBL configurado.
   */
  public async renderPbrSnapshot(
    width: number,
    height: number,
    bgType: 'studio' | 'white' | 'transparent' = 'studio',
    preset: RenderLightingPreset = 'studio_softbox',
    exposure: number = 1.15
  ): Promise<string> {
    if (!this.ctx) {
      throw new Error('El contexto 3D de KUBRION no está listo.')
    }

    const { gl, scene, camera } = this.ctx

    // Guardar estado previo del viewport
    const originalSize = new THREE.Vector2()
    gl.getSize(originalSize)
    const originalAspect = camera.aspect
    const originalBg = scene.background
    const originalEnv = scene.environment
    const originalToneMapping = gl.toneMapping
    const originalToneMappingExposure = gl.toneMappingExposure

    try {
      // Configurar resolución de exportación solicitada (ej. 1080p, 2K o 4K)
      gl.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()

      // Configurar Tone Mapping cinematográfico de estudio ACES Filmic
      gl.toneMapping = THREE.ACESFilmicToneMapping
      gl.toneMappingExposure = exposure

      // Asignar entorno HDRI de estudio para reflejos IBL
      const studioTexture = createStudioEquirectTexture(preset, false)
      scene.environment = studioTexture

      // Configurar fondo según preferencia
      if (bgType === 'transparent') {
        scene.background = null
        gl.setClearColor(0x000000, 0)
      } else if (bgType === 'white') {
        scene.background = new THREE.Color(0xffffff)
        gl.setClearColor(0xffffff, 1)
      } else {
        // Fondo degradado continuo de estudio 360° sin artefactos
        const bgTexture = createStudioEquirectTexture(preset, true)
        scene.background = bgTexture
      }

      // Renderizar el fotograma completo
      gl.render(scene, camera)

      // Extraer datos PNG en alta resolución
      const dataUrl = gl.domElement.toDataURL('image/png', 1.0)
      return dataUrl
    } finally {
      // Restaurar estado del visor 3D interactivo
      gl.setSize(originalSize.x, originalSize.y, false)
      camera.aspect = originalAspect
      camera.updateProjectionMatrix()
      scene.background = originalBg
      scene.environment = originalEnv
      gl.toneMapping = originalToneMapping
      gl.toneMappingExposure = originalToneMappingExposure
      gl.render(scene, camera)
    }
  }

  /**
   * Renderiza la escena mediante GPU Path Tracing físico progresivo (Raytracing con three-gpu-pathtracer).
   * Aumentado a 6 rebotes de luz (GI), múltiples fuentes de importancia y entorno de cajas de luz.
   */
  public async renderGpuPathTracing(
    width: number,
    height: number,
    targetSamples: number = 60,
    preset: RenderLightingPreset = 'studio_softbox',
    exposure: number = 1.15,
    onProgress?: (progress: number, currentSample: number) => void,
    signal?: AbortSignal
  ): Promise<string> {
    if (!this.ctx) {
      throw new Error('El contexto 3D de KUBRION no está listo.')
    }

    const { gl, scene, camera } = this.ctx

    // Guardar dimensiones y configuración original
    const originalSize = new THREE.Vector2()
    gl.getSize(originalSize)
    const originalAspect = camera.aspect
    const originalEnv = scene.environment
    const originalToneMapping = gl.toneMapping
    const originalToneMappingExposure = gl.toneMappingExposure

    try {
      // Ajustar resolución de cálculo
      gl.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()

      // Tone Mapping fílmico
      gl.toneMapping = THREE.ACESFilmicToneMapping
      gl.toneMappingExposure = exposure

      // Generar y asignar entorno de estudio HDRI compatible al 100% con path tracing
      const studioTexture = createStudioGradientTexture(preset)
      scene.environment = studioTexture
      scene.background = studioTexture

      // Inicializar WebGLPathTracer con configuración de alto realismo
      if (!this.pathTracer) {
        this.pathTracer = new WebGLPathTracer(gl)
        this.pathTracer.enablePathTracing = true
        this.pathTracer.renderScale = 1
        this.pathTracer.tiles.set(1, 1)
      }

      this.pathTracer.bounces = 6
      this.pathTracer.multipleImportanceSampling = true
      this.pathTracer.filterGlossyFactor = 0.5

      // Establecer escena en el path tracer
      this.pathTracer.setScene(scene, camera)

      let currentSample = 0
      while (currentSample < targetSamples) {
        if (signal?.aborted) {
          throw new Error('Renderizado cancelado por el usuario.')
        }

        this.pathTracer.renderSample()
        currentSample++

        if (onProgress) {
          const pct = Math.round((currentSample / targetSamples) * 100)
          onProgress(pct, currentSample)
        }

        // Ceder el hilo para permitir refresco de interfaz
        await new Promise((resolve) => setTimeout(resolve, 0))
      }

      // Captura final
      const dataUrl = gl.domElement.toDataURL('image/png', 1.0)
      return dataUrl
    } finally {
      // Restaurar tamaño del lienzo al finalizar
      gl.setSize(originalSize.x, originalSize.y, false)
      camera.aspect = originalAspect
      camera.updateProjectionMatrix()
      scene.environment = originalEnv
      gl.toneMapping = originalToneMapping
      gl.toneMappingExposure = originalToneMappingExposure
      gl.render(scene, camera)
    }
  }
}

export const renderBridge = new RenderBridge()
