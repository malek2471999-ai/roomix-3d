# ROOMIX 3D — Mobile Premium

ROOMIX 3D is a local-first, mobile-first 3D room planner built with React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Zustand, and IndexedDB. It runs as an installable PWA and as an Android app via Capacitor.

## Features

- **Premium mobile shell:** off-white / warm gray / charcoal palette, one restrained accent, safe-area support, portrait and landscape layouts, bottom navigation, and short first-run onboarding.
- **Home:** large **Create New Room**, recent projects with thumbnails/status, **Scan My Room**, **Import Photos**, and **Create Manually** entry points.
- **Real 3D editor:** Three.js/R3F room with one-finger orbit, two-finger zoom, pan, touch furniture selection/drag, rotate, resize, recolor, duplicate, delete, measurements on selection, wall visibility toggle, grid, and day/night lighting.
- **Bottom toolbar:** Furniture, Walls, Floor, Lighting, Measure, and Export sheets that are usable on small screens.
- **Furniture library:** Bedroom, Living Room, Kitchen, Office, Bathroom, and Decorations filters, search, favorites, thumbnails, dimensions, and one-tap add.
- **Professional interactions:** undo/redo, autosave, local save, restore last project, custom confirmations, toasts, loading states, and empty states.
- **Scan / upload workflow (honest):** camera capture where supported, multiple photo/video import, capture guidance, local media inspection progress, manual room setup fallback, and reconstructed `.glb/.gltf` import. No fake photogrammetry results are generated.
- **PWA:** installable manifest, SVG + PNG icons, standalone display, offline core screens via Service Worker, and local data in IndexedDB.
- **Android:** Capacitor project included; Debug APK published on the GitHub Releases page.
- **Exports:** PNG screenshot, GLB export, JSON project export, and measurements report (.txt).

## Tech Stack

- React + TypeScript + Vite 5
- Tailwind CSS 4
- Three.js + @react-three/fiber + @react-three/drei
- Zustand (state, history, favorites, onboarding)
- IndexedDB via `idb-keyval` (local persistence)
- Capacitor + PWA Service Worker

## Getting Started

```bash
npm install
npm run dev
```

Then open the local URL shown by Vite (for example `http://127.0.0.1:5173`). On Android Chrome, use the browser menu → **Install app**. On iPhone Safari, use **Share → Add to Home Screen**.

## Build

```bash
npm run build
npm run preview
```

The production build emits `sw-precache.json` with the exact hashed asset list used by `public/sw.js` for offline startup.

## Android APK

Set `JAVA_HOME` and `ANDROID_HOME`, then:

```bash
cd android
.\gradlew.bat assembleDebug --no-daemon
```

The signed/debug output appears under `android/app/build/outputs/apk/debug/`.

## Notes

- Projects and imported media are stored locally on your device; no account or cloud service is required.
- Automatic photogrammetry / Gaussian splatting is an integration point. This version performs real local media inspection and supports importing a reconstructed GLB model, with manual setup as a fully functional fallback.

## Windows Desktop App
ROOMIX 3D can also be installed as a native Windows desktop application.

### Installation
1. Ensure [Node.js](https://nodejs.org/) (v20+) is installed
2. Install dependencies: `npm install`
3. Build and create the Windows installer: `npm run electron:build`
4. The NSIS installer will be generated in the `release/` folder as `ROOMIX 3D Setup.exe`

### Manual Installation from Release
Pre-built Windows installers are available on the [GitHub Releases](https://github.com/malek2471999-ai/roomix-3d/releases) page.

### Using the App
- The app functions as a Progressive Web App (PWA) when run in a browser, with the original mobile-first layout
- In Electron (or on wide screens), the integrated desktop studio UI is used: native-style titlebar, workspace navigation, toolbar, and an editor inspector for objects, transforms, materials, and quick-add
- All features (3D editor, furniture library, AI Designer, project management, import/export) remain available
- Phone camera connection: use **Connect Phone** in Scan Studio to start a session, then open the shared session URL on your phone and approve the pairing. Both devices must be on the same network.

### Development
- `npm run dev` — starts the Vite development server at `http://localhost:5174`
- `npm run electron:dev` — starts Electron in development mode
- `npm run typecheck` — runs the TypeScript project check without bundling
- `npm run build` — type-checks and builds the production web assets
- `npm run electron:build` — builds the React app, copies Electron entry files, and creates the Windows NSIS installer
