// Preload script for Electron
// This script is evaluated before the renderer DOM is created.
// It allows us to use Node.js APIs securely in the renderer process.

window.addEventListener('DOMContentLoaded', () => {
  const replace = (selector) => {
    let element = document.querySelector(selector);
    if (element) {
      element.innerText = window.ipcRenderer.sendSync(selector);
    }
  };

  // Expose protected methods that allow the renderer to use
  // Node.js APIs, but only call approved functions
  window.ipcRenderer = require('electron').ipcRenderer;

  // Example: allow reading a file (would need proper security review)
  // window.readFile = (path) => window.ipcRenderer.sendSync('read-file', path);
});