// NOTE: We intentionally do NOT use `contextBridge` here.
// This project runs the renderer with `contextIsolation: false` so we can
// override `window.localStorage` without changing your React code.
// Using contextBridge in that mode would throw and can lead to a blank window.
const { ipcRenderer } = require('electron');

/**
 * We emulate the synchronous browser localStorage API on top of SQLite,
 * because your current React code uses localStorage everywhere.
 *
 * Under the hood this uses ipcRenderer.sendSync(...) to keep it sync.
 * (This is OK for small KV operations like this.)
 */
function makeSQLiteLocalStorage() {
  const api = {
    getItem: (key) => ipcRenderer.sendSync('storage-get', String(key)),
    setItem: (key, value) => ipcRenderer.sendSync('storage-set', String(key), String(value)),
    removeItem: (key) => ipcRenderer.sendSync('storage-remove', String(key)),
    clear: () => ipcRenderer.sendSync('storage-clear'),
    key: (index) => ipcRenderer.sendSync('storage-key', Number(index)),
  };

  const storage = {};

  Object.defineProperty(storage, 'length', {
    get() {
      return ipcRenderer.sendSync('storage-length');
    }
  });

  storage.getItem = api.getItem;
  storage.setItem = api.setItem;
  storage.removeItem = api.removeItem;
  storage.clear = api.clear;
  storage.key = api.key;

  return storage;
}

try {
  // Replace window.localStorage with our SQLite-backed storage
  const sqliteStorage = makeSQLiteLocalStorage();
  Object.defineProperty(window, 'localStorage', {
    value: sqliteStorage,
    configurable: false,
    writable: false
  });
} catch (e) {
  // If anything goes wrong, fall back to normal localStorage.
  console.error('Failed to override localStorage, using default:', e);
}

// Optional: expose tiny helper API without contextBridge.
// (Because contextIsolation is false in this app.)
try {
  window.electronAPI = {
    appVersion: () => ipcRenderer.sendSync('app-version'),
    dbPath: () => ipcRenderer.sendSync('db-path')
  };
} catch (e) {
  // ignore
}

// Printing + save dialog helpers (Electron desktop only)
try {
  window.vbPrint = {
    // Show system print dialog for a rendered HTML body.
    print: (payload) => ipcRenderer.invoke('print:dialog', payload),
  };

  window.vbFile = {
    // Save bytes to disk with a Save As dialog (used for PDF/ZIP exports)
    saveBytes: (fileName, bytes) => ipcRenderer.invoke('file:save-bytes', { fileName, bytes }),
    // Upload a match sheet (image/pdf)
    uploadMatchSheet: () => ipcRenderer.invoke('file:upload-match-sheet'),
    // Open a file path with system default app
    openPath: (path) => ipcRenderer.invoke('file:open-path', path),
  };
} catch (e) {
  // ignore
}
