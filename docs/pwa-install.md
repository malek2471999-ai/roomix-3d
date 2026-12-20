# ROOMIX 3D — Windows PWA distribution

## Why PWA

The previous Electron build was blocked by Smart App Control (SAC) because Windows was asked to execute new unsigned installer/application binaries with no trusted reputation. A PWA avoids that path: the user opens an HTTPS URL in an already-installed, trusted browser, and the browser creates the desktop app. No certificate import, no PowerShell, no local security-policy change, no self-signed signing.

A code rewrite cannot defeat an enforced Windows security policy. This design removes the need for an untrusted executable instead of bypassing policy. If a policy blocks Chrome or Edge themselves, that is an administrator decision and must be resolved by the Administrator, not by the app.

## Install (end user)

1. Open `https://malek2471999-ai.github.io/roomix-3d/` in Edge or Chrome.
2. Wait for the app to load once (the service worker must be installed).
3. Click **Install app** in the browser address bar or the **Install app** button in ROOMIX 3D.
4. Launch ROOMIX 3D from the Start menu, taskbar or desktop shortcut.

## Offline and local data

- The service worker precaches the exact built asset list from `dist/sw-precache.json`.
- After the first load, the app opens without a network connection.
- Projects and imported media are stored locally in IndexedDB (`keyval-store`) and localStorage.
- Uninstalling the PWA from the browser does not delete project data by default; browser site data removal would.

## Update

- Each build produces a new `sw-precache.json` version and injects that version into `sw.js`, so the browser reliably detects the new worker. Deploying to GitHub Pages installs it in the background.
- When a new version is ready while the app is open, ROOMIX 3D shows **Update available**. Click it to activate the update.
- If the app is closed, the browser updates it on the next launch.

## Uninstall

- Chrome: `chrome://apps` → right-click ROOMIX 3D → **Remove from Chrome**, or browser Settings → Apps.
- Edge: `edge://apps` → right-click ROOMIX 3D → **Uninstall**, or Settings → Apps → installed apps.

## CI / release

`.github/workflows/deploy-pwa.yml` runs on `main` and on `v*.*.*` tags:

- `npm ci`
- `npm run build` (TypeScript, Vite, PWA output validation)
- upload `dist/` as a GitHub Pages artifact
- deploy to GitHub Pages

No signing material or secrets are required for the PWA path.
