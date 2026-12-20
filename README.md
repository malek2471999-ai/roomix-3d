# ROOMIX 3D

ROOMIX 3D is a local-first 3D room planner built with React, TypeScript, Vite, Three.js, React Three Fiber, Zustand, and IndexedDB. It runs as a web/PWA app and as a Windows desktop app (Electron).

## What works

- Real 3D room editor (orbit/pan/zoom, furniture placement, transform, materials, lighting, measurements).
- Project management with local persistence (IndexedDB + local storage).
- Import/export: PNG, GLB, JSON, measurements report.
- Scan/import workflow: media upload, local analysis, GLB import, manual room setup fallback (no fake photogrammetry claims).
- Windows desktop shell (Electron) and web/PWA mode.

## Windows distribution (production-ready packaging)

Build artifacts (from `npm run dist:win:nsis` / `npm run dist:win:msix`):
- `release/ROOMIX-3D-Setup-<version>-x64.exe` (NSIS installer)
- `release/ROOMIX-3D-<version>-x64.msix` (MSIX package)

### Production signing (required)

Production releases must be signed with a certificate issued by a **publicly trusted code-signing CA**. Never use self-signed certificates for production. Do not ask end users to install certificates, run PowerShell, or change Windows security settings.

CI signing uses GitHub Actions secrets (not committed):
- `WINDOWS_CODESIGN_PFX_BASE64` (base64 PFX)
- `WINDOWS_CODESIGN_PFX_PASSWORD`
- `WINDOWS_APPX_PUBLISHER` (exact publisher DN for MSIX identity / Partner Center)

Verification (CI/local):
```powershell
signtool verify /pa /all .\release\ROOMIX-3D-Setup-<version>-x64.exe
Get-AuthenticodeSignature .\release\*.exe | Format-List Status,SignerCertificate,TimeStamperCertificate
Get-AppxPackageSignature -PackagePath .\release\*.msix
```

See `docs/windows-distribution.md` for the full packaging/signing/WDAC notes.

## Development

```bash
npm ci
npm run dev            # Vite dev server (http://localhost:5174)
npm run typecheck
npm run build:web
npm run dist:win:nsis  # Windows NSIS installer
npm run dist:win:msix  # Windows MSIX package
```

## Android (existing)

```bash
cd android
.\gradlew.bat assembleDebug --no-daemon
```

## Notes

- Projects/media are stored locally on the device.
- Windows Smart App Control / WDAC can block unknown/untrusted installers based on reputation/signing policy. This project does not bypass Windows security; use properly signed, trusted distribution (Microsoft Store / trusted CA signed release).
