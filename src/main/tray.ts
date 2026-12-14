import { Tray, Menu, nativeImage, BrowserWindow, app } from 'electron'
import { join } from 'path'
import { getSettings, setMuted } from './settings'
import { IPC } from '../shared/ipc'

let tray: Tray | null = null

function trayIconPath(): string {
  // Prefer packaged extraResources, else project assets
  const candidates = [
    join(process.resourcesPath || '', 'assets', 'icons', 'tray.png'),
    join(__dirname, '../../assets/icons/tray.png'),
    join(app.getAppPath(), 'assets', 'icons', 'tray.png')
  ]
  for (const p of candidates) {
    try {
      const img = nativeImage.createFromPath(p)
      if (!img.isEmpty()) return p
    } catch {
      /* next */
    }
  }
  return ''
}

function buildIcon(): Electron.NativeImage {
  const path = trayIconPath()
  if (path) {
    const img = nativeImage.createFromPath(path)
    if (!img.isEmpty()) return img.resize({ width: 16, height: 16 })
  }
  // 16x16 amber circle fallback (PNG base64)
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMklEQVQ4T2NkYGD4z0ABYBzVMKoBBw0Y' +
      'DYNRDRilAQYGBgYGRkZGRgaG0fQY1YBRDQMAwA4CAfC7C4kAAAAASUVORK5CYII=',
    'base64'
  )
  return nativeImage.createFromBuffer(png)
}

export function createTray(
  getWindow: () => BrowserWindow | null,
  onMutedChanged: (muted: boolean) => void
): Tray {
  if (tray) return tray

  tray = new Tray(buildIcon())
  tray.setToolTip('KeyboardPet 菲菲')

  const rebuild = (): void => {
    if (!tray) return
    const settings = getSettings()
    const win = getWindow()
    const visible = win ? win.isVisible() : false

    const menu = Menu.buildFromTemplate([
      {
        label: visible ? '隐藏' : '显示',
        click: () => {
          const w = getWindow()
          if (!w) return
          if (w.isVisible()) w.hide()
          else {
            w.show()
            w.focus()
          }
          rebuild()
        }
      },
      {
        label: settings.muted ? '取消静音' : '静音',
        click: () => {
          const next = !getSettings().muted
          const s = setMuted(next)
          onMutedChanged(s.muted)
          const w = getWindow()
          if (w && !w.isDestroyed()) {
            w.webContents.send(IPC.SETTINGS_CHANGED, s)
          }
          rebuild()
        }
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          app.quit()
        }
      }
    ])
    tray.setContextMenu(menu)
  }

  rebuild()
  tray.on('click', () => {
    const w = getWindow()
    if (!w) return
    if (w.isVisible()) w.hide()
    else {
      w.show()
      w.focus()
    }
    rebuild()
  })

  // Expose rebuild so visibility changes elsewhere can refresh labels
  ;(tray as Tray & { rebuildMenu?: () => void }).rebuildMenu = rebuild

  return tray
}

export function refreshTrayMenu(): void {
  const t = tray as (Tray & { rebuildMenu?: () => void }) | null
  t?.rebuildMenu?.()
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
