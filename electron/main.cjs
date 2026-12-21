// Processus principal d'Electron : fenêtre de l'application + overlay (fenêtre par-dessus le jeu).
const { app, BrowserWindow, Menu, shell, ipcMain, globalShortcut, screen } = require('electron')
const fs = require('fs')
const path = require('path')

const isDev = process.argv.includes('--dev')
const DEV_URL = 'http://127.0.0.1:5181'
const PRELOAD = path.join(__dirname, 'preload.cjs')

// Une seule fenêtre à la fois : évite deux instances qui écriraient dans la même sauvegarde.
if (!app.requestSingleInstanceLock()) {
  app.quit()
}

let win = null
let overlay = null
let clickThrough = false

// ---------- fenêtre principale
function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 820,
    minHeight: 600,
    backgroundColor: '#020617',
    title: 'Invokers Companion',
    show: false,
    webPreferences: {
      preload: PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  if (!isDev) Menu.setApplicationMenu(null)
  win.once('ready-to-show', () => win.show())

  // Les liens externes s'ouvrent dans le navigateur, jamais dans l'application.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    const allowed = isDev ? url.startsWith(DEV_URL) : url.startsWith('file://')
    if (!allowed) event.preventDefault()
  })

  if (isDev) {
    win.loadURL(DEV_URL)
    win.webContents.openDevTools({ mode: 'detach' })
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
  win.on('closed', () => {
    win = null
    if (overlay && !overlay.isDestroyed()) overlay.destroy()
  })
}

// ---------- overlay
const overlayFile = () => path.join(app.getPath('userData'), 'overlay.json')

function readOverlayPosition() {
  try {
    const p = JSON.parse(fs.readFileSync(overlayFile(), 'utf8'))
    const visible = screen.getAllDisplays().some((d) => {
      const b = d.workArea
      return p.x >= b.x - 20 && p.y >= b.y - 20 && p.x < b.x + b.width && p.y < b.y + b.height
    })
    return visible ? { x: p.x, y: p.y } : null
  } catch {
    return null
  }
}

function saveOverlayPosition() {
  if (!overlay || overlay.isDestroyed()) return
  const [x, y] = overlay.getPosition()
  try {
    fs.writeFileSync(overlayFile(), JSON.stringify({ x, y }))
  } catch {
    // position non enregistrée : sans gravité
  }
}

function overlayState() {
  return { visible: !!overlay && !overlay.isDestroyed() && overlay.isVisible(), clickThrough }
}

function sendOverlayState() {
  const state = overlayState()
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send('overlay:state', state)
  }
}

function createOverlay() {
  const pos = readOverlayPosition()
  overlay = new BrowserWindow({
    width: 300,
    height: 140,
    ...(pos ?? {}),
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    title: 'Invokers Overlay',
    webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  // Au-dessus de tout, y compris d'un jeu en plein écran sans bordure.
  overlay.setAlwaysOnTop(true, 'screen-saver')
  overlay.once('ready-to-show', () => {
    overlay.showInactive() // n'enlève pas le focus au jeu
    sendOverlayState()
  })
  overlay.on('moved', saveOverlayPosition)
  overlay.on('closed', () => {
    overlay = null
    clickThrough = false
    sendOverlayState()
  })
  if (isDev) overlay.loadURL(DEV_URL + '/#overlay')
  else overlay.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), { hash: 'overlay' })
}

function toggleOverlay() {
  if (!overlay || overlay.isDestroyed()) {
    createOverlay()
    return true
  }
  if (overlay.isVisible()) overlay.hide()
  else overlay.showInactive()
  sendOverlayState()
  return overlay.isVisible()
}

function toggleClickThrough() {
  if (!overlay || overlay.isDestroyed()) return false
  clickThrough = !clickThrough
  overlay.setIgnoreMouseEvents(clickThrough, { forward: true })
  sendOverlayState()
  return clickThrough
}

// +1 / -1 sur le compteur n° « index » : l'application principale tient les comptes.
function pityShortcut(index, delta) {
  if (win && !win.isDestroyed()) win.webContents.send('pity:add', { index, delta })
}

function registerShortcuts() {
  ;['F1', 'F2', 'F3', 'F4', 'F5', 'F6'].forEach((k, i) => {
    globalShortcut.register(`CommandOrControl+Alt+${k}`, () => pityShortcut(i, 1))
    globalShortcut.register(`CommandOrControl+Alt+Shift+${k}`, () => pityShortcut(i, -1))
  })
  globalShortcut.register('CommandOrControl+Alt+F12', () => toggleOverlay())
  globalShortcut.register('CommandOrControl+Alt+F11', () => toggleClickThrough())
}

ipcMain.handle('overlay:toggle', () => toggleOverlay())
ipcMain.handle('overlay:visible', () => overlayState().visible)
ipcMain.handle('overlay:clickthrough', () => toggleClickThrough())
ipcMain.on('overlay:close', () => {
  if (overlay && !overlay.isDestroyed()) overlay.close()
})
ipcMain.on('overlay:resize', (_event, w, h) => {
  if (!overlay || overlay.isDestroyed()) return
  const width = Math.max(180, Math.min(600, Math.ceil(Number(w) || 300)))
  const height = Math.max(60, Math.min(900, Math.ceil(Number(h) || 140)))
  overlay.setContentSize(width, height)
})

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.focus()
  }
})

app.whenReady().then(() => {
  createWindow()
  registerShortcuts()
})
app.on('will-quit', () => globalShortcut.unregisterAll())
app.on('window-all-closed', () => app.quit())

// Utilisé uniquement par les tests.
module.exports = { toggleOverlay, toggleClickThrough, pityShortcut }
