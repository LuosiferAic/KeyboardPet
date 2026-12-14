import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'path'
import { IPC } from '../shared/ipc'
import { getSettings, setMuted, savePosition } from './settings'
import { createTray, destroyTray, refreshTrayMenu } from './tray'
import { startInputHook, stopInputHook, getHookStatus } from './inputHook'

const PET_WIDTH = 320
const PET_HEIGHT = 280

let mainWindow: BrowserWindow | null = null

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
}

function getWindow(): BrowserWindow | null {
  return mainWindow
}

function resolvePreload(): string {
  return join(__dirname, '../preload/index.js')
}

function createPetWindow(): BrowserWindow {
  const settings = getSettings()
  const display = screen.getPrimaryDisplay().workArea

  let x = settings.windowX
  let y = settings.windowY
  if (typeof x !== 'number' || typeof y !== 'number') {
    x = display.x + display.width - PET_WIDTH - 24
    y = display.y + display.height - PET_HEIGHT - 24
  }

  const win = new BrowserWindow({
    width: PET_WIDTH,
    height: PET_HEIGHT,
    x,
    y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: resolvePreload(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  win.setAlwaysOnTop(true, 'screen-saver')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

  win.once('ready-to-show', () => {
    win.show()
  })

  win.on('moved', () => {
    if (!win || win.isDestroyed()) return
    const [wx, wy] = win.getPosition()
    savePosition(wx, wy)
  })

  win.on('show', () => refreshTrayMenu())
  win.on('hide', () => refreshTrayMenu())

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

function registerIpc(): void {
  ipcMain.handle(IPC.GET_SETTINGS, () => getSettings())
  ipcMain.handle(IPC.SET_MUTED, (_e, muted: boolean) => {
    const s = setMuted(!!muted)
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC.SETTINGS_CHANGED, s)
    }
    refreshTrayMenu()
    return s
  })
  ipcMain.handle(IPC.SAVE_POSITION, (_e, x: number, y: number) => {
    return savePosition(x, y)
  })
  ipcMain.on(IPC.START_DRAG, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    win?.unmaximize()
    // Electron 无公开 startSystemDrag；用 CSS -webkit-app-region: drag 为主，
    // 此处保留通道供渲染层备用。
  })
}

app.whenReady().then(async () => {
  registerIpc()
  mainWindow = createPetWindow()

  createTray(getWindow, (muted) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC.SETTINGS_CHANGED, getSettings())
    }
    void muted
  })

  const status = await startInputHook(getWindow)
  console.log('[KeyboardPet] hook status:', status)

  // Re-send hook status after renderer loads
  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC.HOOK_STATUS, getHookStatus())
      mainWindow.webContents.send(IPC.SETTINGS_CHANGED, getSettings())
    }
  })
})

app.on('second-instance', () => {
  if (mainWindow) {
    if (!mainWindow.isVisible()) mainWindow.show()
    mainWindow.focus()
  }
})

app.on('window-all-closed', () => {
  // Keep running in tray on Windows; quit when no windows on other platforms if desired.
  // Spec: tray controls quit. Hide instead of destroy.
})

app.on('before-quit', () => {
  stopInputHook()
  destroyTray()
  if (mainWindow && !mainWindow.isDestroyed()) {
    const [x, y] = mainWindow.getPosition()
    savePosition(x, y)
  }
})
