const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 920,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0f1419',
    title: 'AI Submittal Review',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      // Local trusted tool. Disabling web security lets the renderer:
      //  - run the bundled PDF.js worker from the local file:// origin, and
      //  - call a local model server (LM Studio / Ollama) on localhost without it
      //    having to send CORS headers (no --cors flag required).
      webSecurity: false
    }
  });

  // No application menu bar (cleaner; F12/devtools still available via shortcut below)
  Menu.setApplicationMenu(null);

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Open any target=_blank / external http(s) links in the system browser, not a new window
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });

  // Allow DevTools for troubleshooting (Ctrl+Shift+I / F12)
  win.webContents.on('before-input-event', (event, input) => {
    if ((input.control && input.shift && input.key.toLowerCase() === 'i') || input.key === 'F12') {
      win.webContents.toggleDevTools();
    }
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
