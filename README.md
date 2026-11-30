<div align="center">

  <img src="public/logo.png" alt="KUBRION Logo" width="120"/>

  # KUBRION

  **Plataforma CAD paramétrica multidisciplinaria — web y escritorio.** <br>
  *FreeCAD-class parametric modeling + industrial furniture & CNC engine.*

  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)
  [![Tauri](https://img.shields.io/badge/Desktop-Tauri_2-24C8D8?style=for-the-badge)](https://tauri.app)
  [![Contributions Welcome](https://img.shields.io/badge/Contributions-Welcome-brightgreen.svg?style=for-the-badge)](CONTRIBUTING.md)

  <br>

</div>

KUBRION es una suite CAD paramétrica que corre en el navegador (React + WebGL) y como aplicación de escritorio (Tauri 2). No es una sola herramienta — reúne **13 bancos de trabajo especializados** bajo un mismo modelo paramétrico y un mismo formato de documento.

## Bancos de trabajo

| Módulo | Qué hace |
|---|---|
| **PartDesign** | Sólidos paramétricos con historial de operaciones |
| **Sketcher** | Croquis 2D con constraints geométricos y dimensionales |
| **Part** | Primitivas y operaciones booleanas CSG |
| **Assembly** | Ensamblajes multi-componente |
| **TechDraw** | Planos técnicos acotados a partir del modelo |
| **Cabinet & Panelizer** | Mueblería paramétrica + optimización de corte en tableros (nesting MaxRects, saw kerf, dirección de veta, export `.xlsx`/DXF) |
| **Spreadsheet** | Hojas de cálculo que alimentan parámetros del modelo |
| **Draft** | Dibujo 2D/3D rápido |
| **CAM / Path** | Trayectorias de mecanizado CNC |
| **Mesh** | Mallas poligonales |
| **Surface** | Superficies de forma libre |
| **FEM** | Análisis estructural por elementos finitos |
| **Render** | Estudio PBR (three-gpu-pathtracer + Blender Cycles) |

## Desarrollo

Requiere Node.js 20+ y Rust (para la app de escritorio).

```bash
npm install
npm run dev          # dev server en http://localhost:5173
npm run build        # build de producción a dist/
npm run tauri:dev    # app de escritorio en modo dev
npm run tauri:build  # instalador nativo (NSIS / MSI)
```

Deploy web: publica `dist/` en cualquier host estático (Netlify, GitHub Pages, S3…).

## Stack

- **React + TypeScript + Vite** — UI y SPA
- **React Three Fiber** — viewport 3D
- **Zustand** — estado con undo/redo
- **Tauri 2** — shell de escritorio multiplataforma
- **MaxRects** — algoritmo de nesting para el motor de corte

## Créditos y atribución

- El banco de trabajo **Cabinet & Panelizer** está construido sobre [Panelizer](https://github.com/pelletier197/panelizer) de Sunny Pelletier (MIT) — diseño de muebles y optimización de corte en el navegador.
- Arquitectura de bancos de trabajo inspirada en [FreeCAD](https://www.freecad.org/).

## Licencia

MIT — ver [LICENSE](LICENSE). Incluye el aviso de copyright del proyecto Panelizer del que deriva el módulo de mueblería.
