// Electron main process for ROOMIX 3D
// CommonJS require() for Electron compatibility (no "type": "module")

const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const http = require('http');
const os = require('os');
const crypto = require('crypto');
const path = require('path');

// Handle creating/removing shortcuts on Windows when installing/uninstalling the PWA
try {
  if (require('electron-squirrel-startup')) {
    app.quit();
  }
} catch (_) {
  // electron-squirrel-startup is optional; ignore when not installed.
}

// Set the application ID for Windows
app.setAppUserModelId('com.roomix3d.roomix3d');

const isDevelopment = !app.isPackaged && process.env.NODE_ENV !== 'production';

// Pairing sessions are held in memory only. A session is a bearer credential:
// the QR contains a random token, expires quickly, and requires desktop approval
// before any uploaded media is visible to the renderer.
const SESSION_TTL_MS = 10 * 60 * 1000;
const MAX_BODY_BYTES = 40 * 1024 * 1024;
const pairingSessions = new Map();
let pairingServer = null;

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'ROOMIX 3D',
    icon: path.join(app.getAppPath(), 'public', 'icon.ico'),
  });

  Menu.setApplicationMenu(null);

  if (isDevelopment) {
    mainWindow.loadURL('http://localhost:5174');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopPairingServer();
    app.quit();
  }
});

app.on('before-quit', () => stopPairingServer());

// ---------------------------------------------------------------------------
// Secure phone pairing
// ---------------------------------------------------------------------------

function getLanAddress() {
  const interfaces = os.networkInterfaces();
  for (const addresses of Object.values(interfaces)) {
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) return address.address;
    }
  }
  return '127.0.0.1';
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Upload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid upload payload.'));
      }
    });
    req.on('error', reject);
  });
}

function getSession(id, token) {
  const session = pairingSessions.get(id);
  if (!session || Date.now() > session.expiresAt) {
    if (session) pairingSessions.delete(id);
    return null;
  }
  if (token && token !== session.token) return null;
  return session;
}

function phonePage(session) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ROOMIX 3D — Phone Camera</title>
<style>
  :root { color-scheme: light; --accent:#2563eb; --ink:#172033; --muted:#64748b; --line:#dbe2ea; }
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; background:#f5f7fb; color:var(--ink); font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; }
  main { max-width:560px; margin:0 auto; padding:28px 18px calc(28px + env(safe-area-inset-bottom)); }
  .badge { display:inline-flex; align-items:center; gap:7px; padding:6px 11px; border-radius:999px; background:#e8efff; color:#1d4ed8; font-size:11px; font-weight:800; letter-spacing:.1em; }
  h1 { font-size:26px; margin:16px 0 6px; letter-spacing:-.02em; }
  p { color:var(--muted); margin:0 0 18px; }
  .card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:18px; box-shadow:0 8px 28px rgba(15,23,42,.06); margin-bottom:14px; }
  label { display:block; font-weight:700; font-size:13px; margin-bottom:9px; }
  input[type=file] { width:100%; padding:11px; border:1px dashed #94a3b8; border-radius:11px; background:#f8fafc; }
  button { width:100%; padding:13px 16px; border:0; border-radius:11px; background:var(--accent); color:#fff; font-size:15px; font-weight:700; margin-top:12px; }
  button:disabled { opacity:.5; }
  .status { margin-top:13px; padding:11px 13px; border-radius:10px; background:#f1f5f9; color:#475569; font-size:13px; }
  .ok { background:#ecfdf3; color:#166534; }
  .warn { background:#fff7ed; color:#9a3412; }
  code { font-size:12px; word-break:break-all; }
  .foot { font-size:12px; color:#94a3b8; text-align:center; margin-top:18px; }
</style>
</head>
<body>
<main>
  <div class="badge">● SECURE SESSION</div>
  <h1>Send room photos</h1>
  <p>This page is paired to your ROOMIX 3D desktop session. Photos stay on your local network until you approve them on the desktop.</p>
  <div class="card">
    <label for="photos">Choose photos from your camera</label>
    <input id="photos" type="file" accept="image/*" capture="environment" multiple>
    <button id="send" disabled>Send photos</button>
    <div id="message" class="status">Waiting for photos…</div>
  </div>
  <div class="card">
    <div class="label">Session</div>
    <code id="session">${session.id}</code>
    <div id="approval" class="status">Desktop has not approved this session yet.</div>
  </div>
  <div class="foot">ROOMIX 3D · one-time session · expires in 10 minutes</div>
</main>
<script>
(function () {
  var sessionId = '${session.id}';
  var token = '${session.token}';
  var input = document.getElementById('photos');
  var send = document.getElementById('send');
  var message = document.getElementById('message');
  var approval = document.getElementById('approval');
  document.getElementById('session').textContent = sessionId;

  input.addEventListener('change', function () { send.disabled = input.files.length === 0; });

  function poll() {
    fetch('/api/pair/' + sessionId + '/status?token=' + encodeURIComponent(token), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('Session unavailable')); })
      .then(function (s) {
        if (s.approved) {
          approval.className = 'status ok';
          approval.textContent = 'Approved by desktop. ' + s.count + ' photo(s) available in your project.';
        } else {
          approval.textContent = s.count + ' photo(s) waiting for desktop approval.';
        }
        if (s.expired) {
          approval.className = 'status warn';
          approval.textContent = 'This session has expired.';
          send.disabled = true;
        }
      })
      .catch(function () {
        approval.className = 'status warn';
        approval.textContent = 'Session unavailable. Reopen the QR code on the desktop.';
        send.disabled = true;
      });
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve({ name: file.name, mime: file.type || 'image/jpeg', size: file.size, dataUrl: reader.result }); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  send.addEventListener('click', function () {
    send.disabled = true;
    message.textContent = 'Reading photos…';
    Promise.all(Array.prototype.map.call(input.files, readFile))
      .then(function (files) {
        message.textContent = 'Uploading ' + files.length + ' photo(s)…';
        return fetch('/api/pair/' + sessionId + '/media?token=' + encodeURIComponent(token), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ files: files })
        });
      })
      .then(function (r) { return r.ok ? r.json() : r.text().then(function (t) { throw new Error(t); }); })
      .then(function (data) {
        message.className = 'status ok';
        message.textContent = data.count + ' photo(s) received on the desktop. Approve them there.';
        input.value = '';
        poll();
      })
      .catch(function (err) {
        message.className = 'status warn';
        message.textContent = 'Upload failed: ' + err.message;
        send.disabled = false;
      });
  });

  poll();
  setInterval(poll, 2500);
})();
</script>
</body>
</html>`;
}

function handlePairingRequest(req, res) {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const token = parsed.searchParams.get('token') || '';
  const pairMatch = parsed.pathname.match(/^\/pair\/([A-Z0-9]{6,12})$/);
  const apiMatch = parsed.pathname.match(/^\/api\/pair\/([A-Z0-9]{6,12})\/(status|media)$/);

  if (pairMatch && req.method === 'GET') {
    const session = getSession(pairMatch[1], token);
    if (!session) return sendJson(res, 410, { error: 'Session expired or invalid.' });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(phonePage(session));
  }

  if (apiMatch) {
    const session = getSession(apiMatch[1], token);
    if (!session) return sendJson(res, 410, { error: 'Session expired or invalid.' });

    if (apiMatch[2] === 'status' && req.method === 'GET') {
      return sendJson(res, 200, {
        count: session.pending.length,
        approved: session.approved,
        expiresAt: session.expiresAt,
        expired: Date.now() > session.expiresAt,
      });
    }

    if (apiMatch[2] === 'media' && req.method === 'POST') {
      return readJsonBody(req).then((body) => {
        const files = Array.isArray(body?.files) ? body.files : [];
        if (!files.length) return sendJson(res, 400, { error: 'No files received.' });
        if (session.pending.length + files.length > 12) return sendJson(res, 413, { error: 'Too many photos for one session.' });

        for (const file of files) {
          if (typeof file?.dataUrl !== 'string' || !/^data:image\/(png|jpeg|jpg|webp);base64,/.test(file.dataUrl)) {
            return sendJson(res, 400, { error: 'Only PNG, JPEG, and WebP photos are supported.' });
          }
          session.pending.push({
            name: String(file.name || 'phone-photo.jpg').slice(0, 120),
            mime: String(file.mime || 'image/jpeg').slice(0, 60),
            size: Number(file.size) || 0,
            dataUrl: file.dataUrl,
          });
        }
        return sendJson(res, 200, { ok: true, count: session.pending.length, approved: session.approved });
      }).catch((error) => sendJson(res, 400, { error: error.message }));
    }
  }

  sendJson(res, 404, { error: 'Not found.' });
}

async function ensurePairingServer() {
  if (pairingServer && pairingServer.listening) return;
  pairingServer = http.createServer(handlePairingRequest);
  await new Promise((resolve, reject) => {
    pairingServer.once('error', reject);
    pairingServer.listen(0, '0.0.0.0', resolve);
  });
  pairingServer.on('close', () => { pairingServer = null; });
}

function stopPairingServer() {
  pairingSessions.clear();
  if (pairingServer && pairingServer.listening) pairingServer.close();
}

async function startPairingSession() {
  await ensurePairingServer();
  const id = crypto.randomBytes(5).toString('hex').toUpperCase();
  const token = crypto.randomBytes(24).toString('hex');
  const port = pairingServer.address().port;
  const url = `http://${getLanAddress()}:${port}/pair/${id}?token=${token}`;
  const session = { id, token, url, pending: [], approved: false, expiresAt: Date.now() + SESSION_TTL_MS };
  pairingSessions.set(id, session);
  return { id, token, url, expiresAt: session.expiresAt };
}

function getPairingStatus(id, token) {
  const session = getSession(id, token);
  if (!session) return { count: 0, approved: false, expired: true };
  return { count: session.pending.length, approved: session.approved, expiresAt: session.expiresAt, expired: false };
}

function approvePairing(id, token) {
  const session = getSession(id, token);
  if (!session) throw new Error('This pairing session has expired.');
  session.approved = true;
  return session.pending.splice(0);
}

// ---------------------------------------------------------------------------
// IPC handlers exposed through the preload bridge
// ---------------------------------------------------------------------------

ipcMain.handle('get-system-info', () => ({
  platform: process.platform,
  version: process.version,
  nodeVersion: process.version,
}));

ipcMain.handle('select-folder', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return result.filePaths;
});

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

ipcMain.handle('window-minimize', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize();
});

ipcMain.handle('window-maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
});

ipcMain.handle('window-close', (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close();
});

ipcMain.handle('pairing-start', () => startPairingSession());
ipcMain.handle('pairing-status', (_event, id, token) => getPairingStatus(id, token));
ipcMain.handle('pairing-approve', (_event, id, token) => approvePairing(id, token));
ipcMain.handle('pairing-stop', (_event, id) => {
  if (id) pairingSessions.delete(id);
  if (pairingSessions.size === 0 && pairingServer && pairingServer.listening) pairingServer.close();
});
