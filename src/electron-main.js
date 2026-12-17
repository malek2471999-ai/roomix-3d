const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// Handle creating/removing shortcuts on Windows when installing/uninstalling the PWA
// https://github.com/nodejs/node/issues/353218
if (require('electron-squirrel-startup')) {
  app.quit();
}

// Set up secure contextBridge for renderer preload
// Will be used in the preload script to expose selective APIs

// Initialize app configuration
const createWindow = () => {
  // Determine the correct renderer path based on environment
  const isDev = process.env.NODE_ENV !== 'production';
  const htmlPath = isDev
    ? 'index.html'
    : path.join(app.getAppPath(), 'dist', 'index.html');

  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      // Preload script for selective Node.js API access
      preload: path.join(__dirname, 'preload.js'),
      // Enable Node.js integration in the renderer (with contextIsolation)
      contextIsolation: true,
      // Disable nodeIntegration for security
      nodeIntegration: false,
    },
    // Remove the menubar for a cleaner UI
    menuBarVisible: false,
    // Set the application ID for Windows
    title: 'ROOMIX 3D',
    icon: path.join(__dirname, 'public', 'icon.svg'),
  });

  // Load the index.html of the app.
  mainWindow.loadFile(htmlPath);

  // Open the DevTools in development mode (remove for production)
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
};

// When app is ready, create the window
app.whenReady().then(() => {
  createWindow();

  // On macOS, re-create a window if the app is activated without active windows
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for renderer process communication
// Using contextBridge in preload to expose only approved APIs

ipcMain.handle('get-system-info', () => {
  return {
    platform: process.platform,
    version: process.version,
    nodeVersion: process.version,
  };
});

// Folder selection dialog
ipcMain.handle('select-folder', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
  });
  return result.filePaths;
});

// File save dialog
ipcMain.handle('save-file', async () => {
  const { dialog, fs } = require('electron');
  const result = await dialog.showSaveDialog({
    defaultPath: 'roomix-scanned-room',
    filters: [
      { name: 'JSON', extensions: ['json'] },
      { name: 'PNG', extensions: ['png'] },
    ],
  });
  if (result.canceled) return null;
  return result.filePath;
});

// Export for potential renderer usage (via contextBridge only)
module.exports = { app, BrowserWindow, ipcMain };