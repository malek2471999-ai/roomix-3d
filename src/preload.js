// Preload script for Electron
// This script is evaluated before the renderer DOM is created.
// It uses contextBridge to selectively expose Node.js APIs to the renderer.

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