import type { CadCabinet, RenderLightingPreset } from '../types/cad'
import { PBR_MATERIAL_PRESETS } from './pbrTextures'

export interface CyclesExportOptions {
  resolution: '1080p' | '2k' | '4k' | '8k'
  samples: number
  useDenoising: boolean
  lightingPreset: RenderLightingPreset
  exposure: number
  includeFloor: boolean
}

export class CyclesBridge {
  /**
   * Genera el script en Python para Blender Cycles 4.x / 3.x
   */
  public generateBlenderScript(
    cabinets: CadCabinet[],
    options: CyclesExportOptions
  ): string {
    const { resolution, samples, useDenoising, lightingPreset, exposure, includeFloor } = options

    const resMap = {
      '1080p': { w: 1920, h: 1080 },
      '2k': { w: 2560, h: 1440 },
      '4k': { w: 3840, h: 2160 },
      '8k': { w: 7680, h: 4320 },
    }[resolution]

    // Serializar información de paneles con orientación y dimensiones correctas
    const panelsData: any[] = []

    cabinets.forEach((cab) => {
      const cabX = cab.position[0] / 1000
      const cabY = cab.position[1] / 1000
      const cabZ = cab.position[2] / 1000
      const currentOffsets = cab.drawerOpenOffsets || {}

      cab.panels.forEach((p) => {
        const isLateral = p.partType === 'lateral_izq' || p.partType === 'lateral_der' || p.partType === 'division_vertical'
        const isFloorCeil = p.partType === 'suelo' || p.partType === 'techo' || p.partType === 'estante'
        const isDrawer = p.partType === 'cajon' || p.name.toLowerCase().includes('cajon')
        const isDoor = p.partType === 'puerta' || p.name.toLowerCase().includes('puerta')
        const drawerOffset = isDrawer ? (currentOffsets[p.id] ?? cab.drawerOpenOffset ?? 0) : 0
        const drawerSlideZ = drawerOffset / 1000

        // Dimensiones Three.js en metros
        const pw = p.length / 1000
        const ph = p.width / 1000
        const pt = p.thickness / 1000

        // Dimensiones en coordenadas de Blender (X: ancho/lateral, Y: profundidad, Z: altura vertical)
        let dimX = pw
        let dimY = pt
        let dimZ = ph

        if (isLateral) {
          dimX = pt
          dimY = ph
          dimZ = pw
        } else if (isFloorCeil) {
          dimX = pw
          dimY = ph
          dimZ = pt
        } else {
          // Puertas, cajones, trasera
          dimX = pw
          dimY = pt
          dimZ = ph
        }

        // Posición en coordenadas de Blender:
        // Three.js X -> Blender X
        // Three.js Z (hacia adelante +Z) -> Blender -Y (hacia la cámara en Y=-3.4)
        // Three.js Y (altura +Y) -> Blender +Z (altura vertical)
        const posX = cabX + p.position[0] / 1000
        const posY = -(cabZ + p.position[2] / 1000 + drawerSlideZ)
        const posZ = cabY + p.position[1] / 1000

        // Rotación de puertas al abrirse (en Three.js rotación Y -> en Blender rotación Z)
        let rotZ = 0
        if (p.rotation && p.rotation[1] !== 0) {
          rotZ = -p.rotation[1]
        }

        // Obtener color y propiedades del material asignado
        const mat = p.materialConfig || (p.materialId ? PBR_MATERIAL_PRESETS.find((m) => m.name === p.materialId) : null)
        const colorHex = mat?.color || p.color || '#d4a373'
        const roughness = mat?.roughness ?? 0.45
        const metalness = mat?.metalness ?? 0.05

        panelsData.push({
          id: p.id,
          name: p.name,
          partType: p.partType,
          dimX,
          dimY,
          dimZ,
          posX,
          posY,
          posZ,
          rotZ,
          isDrawer,
          isDoor,
          colorHex,
          roughness,
          metalness,
        })
      })
    })

    return `"""
=============================================================================
  KUBRION CAD -> BLENDER CYCLES PRODUCTION RENDER SCRIPT
  Generado automáticamente por KUBRION (https://kubrion.creativecr.es)
  Motor: Blender Cycles (Open Source) con Aceleración GPU y Denoising OIDN
=============================================================================
Cómo ejecutar:
  1. En terminal (Headless, ultra rápido):
     blender -b -P kubrion_cycles_render.py
  2. En la interfaz gráfica de Blender:
     Abrir Blender -> Pestaña Scripting -> Abrir este archivo -> Clic en "Run Script"
=============================================================================
"""

import bpy
import math
import mathutils

def hex_to_rgb(hex_str):
    hex_str = hex_str.lstrip('#')
    if len(hex_str) == 3:
        hex_str = ''.join([c*2 for c in hex_str])
    r = int(hex_str[0:2], 16) / 255.0
    g = int(hex_str[2:4], 16) / 255.0
    b = int(hex_str[4:6], 16) / 255.0
    # Conversión Gamma sRGB a Linear para Cycles
    def srgb_to_linear(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

print(">>> [KUBRION] Iniciando configuración de escena Cycles...")

# 1. Limpiar escena por defecto
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# 2. Configurar Motor Cycles
scene.render.engine = 'CYCLES'
cycles = scene.cycles

# Intentar activar aceleración por GPU (OptiX / CUDA)
try:
    cycles_prefs = bpy.context.preferences.addons['cycles'].preferences
    cycles_prefs.refresh_devices()
    # Buscar OptiX (RTX) o CUDA
    optix_devs = [d for d in cycles_prefs.devices if d.type == 'OPTIX']
    cuda_devs = [d for d in cycles_prefs.devices if d.type == 'CUDA']
    
    if optix_devs:
        cycles_prefs.compute_device_type = 'OPTIX'
        for d in optix_devs:
            d.use = True
        cycles.device = 'GPU'
        print(">>> [KUBRION] Activada aceleración NVIDIA OptiX (RT Cores).")
    elif cuda_devs:
        cycles_prefs.compute_device_type = 'CUDA'
        for d in cuda_devs:
            d.use = True
        cycles.device = 'GPU'
        print(">>> [KUBRION] Activada aceleración NVIDIA CUDA.")
    else:
        cycles.device = 'CPU'
        print(">>> [KUBRION] Usando CPU Multi-hilo para renderizado.")
except Exception as e:
    print(f">>> [KUBRION] Aviso al configurar dispositivos GPU: {e}")
    cycles.device = 'CPU'

# Muestreo y Calidad
cycles.samples = ${samples}
cycles.preview_samples = 32
cycles.max_bounces = 8
cycles.diffuse_bounces = 4
cycles.glossy_bounces = 4
cycles.transmission_bounces = 6
cycles.transparent_max_bounces = 8

# Denoising por IA
cycles.use_denoising = ${useDenoising ? 'True' : 'False'}
try:
    cycles.denoiser = 'OPENIMAGEDENOISE' # Intel OpenImageDenoise
    cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
except:
    pass

# Gestión de Color Fílmico
try:
    scene.view_settings.view_transform = 'AgX' # Blender 4.x estándar
except:
    scene.view_settings.view_transform = 'Filmic'
scene.view_settings.look = 'Medium High Contrast'
scene.view_settings.exposure = ${exposure - 1.0}

# Resolución de Salida
scene.render.resolution_x = ${resMap.w}
scene.render.resolution_y = ${resMap.h}
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.color_depth = '16'
scene.render.filepath = "//kubrion_render_${resolution}.png"

# Colección principal
col = scene.collection

# 2.5 Entorno de Iluminación Global de Mundo (World Studio Ambient)
world = scene.world
if not world:
    world = bpy.data.worlds.new("World_Studio")
    scene.world = world
world.use_nodes = True
w_nodes = world.node_tree.nodes
w_bg = w_nodes.get("Background")
if w_bg:
    if '${lightingPreset}' == 'commercial_white':
        w_bg.inputs['Color'].default_value = (0.96, 0.96, 0.98, 1.0)
        w_bg.inputs['Strength'].default_value = 1.0
    elif '${lightingPreset}' == 'dark_contrast':
        w_bg.inputs['Color'].default_value = (0.04, 0.05, 0.07, 1.0)
        w_bg.inputs['Strength'].default_value = 0.5
    elif '${lightingPreset}' == 'warm_workshop':
        w_bg.inputs['Color'].default_value = (0.92, 0.88, 0.83, 1.0)
        w_bg.inputs['Strength'].default_value = 0.9
    else: # studio_softbox
        w_bg.inputs['Color'].default_value = (0.90, 0.91, 0.93, 1.0)
        w_bg.inputs['Strength'].default_value = 1.0

# 3. Materiales Principled BSDF
materials_cache = {}

def get_or_create_material(color_hex, roughness, metalness, mat_name="Mat_Wood"):
    key = f"{color_hex}_{roughness}_{metalness}"
    if key in materials_cache:
        return materials_cache[key]
    
    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        rgba = hex_to_rgb(color_hex)
        bsdf.inputs['Base Color'].default_value = rgba
        bsdf.inputs['Roughness'].default_value = roughness
        bsdf.inputs['Metallic'].default_value = metalness
        
        # Micro-relieve sutil para veta de madera
        if metalness < 0.2:
            tex_noise = nodes.new('ShaderNodeTexNoise')
            tex_noise.inputs['Scale'].default_value = 45.0
            tex_noise.inputs['Detail'].default_value = 6.0
            tex_noise.inputs['Roughness'].default_value = 0.6
            
            bump = nodes.new('ShaderNodeBump')
            bump.inputs['Strength'].default_value = 0.03
            bump.inputs['Distance'].default_value = 0.005
            
            links.new(tex_noise.outputs['Fac'], bump.inputs['Height'])
            links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
            
            # Barniz superficial (Clearcoat)
            try:
                bsdf.inputs['Coat Weight'].default_value = 0.25
                bsdf.inputs['Coat Roughness'].default_value = 0.15
            except:
                pass
                
    materials_cache[key] = mat
    return mat

# Material de Guías Metálicas
mat_metal_guides = bpy.data.materials.new(name="Mat_Hardware_Guides")
mat_metal_guides.use_nodes = True
bsdf_guide = mat_metal_guides.node_tree.nodes.get("Principled BSDF")
if bsdf_guide:
    bsdf_guide.inputs['Base Color'].default_value = (0.75, 0.78, 0.82, 1.0)
    bsdf_guide.inputs['Metallic'].default_value = 0.95
    bsdf_guide.inputs['Roughness'].default_value = 0.18

# 4. Generación de Geometría de Paneles
panels_info = ${JSON.stringify(panelsData, null, 2)}

for p in panels_info:
    dim_x, dim_y, dim_z = p['dimX'], p['dimY'], p['dimZ']
    pos_x, pos_y, pos_z = p['posX'], p['posY'], p['posZ']
    
    # Crear malla de prisma cuadrangular
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = p['name']
    
    # Escalar a dimensiones reales del panel
    obj.dimensions = (dim_x, dim_y, dim_z)
    bpy.ops.object.transform_apply(scale=True)
    
    # Posicionar en coordenadas de Blender (X, Y, Z)
    obj.location = (pos_x, pos_y, pos_z)
    
    # Rotación en eje vertical Z (apertura de puertas)
    if p.get('rotZ', 0) != 0:
        obj.rotation_euler = (0, 0, p['rotZ'])
    
    # Biselado suave realista (1 mm) para atrapar reflejos en las aristas
    bevel = obj.modifiers.new(name="Bevel", type='BEVEL')
    bevel.width = 0.0012
    bevel.segments = 2
    bevel.limit_method = 'ANGLE'
    
    # Asignar material
    mat = get_or_create_material(p['colorHex'], p['roughness'], p['metalness'], f"Mat_{p['name']}")
    obj.data.materials.append(mat)
    
    # Si es cajón, generar la caja interior hueca con fondo visible
    if p.get('isDrawer'):
        box_depth = 0.46
        box_height = dim_z - 0.035
        box_width = dim_x - 0.032
        wall_t = 0.015
        bottom_t = 0.008
        
        # 1. Costado izquierdo
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        c_left = bpy.context.active_object
        c_left.name = f"{p['name']}_Costado_Izq"
        c_left.dimensions = (wall_t, box_depth, box_height)
        bpy.ops.object.transform_apply(scale=True)
        c_left.location = (pos_x - box_width/2 + wall_t/2, pos_y + box_depth/2, pos_z)
        c_left.data.materials.append(get_or_create_material("#c89666", 0.52, 0.0, "Mat_Box_Oak"))
        
        # 2. Costado derecho
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        c_right = bpy.context.active_object
        c_right.name = f"{p['name']}_Costado_Der"
        c_right.dimensions = (wall_t, box_depth, box_height)
        bpy.ops.object.transform_apply(scale=True)
        c_right.location = (pos_x + box_width/2 - wall_t/2, pos_y + box_depth/2, pos_z)
        c_right.data.materials.append(get_or_create_material("#c89666", 0.52, 0.0, "Mat_Box_Oak"))
        
        # 3. Trasera
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        c_back = bpy.context.active_object
        c_back.name = f"{p['name']}_Trasera"
        c_back.dimensions = (box_width - 2*wall_t, wall_t, box_height)
        bpy.ops.object.transform_apply(scale=True)
        c_back.location = (pos_x, pos_y + box_depth - wall_t/2, pos_z)
        c_back.data.materials.append(get_or_create_material("#b58252", 0.55, 0.0, "Mat_Box_Oak"))
        
        # 4. Fondo horizontal visible
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        c_floor = bpy.context.active_object
        c_floor.name = f"{p['name']}_Fondo_Gaveta"
        c_floor.dimensions = (box_width - 2*wall_t, box_depth - wall_t, bottom_t)
        bpy.ops.object.transform_apply(scale=True)
        c_floor.location = (pos_x, pos_y + box_depth/2, pos_z - box_height/2 + bottom_t/2)
        c_floor.data.materials.append(get_or_create_material("#9c6d3f", 0.58, 0.02, "Mat_Box_Floor"))
        
        # 5. Guías metálicas inferiores Hettich
        for gx in [-box_width/2 - 0.002, box_width/2 + 0.002]:
            bpy.ops.mesh.primitive_cube_add(size=1.0)
            c_guide = bpy.context.active_object
            c_guide.name = f"{p['name']}_Guia_Metal"
            c_guide.dimensions = (0.012, box_depth, 0.018)
            bpy.ops.object.transform_apply(scale=True)
            c_guide.location = (pos_x + gx, pos_y + box_depth/2, pos_z - box_height/2 - 0.007)
            c_guide.data.materials.append(mat_metal_guides)

# 5. Entorno y Ciclorama Curvado Infinito 360° (Studio Infinite Bowl)
${includeFloor ? `
# Creación paramétrica de Ciclorama Infinito Radial 360° sin esquinas ni costuras
r_flat = 16.0        # Radio del suelo plano continuo
r_curve = 4.5       # Radio de la curvatura suave
h_wall = 10.0       # Altura de la pared vertical
segments_curve = 16
segments_circle = 48

profile_rz = [
    (0.0, 0.0),
    (r_flat * 0.35, 0.0),
    (r_flat * 0.70, 0.0),
    (r_flat, 0.0),
]

for i in range(1, segments_curve + 1):
    ang = (math.pi / 2.0) * (i / segments_curve)
    rc = r_flat + r_curve * math.sin(ang)
    zc = r_curve * (1.0 - math.cos(ang))
    profile_rz.append((rc, zc))

# Pared vertical superior
profile_rz.append((r_flat + r_curve, h_wall))

num_prof = len(profile_rz)
cyc_verts = [(0.0, 0.0, 0.0)] # Vértice central 0
cyc_faces = []

for ring_idx in range(1, num_prof):
    r_ring, z_ring = profile_rz[ring_idx]
    for s in range(segments_circle):
        theta = (2.0 * math.pi * s) / segments_circle
        cyc_verts.append((r_ring * math.cos(theta), r_ring * math.sin(theta), z_ring))

# Tapa central (triángulos con vértice central)
for s in range(segments_circle):
    next_s = (s + 1) % segments_circle
    cyc_faces.append([0, 1 + next_s, 1 + s])

# Quads entre anillos (orientados hacia el interior del estudio)
for ring_idx in range(1, num_prof - 1):
    base_curr = 1 + (ring_idx - 1) * segments_circle
    base_next = 1 + ring_idx * segments_circle
    for s in range(segments_circle):
        next_s = (s + 1) % segments_circle
        v0 = base_curr + s
        v1 = base_next + s
        v2 = base_next + next_s
        v3 = base_curr + next_s
        cyc_faces.append([v0, v3, v2, v1])

cyc_mesh = bpy.data.meshes.new("Mesh_Studio_Cyclorama")
cyc_mesh.from_pydata(cyc_verts, [], cyc_faces)
cyc_mesh.update()

# Suavizado de normales para eliminar cualquier línea de faceta o arista dura
for poly in cyc_mesh.polygons:
    poly.use_smooth = True

floor = bpy.data.objects.new("Studio_Cyclorama_InfinityBowl", cyc_mesh)
bpy.context.collection.objects.link(floor)

# Material de Ciclorama Fotográfico de Estudio
floor_mat = bpy.data.materials.new(name="Mat_Studio_Cyclorama")
floor_mat.use_nodes = True
floor_bsdf = floor_mat.node_tree.nodes.get("Principled BSDF")
if floor_bsdf:
    if '${lightingPreset}' == 'commercial_white':
        floor_bsdf.inputs['Base Color'].default_value = (0.96, 0.96, 0.98, 1.0)
        floor_bsdf.inputs['Roughness'].default_value = 0.28
    elif '${lightingPreset}' == 'dark_contrast':
        floor_bsdf.inputs['Base Color'].default_value = (0.04, 0.05, 0.07, 1.0)
        floor_bsdf.inputs['Roughness'].default_value = 0.22
    elif '${lightingPreset}' == 'warm_workshop':
        floor_bsdf.inputs['Base Color'].default_value = (0.92, 0.88, 0.83, 1.0)
        floor_bsdf.inputs['Roughness'].default_value = 0.42
    else: # studio_softbox (predeterminado)
        floor_bsdf.inputs['Base Color'].default_value = (0.90, 0.91, 0.93, 1.0)
        floor_bsdf.inputs['Roughness'].default_value = 0.35
floor.data.materials.append(floor_mat)
` : ''}

# 6. Iluminación Profesional de 3 Puntos
# Key Light (Softbox principal a 45°)
bpy.ops.object.light_add(type='AREA', location=(3.5, -3.2, 3.8))
key_light = bpy.context.active_object
key_light.name = "Key_Softbox_45"
key_light.data.energy = 550.0
key_light.data.size = 1.6
key_light.data.size_y = 1.2
key_light.data.color = (1.0, 0.96, 0.92)
direction = mathutils.Vector((0, 0, 1.1)) - key_light.location
key_light.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

# Fill Light (Luz difusa de relleno)
bpy.ops.object.light_add(type='AREA', location=(-3.8, -2.5, 2.6))
fill_light = bpy.context.active_object
fill_light.name = "Fill_Softbox"
fill_light.data.energy = 220.0
fill_light.data.size = 2.0
fill_light.data.size_y = 2.0
fill_light.data.color = (0.92, 0.95, 1.0)

# Rim Light (Luz de contra / silueta)
bpy.ops.object.light_add(type='AREA', location=(0.0, 3.8, 3.5))
rim_light = bpy.context.active_object
rim_light.name = "Rim_Backlight"
rim_light.data.energy = 380.0
rim_light.data.size = 2.4
rim_light.data.size_y = 0.8
rim_light.data.color = (1.0, 1.0, 1.0)
direction = mathutils.Vector((0, 0, 1.1)) - rim_light.location
rim_light.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

# Ocultar la visibilidad directa del rectángulo en la cámara para que no aparezcan rectángulos blancos flotando
for light_obj in [key_light, fill_light, rim_light]:
    try:
        light_obj.visible_camera = False
    except:
        pass

# 7. Cámara Fotográfica Arquitectónica (50mm)
bpy.ops.object.camera_add(location=(2.2, -3.4, 1.8))
camera = bpy.context.active_object
camera.name = "Camera_Architectural"
camera.data.lens = 48.0 # Distorsión mínima
camera.data.sensor_width = 36.0 # Full Frame 35mm
scene.camera = camera

# Orientar cámara al centro del mueble (Z=1.1m)
direction = mathutils.Vector((0, 0, 1.1)) - camera.location
camera.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

print(">>> [KUBRION] Escena de Cycles configurada con éxito.")
print(f">>> [KUBRION] Resolución: {scene.render.resolution_x}x{scene.render.resolution_y} | Muestras: {cycles.samples}")
print(">>> [KUBRION] Renderizando imagen final a: " + scene.render.filepath)

# Ejecutar el render si se corre en modo headless (-b)
if bpy.app.background:
    bpy.ops.render.render(write_still=True)
    print(">>> [KUBRION] ¡Render Cycles completado exitosamente!")
`
  }

  /**
   * Descarga el script de Python y un archivo Léame en el equipo del usuario
   */
  public downloadCyclesPackage(
    cabinets: CadCabinet[],
    options: CyclesExportOptions
  ): void {
    const script = this.generateBlenderScript(cabinets, options)
    
    // Descargar kubrion_cycles_render.py
    const pyBlob = new Blob([script], { type: 'text/x-python;charset=utf-8' })
    const pyUrl = URL.createObjectURL(pyBlob)
    const pyLink = document.createElement('a')
    pyLink.href = pyUrl
    pyLink.download = 'kubrion_cycles_render.py'
    document.body.appendChild(pyLink)
    pyLink.click()
    document.body.removeChild(pyLink)
    URL.revokeObjectURL(pyUrl)

    // Descargar README explicativo
    const readmeContent = `=============================================================================
KUBRION CAD -> PAQUETE DE PRODUCCIÓN FOTORREALISTA BLENDER CYCLES
=============================================================================

Este paquete contiene la escena completa de tu diseño en KUBRION exportada 
para renderizado con el motor fotorrealista Cycles de Blender.

REQUISITOS:
- Blender 3.6 LTS, 4.0 o superior (Gratuito y Open Source en https://www.blender.org)

OPCIÓN 1: RENDER AUTOMÁTICO EN SEGUNDO PLANO (HEADLESS - RECOMENDADO)
Abre tu terminal en la carpeta donde descargaste el archivo y ejecuta:

  blender -b -P kubrion_cycles_render.py

Cycles detectará automáticamente tu tarjeta gráfica (NVIDIA RTX OptiX / CUDA),
generará la iluminación de estudio fotográfico con ciclorama infinito de 360°,
aplicará el denoiser por inteligencia artificial (Intel OIDN) y guardará la imagen
en alta resolución (1080p, 2K, 4K u 8K).

OPCIÓN 2: ABRIR EN INTERFAZ GRÁFICA DE BLENDER
1. Abre Blender.
2. Ve a la pestaña "Scripting" en la barra superior.
3. Haz clic en "Open" y selecciona "kubrion_cycles_render.py".
4. Haz clic en "Run Script" (icono de Play ▶).
5. Pulsa F12 para renderizar o la tecla 0 del teclado numérico para ver la cámara.
=============================================================================`

    const docBlob = new Blob([readmeContent], { type: 'text/plain;charset=utf-8' })
    const docUrl = URL.createObjectURL(docBlob)
    const docLink = document.createElement('a')
    docLink.href = docUrl
    docLink.download = 'LEAME_RENDER_CYCLES.txt'
    document.body.appendChild(docLink)
    docLink.click()
    document.body.removeChild(docLink)
    URL.revokeObjectURL(docUrl)
  }
}

export const cyclesBridge = new CyclesBridge()
