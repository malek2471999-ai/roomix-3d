// Preload script for Electron
// Uses contextBridge to selectively expose Node.js APIs to the renderer.
// Vite transforms the import syntax regardless of package.json "type" field.

import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer to use
// Node.js APIs with proper context isolation
contextBridge.exposeInMainWorld('electron', {
  // Secure API: get system info
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),

  // Secure API: select folder
  selectFolder: () => ipcRenderer.invoke('select-folder'),

  // Secure API: save file
  saveFile: () => ipcRenderer.invoke('save-file'),
});