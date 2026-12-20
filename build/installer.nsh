; ROOMIX 3D NSIS include
; Keep install user-friendly and do not remove user data on uninstall.

!macro customInstall
  ; Ensure per-user install context is clear in registry metadata
!macroend

!macro customUnInstall
  ; Do not delete AppData (projects/media are local user data).
!macroend
