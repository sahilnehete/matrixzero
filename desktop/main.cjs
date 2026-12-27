const {
  app,
  shell,
  dialog,
  BrowserWindow,
  ipcMain,
  safeStorage,
  protocol,
  session,
  Menu,
  Notification,
} = require('electron')
const path = require('node:path')
const { readFile, writeFile } = require('node:fs/promises')
const { vault } = require('./vault.cjs')
const ollama = require('./ollama.cjs')

const origin = 'markzero://app'
const root = path.join(__dirname, '..', 'dist')
const mime = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.onnx': 'application/octet-stream',
  '.wasm': 'application/wasm',
}
const policy =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'"
app.setName('Mark Zero')
app.setPath('userData', path.join(app.getPath('appData'), 'Mark Zero'))
const appID = 'Sahil.MarkZero'
app.setAppUserModelId(appID)
// The dashboard and MiniLM run on CPU. Avoid GPU driver dependencies on older PCs.
if (process.platform === 'win32') app.disableHardwareAcceleration()
function registerNotifications() {
  if (process.platform !== 'win32' || !app.isPackaged) return
  const shortcut = path.join(
    app.getPath('appData'),
    'Microsoft',
    'Windows',
    'Start Menu',
    'Programs',
    'Mark Zero.lnk',
  )
  try {
    const current = shell.readShortcutLink(shortcut)
    if (current.target.toLowerCase() === process.execPath.toLowerCase() && current.appUserModelId !== appID) {
      shell.writeShortcutLink(shortcut, 'update', { target: process.execPath, appUserModelId: appID })
    }
  } catch {
    /* The user can remove their shortcut. Reminders remain visible in the app. */
  }
}
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'markzero',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
])
let win
function restore() {
  if (!win || win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}
async function serve(request) {
  const url = new URL(request.url)
  const file = url.pathname === '/' ? '/index.html' : url.pathname
  const type = mime[path.extname(file)]
  if (url.host !== 'app' || !type || !/^\/[a-zA-Z0-9_./-]+$/.test(file) || file.includes('..'))
    return new Response(null, { status: 403 })
  try {
    return new Response(await readFile(path.join(root, file)), {
      headers: {
        'Content-Type': type,
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
function prepare() {
  Menu.setApplicationMenu(null)
  registerNotifications()
  protocol.handle('markzero', serve)
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
  const workspace = vault(app.getPath('userData'), safeStorage)
  const trusted = (e) => e.senderFrame === win?.webContents.mainFrame && e.senderFrame.url === origin + '/'
  ipcMain.on('workspace:read', async (e) => {
    try {
      e.returnValue = trusted(e) ? await workspace.read() : false
    } catch {
      e.returnValue = false
    }
  })
  ipcMain.on('workspace:write', async (e, content) => {
    try {
      if (!trusted(e)) throw Error()
      await workspace.write(content)
      e.returnValue = true
    } catch {
      e.returnValue = false
    }
  })
  ipcMain.handle('workspace:export', async (e, bytes, name) => {
    if (
      !trusted(e) ||
      !(bytes instanceof Uint8Array) ||
      bytes.length > 21 * 1024 * 1024 ||
      !/^Mark-Zero-\d{4}-\d{2}-\d{2}\.(mzero|json)$/.test(name)
    )
      throw Error('Invalid export')
    const result = await dialog.showSaveDialog(win, {
      title: 'Save Mark Zero backup',
      defaultPath: path.join(app.getPath('documents'), name),
      filters: [{ name: 'Mark Zero backup', extensions: [path.extname(name).slice(1)] }],
    })
    if (result.canceled || !result.filePath) return false
    if (path.extname(result.filePath).toLowerCase() !== path.extname(name)) throw Error('Incorrect extension')
    await writeFile(result.filePath, bytes, { mode: 0o600, flush: true })
    return true
  })
  ipcMain.on('notification', (e, text) => {
    if (!trusted(e) || typeof text !== 'string' || !Notification.isSupported()) return
    const message = new Notification({ title: 'Mark Zero', body: text.slice(0, 200) })
    message.on('click', restore)
    message.show()
  })
  ipcMain.handle('ollama:list', (e) => {
    if (!trusted(e)) throw Error()
    return ollama.models()
  })
  ipcMain.handle('ollama:chat', (e, model, messages) => {
    if (!trusted(e)) throw Error()
    return ollama.chat(model, messages)
  })
  ipcMain.on('ollama:cancel', (e) => {
    if (trusted(e)) ollama.cancel()
  })
  win = new BrowserWindow({
    width: 1360,
    height: 920,
    minWidth: 720,
    minHeight: 560,
    show: false,
    backgroundColor: '#f9f9fb',
    title: 'Mark Zero',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
      backgroundThrottling: false,
      devTools: !app.isPackaged,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.on('closed', () => {
    ollama.cancel()
    win = null
  })
  win.once('ready-to-show', restore)
  win.loadURL(origin + '/')
}
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', restore)
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(prepare)
}
