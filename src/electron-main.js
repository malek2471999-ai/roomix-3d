const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Handle creating/removing shortcuts on Windows when installing/uninstalling the PWA
// https://github.com/nodejs/node/issues/353218
if (require('electron-squirrel-startup')) {
  app.quit();
}

// Initialize app configuration
const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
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
    icon: path.join(__dirname, 'public/icon.svg'),
  });

  // Load the index.html of the app.
  mainWindow.loadFile('index.html');

  // Open the DevTools in development mode (remove for production)
  // mainWindow.webContents.openDevTools();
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
ipcMain.handle('get-system-info', () => {
  return {
    platform: process.platform,
    version: process.version,
    nodeVersion: process.version,
  };
});

ipcMain.handle('select-folder', async (event, ...) => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory'],
  });
  return result.filePaths;
});

ipcMain.handle('save-file', async (event, ...) => {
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

// Export for use in the renderer
module.exports = { app, BrowserWindow, ipcMain };