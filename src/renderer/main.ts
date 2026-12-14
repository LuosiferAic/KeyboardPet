import { PetStateMachine } from './pet/stateMachine'
import { PetScene } from './pet/scene'
import { PetAudio } from './pet/audio'
import type { PetInputEvent, Settings } from '../shared/ipc'

const canvas = document.getElementById('pet-canvas') as HTMLCanvasElement
const banner = document.getElementById('hook-banner') as HTMLDivElement

const machine = new PetStateMachine()
const scene = new PetScene(canvas)
const audio = new PetAudio()

let lastTs = performance.now()
let winScreenX = window.screenX
let winScreenY = window.screenY

async function bootstrap(): Promise<void> {
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    if (scene.isHeadHit(x, y)) {
      machine.dispatch({ type: 'pet-click' })
      audio.playPet()
    }
  })

  setInterval(() => {
    winScreenX = window.screenX
    winScreenY = window.screenY
  }, 200)

  // Always start the scene loop — never block rendering on IPC failures
  startLoop()

  if (!window.pet) {
    console.warn('window.pet API missing — running in browser preview mode')
    return
  }

  try {
    const settings = await window.pet.getSettings()
    applySettings(settings)
  } catch (err) {
    console.warn('getSettings failed, using defaults', err)
  }

  window.pet.onSettingsChanged(applySettings)
  window.pet.onHookStatus((status) => {
    if (status.ok) {
      banner.hidden = true
    } else {
      banner.hidden = false
      banner.textContent = status.message || '输入监听未启动'
      setTimeout(() => {
        banner.hidden = true
      }, 8000)
    }
  })

  window.pet.onInput(handleInput)
}

function applySettings(s: Settings): void {
  audio.setMuted(!!s.muted)
}

function handleInput(ev: PetInputEvent): void {
  switch (ev.type) {
    case 'key-down':
      machine.dispatch({ type: 'key-down' })
      audio.playKey()
      break
    case 'key-up':
      machine.dispatch({ type: 'key-up' })
      break
    case 'mouse-move':
      machine.dispatch({ type: 'mouse-move' })
      if (typeof ev.x === 'number' && typeof ev.y === 'number') {
        scene.setLookFromScreen(ev.x, ev.y, winScreenX, winScreenY)
      }
      break
    case 'mouse-down':
      // Avoid double-firing when clicking the pet itself (local click handles pet)
      machine.dispatch({ type: 'mouse-down-global' })
      audio.playClick()
      break
  }
}

function startLoop(): void {
  const frame = (ts: number): void => {
    const dt = Math.min(0.05, (ts - lastTs) / 1000)
    lastTs = ts
    const snap = machine.dispatch({ type: 'tick', now: Date.now() })
    scene.render(snap, dt)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

/** Dev/smoke helpers for capturing state frames */
;(window as unknown as { __kp: Record<string, () => void> }).__kp = {
  key: () => {
    machine.dispatch({ type: 'key-down' })
    audio.playKey()
  },
  pet: () => {
    machine.dispatch({ type: 'pet-click' })
    audio.playPet()
  },
  click: () => {
    machine.dispatch({ type: 'mouse-down-global' })
    audio.playClick()
  },
  sleep: () => {
    const now = Date.now()
    machine.dispatch({ type: 'tick', now: now + 120_000 })
  },
  look: () => {
    scene.setLookFromScreen(winScreenX + 320, winScreenY + 40, winScreenX, winScreenY)
  }
}

void bootstrap()
