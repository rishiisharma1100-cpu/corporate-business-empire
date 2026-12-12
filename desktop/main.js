'use strict';

const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const GAME_FILE = path.join(__dirname, 'Rishi-Corporate.html');
const SMOKE_TEST = process.env.SMOKE_TEST === '1';

function writeSmoke(payload) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(path.join(app.getPath('userData'), 'smoke.json'), JSON.stringify(payload, null, 2));
  } catch (e) { /* ignore */ }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 860,
    minHeight: 560,
    backgroundColor: '#060d09',
    autoHideMenuBar: true,
    title: 'Rishi Corporate',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  Menu.setApplicationMenu(null);
  win.loadFile(GAME_FILE);

  if (SMOKE_TEST) {
    win.webContents.once('did-finish-load', async () => {
      try {
        const res = await win.webContents.executeJavaScript(`({
          title: document.title,
          company: typeof state !== 'undefined' ? state.company : null,
          cash: typeof state !== 'undefined' ? state.cash : null,
          nav: document.querySelectorAll('.side-item').length,
          welcome: !!document.querySelector('#modal-root.open'),
          offlineFlag: window.ZEN_OFFLINE_FILE === true
        })`);
        writeSmoke({ ok: true, ...res });
      } catch (e) {
        writeSmoke({ ok: false, error: String(e) });
      }
      app.quit();
    });
  }

  // Keep all navigation inside the game; open real links in the browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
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
  app.quit();
});
