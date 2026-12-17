const fs = require('fs');
const path = require('path');

const target = path.join('dist', 'electron');
fs.mkdirSync(target, { recursive: true });
fs.copyFileSync(path.join('src', 'electron-main.js'), path.join(target, 'main.js'));
fs.copyFileSync(path.join('src', 'preload.js'), path.join(target, 'preload.js'));
console.log('Copied Electron main and preload scripts into dist/electron');
