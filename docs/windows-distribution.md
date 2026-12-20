## Windows distribution (production)

### Supported deliverables
- **MSIX** (`release/ROOMIX-3D-<version>-x64.msix`): Windows-native package format. Best for managed/Store distribution. MSIX packages must be signed; for broad trust outside managed environments, use a certificate from a publicly trusted CA or Microsoft Store signing. 
- **NSIS installer** (`release/ROOMIX-3D-Setup-<version>-x64.exe`): classic desktop installer (user-selectable install dir, shortcuts, uninstall).

### Production signing (required for normal install trust)
Do **not** use self-signed certificates for production/release.

1. Obtain a code signing certificate from a publicly trusted CA (OV/EV as appropriate).
2. Store credentials as GitHub Actions secrets (never commit PFX/password):
   - `WINDOWS_CODESIGN_PFX_BASE64` — base64-encoded PFX
   - `WINDOWS_CODESIGN_PFX_PASSWORD` — PFX password
   - `WINDOWS_APPX_PUBLISHER` — exact publisher DN matching the cert / Partner Center identity (for MSIX)
3. CI passes these to electron-builder (`CSC_LINK` / `CSC_KEY_PASSWORD`) and signs artifacts.
4. Verify after build:
   - `signtool verify /pa /all "release\ROOMIX-3D-Setup-<version>-x64.exe"`
   - `Get-AuthenticodeSignature .\release\*.exe | Format-List Status,SignerCertificate,TimeStamperCertificate`
   - `Get-AppxPackageSignature -PackagePath .\release\*.msix` (for MSIX)

### WDAC / Smart App Control note (this PC)
This machine currently has **Smart App Control (SAC) enforced** (`VerifiedAndReputablePolicyState=1`, active policy `{0283AC0F-FFF1-49AE-ADA1-8A933130CAD6}` / `VerifiedAndReputableDesktop`, no Option 17 supplemental allowed). SAC blocks installers that do not meet Microsoft’s trust/reputation requirements. A self-signed/dev cert cannot satisfy this. Public CA Authenticode may improve trust but **does not guarantee SAC admission** for an unknown app; Microsoft Store signing / established reputation is the reliable path. On a SAC-enforced personal PC, the only supported end-user remediation is turning SAC off in Windows Security (one-way). Do **not** modify WDAC policies, registry, or boot settings to bypass protection.

### Local build (developer machine)
```powershell
npm ci
npm run dist:win:nsis   # NSIS
npm run dist:win:msix   # MSIX (requires matching publisher/cert for install)
```
Artifacts are written to `release/`.
