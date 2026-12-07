// ============================================================
// preload.js — jembatan aman antara tampilan (renderer) dan Node.js.
// Tampilan TIDAK punya akses langsung ke Node/fs; ia hanya bisa
// memanggil fungsi yang diekspos di window.api di bawah ini.
// ============================================================
const { contextBridge, ipcRenderer } = require('electron');

async function call(channel, ...args) {
  const r = await ipcRenderer.invoke(channel, ...args);
  if (!r || !r.ok) throw new Error(r ? r.error : 'Gagal memanggil ' + channel);
  return r.data;
}

contextBridge.exposeInMainWorld('api', {
  isDesktop: true,
  platform: process.platform,
  players: {
    list: () => call('players:list'),
    create: name => call('players:create', name),
    rename: (id, name) => call('players:rename', id, name),
    remove: id => call('players:remove', id),
    reset: id => call('players:reset', id),
  },
  profile: {
    load: id => call('profile:load', id),
    save: (id, data) => call('profile:save', id, data),
  },
  runs: {
    record: (id, run) => call('runs:record', id, run),
    leaderboard: opts => call('runs:leaderboard', opts),
    stats: id => call('runs:stats', id),
  },
  settings: {
    get: () => call('settings:get'),
    set: obj => call('settings:set', obj),
  },
  meta: {
    get: key => call('meta:get', key),
    set: (key, value) => call('meta:set', key, value),
  },
  app: {
    toggleFullscreen: () => call('win:fullscreen'),
    isFullscreen: () => call('win:isFullscreen'),
    quit: () => call('app:quit'),
    backup: () => call('db:backup'),
    openDataFolder: () => call('db:openFolder'),
    dbPath: () => call('db:path'),
    version: () => call('app:version'),
  },
});
