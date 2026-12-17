// Preload script for Electron
// Uses contextBridge to selectively expose Node.js APIs to the renderer.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  saveFile: () => ipcRenderer.invoke('save-file'),

  minimizeWindow: () => ipcRenderer.invoke('window-minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window-maximize'),
  closeWindow: () => ipcRenderer.invoke('window-close'),

  startPairing: () => ipcRenderer.invoke('pairing-start'),
  getPairingStatus: (id, token) => ipcRenderer.invoke('pairing-status', id, token),
  approvePairing: (id, token) => ipcRenderer.invoke('pairing-approve', id, token),
  stopPairing: (id) => ipcRenderer.invoke('pairing-stop', id),
});
