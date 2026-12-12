const { app, BrowserWindow, shell, session } = require('electron');
const path = require('node:path');

function isLocalApp(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'file:' && url.pathname.endsWith('/dist/index.html');
  } catch { return false; }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 620,
    backgroundColor: '#09090f', title: 'Live Voice Forger', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isLocalApp(url)) {
      event.preventDefault();
      if (url.startsWith('https://')) shell.openExternal(url);
    }
  });

  // electron-builder copies the Vite output to resources/dist.
  // Keeping the renderer outside app.asar avoids archive path issues on Windows.
  const rendererEntry = path.join(process.resourcesPath, 'dist', 'index.html');
  win.loadFile(rendererEntry);
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(isLocalApp(webContents.getURL()) && ['media', 'audioCapture', 'mediaKeySystem'].includes(permission));
  });
  session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
    return isLocalApp(requestingOrigin) && ['media', 'audioCapture', 'mediaKeySystem'].includes(permission);
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
