# ROOMIX 3D

ROOMIX 3D is a local-first 3D room planner built with React, TypeScript, Vite, Three.js / React Three Fiber, Zustand and IndexedDB.

**Windows distribution is now a PWA.** There is no Electron app, no installer `.exe`, no MSIX/NSIS package, no self-signed certificate, no certificate import and no PowerShell step for users.

## Install on Windows

1. Open the HTTPS app URL in **Microsoft Edge** or **Google Chrome**.
2. Use the browser's **Install app** control (or the **Install app** button shown in ROOMIX 3D).
3. ROOMIX 3D opens as a standalone desktop window with its own taskbar icon and start-menu entry.

HTTPS hosting is provided by GitHub Pages after the deployment workflow runs. The browser handles trust and updates; users never install a certificate.

## Features

- Real-time 3D room editor (orbit / pan / zoom, walls, floor, lighting, grid, measurements).
- Furniture catalog with placement, transform, recolor, duplicate and delete.
- Local projects with autosave / save / restore and import / export (JSON, PNG, GLB, report).
- Scan / import workflow: local media inspection, camera capture, manual room setup and GLB import.
- Desktop studio shell in standalone PWA mode; mobile shell on small screens.
- Offline startup after the first successful load (service worker precache).
- All project data stays in IndexedDB / local storage on the device.

## Development

```bash
npm ci
npm run dev        # http://127.0.0.1:5174
npm run typecheck
npm run build      # type check + production build + PWA output check
npm run preview    # http://127.0.0.1:4173
```

The production output is in `dist/`. `npm run build` fails if the manifest, icons, service worker or precache manifest are missing or invalid.

## Deployment

Pushing to `main` (or a `v*.*.*` tag) runs `.github/workflows/deploy-pwa.yml`, builds the PWA and deploys it to GitHub Pages. See `docs/pwa-install.md` for install, update, offline, uninstall and Windows security notes.

## Windows security note

This machine has Smart App Control (SAC) enforced. SAC blocked the previous unsigned Electron installers. A PWA runs inside the already-trusted browser and does not ask Windows to execute a new unsigned `.exe`, so the user is not asked to weaken SmartScreen, WDAC or any other Windows protection. If a security policy blocks the browser itself, no application code can override it.
