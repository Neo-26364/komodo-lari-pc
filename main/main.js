// ============================================================
// main.js — proses utama Electron (Node.js).
// Tugas: membuat jendela, menyajikan file game, mengelola
// database SQLite, dan menjawab permintaan dari tampilan (IPC).
// ============================================================
const { app, BrowserWindow, ipcMain, protocol, net, dialog, Menu, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
const db = require('./db');

const DEV = process.argv.includes('--dev');

// Mode ringan untuk laptop kentang / driver GPU lama: npm run start:lite
if (process.argv.includes('--lite')) app.disableHardwareAcceleration();
const ROOT = path.join(__dirname, '..', 'renderer');
let win = null;

// Hanya boleh satu jendela game (mencegah dua proses menulis database bersamaan)
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// Protokol app:// agar ES Modules dapat dimuat dengan aman (file:// diblokir untuk modul)
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function createWindow() {
  const bounds = db.getSetting('window', { width: 1280, height: 800 });
  win = new BrowserWindow({
    width: bounds.width || 1280, height: bounds.height || 800,
    x: bounds.x, y: bounds.y,
    minWidth: 960, minHeight: 600,
    backgroundColor: '#0a120f',
    title: 'Komodo Lari',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // tampilan terpisah dari Node.js
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  Menu.setApplicationMenu(null);
  if (db.getSetting('fullscreen', false)) win.setFullScreen(true);
  win.once('ready-to-show', () => win.show());

  // F11 = layar penuh, F12 = DevTools (hanya mode --dev)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'F12' && DEV) { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  win.on('enter-full-screen', () => win.webContents.send('fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('fullscreen', false));

  // Tautan luar dibuka di browser biasa, bukan di jendela game
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) e.preventDefault(); });

  win.on('close', () => {
    if (!win.isFullScreen() && !win.isMaximized() && !win.isMinimized()) db.setSetting('window', win.getBounds());
    db.setSetting('fullscreen', win.isFullScreen());
    db.flush();
  });
  win.on('closed', () => { win = null; });

  win.loadURL('app://game/index.html');
  if (DEV) win.webContents.openDevTools({ mode: 'detach' });
}

// Bungkus setiap handler: kirim { ok, data } atau { ok:false, error }
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try { return { ok: true, data: await fn(...args) }; }
    catch (err) { return { ok: false, error: err.message || String(err) }; }
  });
}

function registerIpc() {
  handle('players:list', () => db.listPlayers());
  handle('players:create', name => db.createPlayer(name));
  handle('players:rename', (id, name) => db.renamePlayer(id, name));
  handle('players:remove', id => db.removePlayer(id));
  handle('players:reset', id => db.resetPlayer(id));
  handle('profile:load', id => db.loadProfile(id));
  handle('profile:save', (id, data) => db.saveProfile(id, data));
  handle('runs:record', (id, run) => db.recordRun(id, run));
  handle('runs:leaderboard', opts => db.leaderboard(opts || {}));
  handle('runs:stats', id => db.stats(id));
  handle('settings:get', () => db.getSettings());
  handle('settings:set', obj => db.setSettings(obj));
  handle('meta:get', key => db.getMeta(key));
  handle('meta:set', (key, value) => db.setMeta(key, value));
  handle('win:fullscreen', () => { if (win) win.setFullScreen(!win.isFullScreen()); return win ? win.isFullScreen() : false; });
  handle('win:isFullscreen', () => (win ? win.isFullScreen() : false));
  handle('app:quit', () => { app.quit(); });
  handle('app:version', () => app.getVersion());
  handle('db:path', () => db.filePath());
  handle('db:openFolder', () => shell.showItemInFolder(db.filePath()));
  handle('db:backup', async () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const r = await dialog.showSaveDialog(win, {
      title: 'Cadangkan data Komodo Lari',
      defaultPath: path.join(app.getPath('documents'), `komodo-lari-backup-${stamp}.sqlite`),
      filters: [{ name: 'Database SQLite', extensions: ['sqlite', 'db'] }],
    });
    if (r.canceled || !r.filePath) return null;
    db.backup(r.filePath);
    return r.filePath;
  });
}

app.whenReady().then(async () => {
  // Sajikan folder renderer lewat app://game/...
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    const full = path.normalize(path.join(ROOT, rel));
    if (!full.startsWith(ROOT)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(full).toString());
  });
  try {
    await db.init(app.getPath('userData'));
  } catch (err) {
    dialog.showErrorBox('Database gagal dibuka', String(err && err.message || err));
    app.quit(); return;
  }
  registerIpc();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { db.flush(); if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => db.flush());
