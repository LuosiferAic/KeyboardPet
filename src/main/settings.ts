import Store from 'electron-store'
import type { Settings } from '../shared/ipc'

const defaults: Settings = {
  muted: false,
  launchAtLogin: false
}

const store = new Store<Settings>({
  name: 'keyboardpet-settings',
  defaults
})

export function getSettings(): Settings {
  return {
    windowX: store.get('windowX'),
    windowY: store.get('windowY'),
    muted: store.get('muted'),
    launchAtLogin: store.get('launchAtLogin')
  }
}

export function setMuted(muted: boolean): Settings {
  store.set('muted', muted)
  return getSettings()
}

export function savePosition(x: number, y: number): Settings {
  store.set('windowX', Math.round(x))
  store.set('windowY', Math.round(y))
  return getSettings()
}
