const { app, BrowserWindow, Menu, ipcMain, net, protocol, session, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const APP_TITLE = 'PrintCraft 3D Studio';
const BG_COLOR = '#0e1118';
const VERIFY_MODE = process.argv.includes('--verify');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function configureAppProtocol(ses) {
  ses.protocol.handle('app', async (request) => {
    let urlObj;
    try {
      urlObj = new URL(request.url);
    } catch {
      return new Response('', { status: 400 });
    }
    let rel = '';
    try {
      rel = decodeURIComponent(urlObj.pathname || '');
    } catch {
      rel = urlObj.pathname || '';
    }
    rel = rel.replace(/^\/+/, '');
    if (!rel) rel = 'index.html';
    const resolved = path.resolve(__dirname, rel);
    const rootWithSep = __dirname.endsWith(path.sep) ? __dirname : __dirname + path.sep;
    if (resolved !== __dirname && !resolved.startsWith(rootWithSep)) {
      return new Response('', { status: 403 });
    }
    try {
      const body = await fs.promises.readFile(resolved);
      const mime = MIME_TYPES[path.extname(resolved).toLowerCase()] || 'application/octet-stream';
      return new Response(body, {
        status: 200,
        headers: { 'content-type': mime },
      });
    } catch {
      return new Response('', { status: 404 });
    }
  });
}

const gotTheLock = VERIFY_MODE ? true : app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;

function getSpotifyCacheDir() {
  return path.join(app.getPath('userData'), 'spotify-cache');
}

function parseSpotifyInput(rawInput) {
  const input = String(rawInput || '').trim();
  if (!input) return null;

  const uriMatch = /^spotify:(track|album|playlist|artist|show|episode):([A-Za-z0-9]+)$/i.exec(input);
  if (uriMatch) {
    const kind = uriMatch[1].toLowerCase();
    const id = uriMatch[2];
    return {
      uri: `spotify:${kind}:${id}`,
      webUrl: `https://open.spotify.com/${kind}/${id}`,
    };
  }

  try {
    const u = new URL(input.startsWith('http') ? input : 'https://' + input);
    if (u.hostname === 'open.spotify.com' || u.hostname.endsWith('.spotify.com')) {
      const parts = u.pathname.split('/').filter(Boolean);
      const validTypes = new Set(['track', 'album', 'playlist', 'artist', 'show', 'episode']);
      let idx = 0;
      if (parts[0] && parts[0].startsWith('intl-')) idx = 1;
      const kind = parts[idx];
      const id = parts[idx + 1];
      if (kind && validTypes.has(kind.toLowerCase()) && id) {
        return {
          uri: `spotify:${kind.toLowerCase()}:${id}`,
          webUrl: `https://open.spotify.com/${kind.toLowerCase()}/${id}`,
        };
      }
    }
  } catch {
    // Not a URL
  }
  return null;
}

async function fetchWithDiskCache(url) {
  const hash = crypto.createHash('sha256').update(url).digest('hex');
  const dir = getSpotifyCacheDir();
  const dataPath = path.join(dir, hash + '.bin');
  const metaPath = path.join(dir, hash + '.json');

  try {
    const res = await net.fetch(url);
    if (res.ok) {
      const text = await res.text();
      await fs.promises.mkdir(dir, { recursive: true });
      await Promise.all([
        fs.promises.writeFile(dataPath, text, 'utf8'),
        fs.promises.writeFile(metaPath, JSON.stringify({ url }), 'utf8'),
      ]);
      return { text, fromCache: false };
    }
  } catch {
    // Offline -> try cache
  }

  try {
    const cached = await fs.promises.readFile(dataPath, 'utf8');
    return { text: cached, fromCache: true };
  } catch {
    return null;
  }
}

function buildMenu() {
  const template = [
    {
      label: 'PrintCraft 3D',
      submenu: [
        {
          label: 'Yenile',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow && mainWindow.reload(),
        },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { role: 'resetZoom' },
        { type: 'separator' },
        {
          label: 'Geliştirici Araçları',
          accelerator: 'F12',
          click: () => mainWindow && mainWindow.webContents.toggleDevTools(),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1420,
    height: 890,
    minWidth: 1060,
    minHeight: 680,
    title: APP_TITLE,
    backgroundColor: BG_COLOR,
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    autoHideMenuBar: true,
    show: !VERIFY_MODE,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (VERIFY_MODE) {
    mainWindow.webContents.on('console-message', (_e, level, msg) => {
      if (level >= 2) console.error('CONSOLE_ERR:', msg);
    });
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        for (let i = 0; i < 20; i++) {
          await new Promise((r) => setTimeout(r, 250));
          const ready = await mainWindow.webContents.executeJavaScript('Boolean(window.__printcraftDebug)');
          if (ready) break;
        }
        const results = await mainWindow.webContents.executeJavaScript(`(async () => {
          const ids = window.__printcraftDebug.getToolIds();
          const out = [];
          for (const id of ids) {
            out.push(await window.__printcraftDebug.selectTool(id));
          }
          return out;
        })()`);
        console.log('VERIFY_ALL_GENERATORS:' + JSON.stringify(results));
        const allOk = results.length === 7 && results.every((r) => r.parts > 0 && r.stlBytes > 84 && r.threemfBytes > 200);
        app.exit(allOk ? 0 : 1);
      } catch (err) {
        console.error('VERIFY_ERR:' + err.message);
        app.exit(1);
      }
    });
  }

  mainWindow.loadURL('app://studio/index.html');
}

app.setAppUserModelId('com.mvklabs.printcraft3d');

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  configureAppProtocol(session.defaultSession);
  ipcMain.handle('spotify:fetchCode', async (_ev, rawInput) => {
    const parsed = parseSpotifyInput(rawInput);
    if (!parsed) {
      return { ok: false, error: 'Geçersiz Spotify bağlantısı veya URI.' };
    }
    const svgUrl = `https://scannables.scdn.co/uri/plain/svg/000000/white/640/${encodeURIComponent(parsed.uri)}`;
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(parsed.webUrl)}`;

    const [svgRes, oembedRes] = await Promise.all([
      fetchWithDiskCache(svgUrl),
      fetchWithDiskCache(oembedUrl),
    ]);

    if (!svgRes || !svgRes.text || !svgRes.text.includes('<svg')) {
      return {
        ok: false,
        error: 'Spotify koduna ulaşılamadı. Yeni bağlantılar için internet gerekir; daha önce açılan bağlantılar önbellekten çalışır.',
      };
    }

    let title = '';
    if (oembedRes && oembedRes.text) {
      try {
        title = JSON.parse(oembedRes.text).title || '';
      } catch {
        // Ignore oembed parse error
      }
    }

    return {
      ok: true,
      uri: parsed.uri,
      title,
      svg: svgRes.text,
      fromCache: Boolean(svgRes.fromCache),
    };
  });

  buildMenu();
  createMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
