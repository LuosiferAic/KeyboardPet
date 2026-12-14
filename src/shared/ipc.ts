/** Shared IPC channel names and payload types */

export const IPC = {
  GET_SETTINGS: 'pet:get-settings',
  SET_MUTED: 'pet:set-muted',
  SETTINGS_CHANGED: 'pet:settings-changed',
  SAVE_POSITION: 'pet:save-position',
  INPUT: 'pet:input',
  HOOK_STATUS: 'pet:hook-status',
  START_DRAG: 'pet:start-drag'
} as const

export interface Settings {
  windowX?: number
  windowY?: number
  muted: boolean
  /** Reserved for next iteration */
  launchAtLogin?: boolean
}

export type InputEventType = 'key-down' | 'key-up' | 'mouse-move' | 'mouse-down'

export interface PetInputEvent {
  type: InputEventType
  key?: string
  x?: number
  y?: number
  button?: number
}

export interface HookStatus {
  ok: boolean
  message?: string
}

export interface PetApi {
  getSettings: () => Promise<Settings>
  setMuted: (muted: boolean) => Promise<void>
  savePosition: (x: number, y: number) => Promise<void>
  startDrag: () => void
  onInput: (cb: (ev: PetInputEvent) => void) => () => void
  onSettingsChanged: (cb: (s: Settings) => void) => () => void
  onHookStatus: (cb: (status: HookStatus) => void) => () => void
}

declare global {
  interface Window {
    pet: PetApi
  }
}
