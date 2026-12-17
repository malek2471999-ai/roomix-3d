// Electon main process for ROOMIX 3D
// Uses CommonJS require() for Electron compatibility with process.env.NODE_ENV

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Handle creating/removing shortcuts on Windows when installing/uninstalling the PWA
// https://github.com/nodejs/node/issues/353218
if (require('electron-squirrel-startup')) {
  app.quit();
}

// Set the application ID for Windows
app.setAppUserModelId('com.roomix3d.roomix3d');

// Determine environment: Electron sets NODE_ENV based on build mode
const isDevelopment = process.env.NODE_ENV !== 'production';

// Configure the correct renderer path based on environment
// In production: app.getAppPath() points to the installed app directory
// In development: load from the Vite dev server
const getHtmlPath = () => {
  if (isDevelopment) {
    // Development: load from Vite dev server at http://localhost:5174
    return 'index.html';
  }
  // Production: load from the packaged app's dist folder
  return path.join(app.getAppPath(), 'dist', 'index.html');
};

// Create the browser window.
const createWindow = () => {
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
  mainWindow.loadHTML(
    await fetch(getHtmlPath()).then((r) => r.text()),
    { baseURL: isDevelopment ? 'http://localhost:5174' : undefined }
  );

  // Open the DevTools in development mode (remove for production)
  if (isDevelopment) {
    mainWindow.webContents.openDevTools();
  }

  // Emitted when the window is closed.
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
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

// Get system info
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
  const { dialog } = require('electron');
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