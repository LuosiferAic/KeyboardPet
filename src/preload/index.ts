import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type PetApi, type PetInputEvent, type Settings, type HookStatus } from '../shared/ipc'

const api: PetApi = {
  getSettings: () => ipcRenderer.invoke(IPC.GET_SETTINGS) as Promise<Settings>,
  setMuted: (muted: boolean) => ipcRenderer.invoke(IPC.SET_MUTED, muted) as Promise<void>,
  savePosition: (x: number, y: number) =>
    ipcRenderer.invoke(IPC.SAVE_POSITION, x, y) as Promise<void>,
  startDrag: () => {
    ipcRenderer.send(IPC.START_DRAG)
  },
  onInput: (cb) => {
    const handler = (_: Electron.IpcRendererEvent, ev: PetInputEvent): void => cb(ev)
    ipcRenderer.on(IPC.INPUT, handler)
    return () => ipcRenderer.removeListener(IPC.INPUT, handler)
  },
  onSettingsChanged: (cb) => {
    const handler = (_: Electron.IpcRendererEvent, s: Settings): void => cb(s)
    ipcRenderer.on(IPC.SETTINGS_CHANGED, handler)
    return () => ipcRenderer.removeListener(IPC.SETTINGS_CHANGED, handler)
  },
  onHookStatus: (cb) => {
    const handler = (_: Electron.IpcRendererEvent, status: HookStatus): void => cb(status)
    ipcRenderer.on(IPC.HOOK_STATUS, handler)
    return () => ipcRenderer.removeListener(IPC.HOOK_STATUS, handler)
  }
}

contextBridge.exposeInMainWorld('pet', api)
