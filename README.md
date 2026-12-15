# Roomix 3D

Roomix 3D is a local-first 3D room planning web app built with React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Zustand, and IndexedDB.

## Features

- **Project management (local):** create, rename, duplicate, delete, save, and reopen room projects in the browser (IndexedDB).
- **3D room editor:** real-time 3D room with adjustable width/length/height, orbit camera, first-person walk mode (WASD + drag look), grid and measurement overlay.
- **Furniture system:** 3D furniture items (sofa, beds, tables, desk, storage, lamps, doors/windows, decor). Add, move (drag), rotate, scale, recolor, duplicate, delete.
- **Materials & lighting:** wall colors, floor materials (oak/light oak/walnut/tile/marble/carpet/concrete), day/night lighting.
- **Design styles:** Original, Modern, Minimalist, Industrial, Luxury, Scandinavian (applies room/furniture styling).
- **Scan / upload workflow (honest):** upload photos/video, media validation and analysis status, manual room setup fallback, and import of reconstructed `.glb/.gltf` models.  
  *Note:* automatic photogrammetry/Gaussian-splat reconstruction is not connected to a cloud service in this local MVP; no fake reconstruction results are generated.
- **Exports:** PNG screenshot, GLB export, JSON project export, measurements report (.txt).

## Tech Stack

- React + TypeScript + Vite
- Tailwind CSS
- Three.js + @react-three/fiber + @react-three/drei
- Zustand (state)
- IndexedDB via `idb-keyval` (local persistence)

## Getting Started

```bash
npm install
npm run dev
```

Then open the local URL shown by Vite (e.g. `http://127.0.0.1:5173`).

## Build

```bash
npm run build
npm run preview
```

## Notes

- Projects/media are stored locally in your browser.
- For best results, use manual dimensions or import a reconstructed GLB model.
