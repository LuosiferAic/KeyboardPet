import { screen, type BrowserWindow } from 'electron'
import { IPC, type PetInputEvent, type HookStatus } from '../shared/ipc'

type HookHandle = {
  start: () => void
  stop: () => void
}

let active: HookHandle | null = null
let lastStatus: HookStatus = { ok: false, message: '尚未启动' }

export function getHookStatus(): HookStatus {
  return lastStatus
}

function broadcast(win: BrowserWindow | null, channel: string, payload: unknown): void {
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel, payload)
  }
}

function emitInput(win: BrowserWindow | null, ev: PetInputEvent): void {
  broadcast(win, IPC.INPUT, ev)
}

/**
 * Try uiohook-napi; on failure return false without crashing the app.
 * Windows/macOS: native hooks. Linux VM may lack display / compile tools.
 */
export async function startInputHook(getWindow: () => BrowserWindow | null): Promise<HookStatus> {
  stopInputHook()

  try {
    // Dynamic import so missing native binary does not break module load
    const mod = await import('uiohook-napi')
    const { uIOhook, UiohookKey } = mod

    const keyName = (keycode: number): string => {
      const entry = Object.entries(UiohookKey).find(([, v]) => v === keycode)
      return entry ? entry[0] : String(keycode)
    }

    const hook = uIOhook as unknown as {
      on: (event: string, listener: (e: { keycode?: number; x?: number; y?: number; button?: number }) => void) => void
      off: (event: string, listener: (e: { keycode?: number; x?: number; y?: number; button?: number }) => void) => void
      start: () => void
      stop: () => void
    }

    const onKeyDown = (e: { keycode?: number }): void => {
      emitInput(getWindow(), { type: 'key-down', key: keyName(e.keycode ?? 0) })
    }
    const onKeyUp = (e: { keycode?: number }): void => {
      emitInput(getWindow(), { type: 'key-up', key: keyName(e.keycode ?? 0) })
    }
    const onMove = (e: { x?: number; y?: number }): void => {
      emitInput(getWindow(), { type: 'mouse-move', x: e.x, y: e.y })
    }
    const onMouseDown = (e: { button?: number; x?: number; y?: number }): void => {
      emitInput(getWindow(), {
        type: 'mouse-down',
        button: e.button,
        x: e.x,
        y: e.y
      })
    }

    hook.on('keydown', onKeyDown)
    hook.on('keyup', onKeyUp)
    hook.on('mousemove', onMove)
    hook.on('mousedown', onMouseDown)
    hook.start()

    active = {
      start: () => hook.start(),
      stop: () => {
        hook.off('keydown', onKeyDown)
        hook.off('keyup', onKeyUp)
        hook.off('mousemove', onMove)
        hook.off('mousedown', onMouseDown)
        try {
          hook.stop()
        } catch {
          /* ignore */
        }
      }
    }

    lastStatus = { ok: true, message: 'uiohook-napi 已启动' }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.warn('[inputHook] uiohook-napi 不可用，启用回退方案:', msg)
    lastStatus = startFallbackHook(getWindow, msg)
  }

  broadcast(getWindow(), IPC.HOOK_STATUS, lastStatus)
  return lastStatus
}

/**
 * Fallback: local window-only mouse move via screen cursor poll is not ideal.
 * We expose a no-global-hook status; renderer still works for pet/drag/click.
 * On platforms without native hooks, optionally poll cursor position for eye-follow
 * using Electron's screen.getCursorScreenPoint (works without global key capture).
 */
function startFallbackHook(
  getWindow: () => BrowserWindow | null,
  reason: string
): HookStatus {
  let lastX = -1
  let lastY = -1
  const timer = setInterval(() => {
    try {
      const p = screen.getCursorScreenPoint()
      if (p.x !== lastX || p.y !== lastY) {
        lastX = p.x
        lastY = p.y
        emitInput(getWindow(), { type: 'mouse-move', x: p.x, y: p.y })
      }
    } catch {
      /* ignore */
    }
  }, 50)

  active = {
    start: () => undefined,
    stop: () => clearInterval(timer)
  }

  return {
    ok: false,
    message: `输入监听未启动（全局键盘钩子不可用：${reason}）。已启用光标跟随回退；窗口仍可拖动与摸头。`
  }
}

export function stopInputHook(): void {
  if (active) {
    try {
      active.stop()
    } catch {
      /* ignore */
    }
    active = null
  }
}
