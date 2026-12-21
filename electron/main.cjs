const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const APP_TITLE = 'مكتب المصري للمحاماة – نظام الإدارة القانونية';
const FIXED_PORT = 45123;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let mainWindow = null;
let staticServer = null;

function resolveDistPath() {
  return path.join(__dirname, '..', 'dist');
}

function createStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', `http://127.0.0.1:${FIXED_PORT}`);
        let pathname = decodeURIComponent(reqUrl.pathname);

        // Prevent path traversal
        if (pathname.includes('..')) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }

        let filePath = path.join(distDir, pathname === '/' ? 'index.html' : pathname);
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(distDir, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end('Internal server error');
      }
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        // Fallback to ephemeral port if 45123 is occupied
        server.listen(0, '127.0.0.1', () => {
          resolve({ server, port: server.address().port });
        });
      } else {
        reject(err);
      }
    });

    server.listen(FIXED_PORT, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function createWindow(port) {
  const iconPath = path.join(__dirname, 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 1024,
    minHeight: 680,
    title: APP_TITLE,
    backgroundColor: '#060b14',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // Open external links in default system browser safely
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1')) {
      return { action: 'allow' };
    }
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.loadURL(`http://127.0.0.1:${port}/`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Keep single instance running
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    // Store Electron profile & IndexedDB persistently under user AppData
    const distDir = resolveDistPath();
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      dialog.showErrorBox(
        APP_TITLE,
        'لم يتم العثور على ملفات التطبيق المبنية (dist/index.html). يرجى إعادة البناء.'
      );
      app.quit();
      return;
    }

    try {
      const started = await createStaticServer(distDir);
      staticServer = started.server;
      createWindow(started.port);
    } catch (err) {
      dialog.showErrorBox(APP_TITLE, `تعذر تشغيل التطبيق: ${err.message}`);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (staticServer) {
      try {
        staticServer.close();
      } catch {
        // ignore
      }
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
