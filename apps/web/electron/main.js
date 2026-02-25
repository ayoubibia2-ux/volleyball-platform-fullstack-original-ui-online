import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import { createRequire } from 'module';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const require = createRequire(import.meta.url);
const { KVDatabase } = require('./db.cjs');

let mainWindow = null;

// Choose DB location. For now we store per-Windows-user in Electron's userData folder.
// If you want ONE DB shared across multiple Windows accounts, we can switch this to a shared path.
const dbFilePath = path.join(app.getPath('userData'), 'volleyball.sqlite');
const kv = new KVDatabase(dbFilePath);

// Try to read the bundled (Vite/Tailwind) CSS so print windows render correctly offline.
function readBundledCssText() {
  try {
    if (process.env.VITE_DEV_SERVER_URL) {
      // Dev mode: styling is served by Vite; we don't need to inject.
      return '';
    }
    const assetsDir = path.join(app.getAppPath(), 'dist', 'assets');
    const files = fs.readdirSync(assetsDir);
    const cssFile = files.find((f) => f.endsWith('.css'));
    if (!cssFile) return '';
    return fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
  } catch {
    return '';
  }
}

async function createHiddenPrintWindow(bodyHtml, options = {}) {
  const { title = 'Print', orientation = 'portrait', withColor = true, themeColor = '#3d2c8d', secondaryThemeColor = '#0d1e8c' } = options;

  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: false,
      sandbox: false,
      nativeWindowOpen: true,
    }
  });

  const html = `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          :root {
            --theme-color: ${themeColor};
            --secondary-theme-color: ${secondaryThemeColor};
          }
          .bg-theme { background-color: var(--theme-color) !important; }
          .text-theme { color: var(--theme-color) !important; }
          .border-theme { border-color: var(--theme-color) !important; }
          .bg-secondary-theme { background-color: var(--secondary-theme-color) !important; }
          .border-secondary-theme { border-color: var(--secondary-theme-color) !important; }
          @media print {
            body {
              -webkit-print-color-adjust: ${withColor ? 'exact' : 'economy'};
              print-color-adjust: ${withColor ? 'exact' : 'economy'};
              font-size: 12pt;
            }
            @page { size: A4 ${orientation}; margin: 6mm; }
            html, body { margin: 0; padding: 0; height: 100%; }
            .printable-card { page-break-inside: avoid; }
            .break-inside-avoid { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body class="bg-white text-black">${bodyHtml}</body>
    </html>`;

  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));

  // Inject bundled CSS so Tailwind classes work offline.
  const cssText = readBundledCssText();
  if (cssText) {
    try { await win.webContents.insertCSS(cssText); } catch { /* ignore */ }
  }

  // Give images/fonts a tiny moment
  await new Promise((r) => setTimeout(r, 250));
  return win;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    webPreferences: {
      contextIsolation: false,
      nodeIntegration: false,
      sandbox: false,
      // IMPORTANT for window.open-based printing flows (your app uses window.open
      // + document.write + ReactDOM to render printable content).
      // With nativeWindowOpen enabled, window.open returns a real Window object.
      nativeWindowOpen: true,
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  // Allow popups/windows opened via window.open (used for printing).
  // We also ensure the popup has similar safe webPreferences.
  mainWindow.webContents.setWindowOpenHandler(() => {
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 1200,
        height: 800,
        webPreferences: {
          contextIsolation: false,
          nodeIntegration: false,
          sandbox: false,
          nativeWindowOpen: true
        }
      }
    };
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;

  if (devUrl) {
    mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    // When packaged: renderer is built into app.asar/dist
    const indexHtml = path.join(app.getAppPath(), 'dist', 'index.html');
    mainWindow.loadFile(indexHtml);
  }
}

// --- IPC (sync) to emulate localStorage on SQLite ---
ipcMain.on('storage-get', (event, key) => {
  event.returnValue = kv.get(key);
});

ipcMain.on('storage-set', (event, key, value) => {
  kv.set(key, value);
  event.returnValue = true;
});

ipcMain.on('storage-remove', (event, key) => {
  kv.remove(key);
  event.returnValue = true;
});

ipcMain.on('storage-clear', (event) => {
  kv.clear();
  event.returnValue = true;
});

ipcMain.on('storage-length', (event) => {
  event.returnValue = kv.length();
});

ipcMain.on('storage-key', (event, index) => {
  event.returnValue = kv.key(index);
});

// Small helpers
ipcMain.on('app-version', (event) => {
  event.returnValue = app.getVersion();
});

ipcMain.on('db-path', (event) => {
  event.returnValue = dbFilePath;
});

// --- Printing / Save As (Electron desktop) ---
ipcMain.handle('print:dialog', async (_event, payload) => {
  const { title = 'Print', bodyHtml = '', orientation = 'portrait', withColor = true, themeColor, secondaryThemeColor } = payload || {};
  const win = await createHiddenPrintWindow(bodyHtml, { title, orientation, withColor, themeColor, secondaryThemeColor });
  try {
    await new Promise((resolve, reject) => {
      win.webContents.print(
        { silent: false, printBackground: true },
        (success, failureReason) => {
          if (!success) return reject(new Error(failureReason || 'print failed'));
          resolve(true);
        }
      );
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  } finally {
    try { win.close(); } catch { /* ignore */ }
  }
});

ipcMain.handle('file:save-bytes', async (_event, { fileName, bytes }) => {
  try {
    const defaultPath = path.join(app.getPath('downloads'), fileName || 'export.bin');
    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Save',
      defaultPath,
    });
    if (canceled || !filePath) return { ok: false, canceled: true };

    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    fs.writeFileSync(filePath, Buffer.from(u8));
    return { ok: true, filePath };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
});

ipcMain.handle('file:upload-match-sheet', async () => {
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      title: 'Select Match Sheet',
      filters: [
        { name: 'Images & PDFs', extensions: ['jpg', 'jpeg', 'png', 'pdf'] }
      ],
      properties: ['openFile']
    });

    if (canceled || filePaths.length === 0) return { ok: false, canceled: true };

    const selectedPath = filePaths[0];
    const sheetsDir = path.join(app.getPath('userData'), 'match_sheets');
    if (!fs.existsSync(sheetsDir)) {
      fs.mkdirSync(sheetsDir, { recursive: true });
    }

    const fileExt = path.extname(selectedPath);
    const fileContent = fs.readFileSync(selectedPath);
    const hash = crypto.createHash('md5').update(fileContent).digest('hex').slice(0, 8);
    const uniqueFileName = `sheet_${Date.now()}_${hash}${fileExt}`;
    const destinationPath = path.join(sheetsDir, uniqueFileName);

    fs.copyFileSync(selectedPath, destinationPath);

    // Return the path relative to userData to keep it portable if possible, 
    // but for shell.openPath absolute is safer.
    return { ok: true, filePath: destinationPath };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
});

ipcMain.handle('file:open-path', async (_event, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: 'File not found' };
    }
    await shell.openPath(filePath);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
});

// App lifecycle
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
