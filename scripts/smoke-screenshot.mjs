/**
 * Headless smoke: launch packaged main, capture pet window PNG, exit.
 * Usage: SMOKE_SHOT=/tmp/feifei.png xvfb-run -a node scripts/smoke-screenshot.mjs
 */
import { app, BrowserWindow } from 'electron'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { writeFileSync, mkdirSync } from 'fs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const outPath = process.env.SMOKE_SHOT || join(root, 'smoke-feifei.png')

app.disableHardwareAcceleration()

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 320,
    height: 280,
    frame: false,
    transparent: true,
    show: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: join(root, 'out/preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  await win.loadFile(join(root, 'out/renderer/index.html'))
  await new Promise((r) => setTimeout(r, 1500))

  // Nudge state via executeJavaScript for demo frames
  await win.webContents.executeJavaScript(`
    (() => {
      const m = window.__smokeMachine;
      return true;
    })()
  `).catch(() => {})

  const img = await win.webContents.capturePage()
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, img.toPNG())
  console.log('SMOKE_OK', outPath)
  app.exit(0)
})

app.on('window-all-closed', () => app.quit())

setTimeout(() => {
  console.error('SMOKE_TIMEOUT')
  app.exit(1)
}, 20000)
