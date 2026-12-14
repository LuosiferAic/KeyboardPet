/** Pure pet action state machine — no DOM / Electron deps. */

export type PetState = 'idle' | 'typing' | 'click' | 'pet' | 'sleep'

export type PetEvent =
  | { type: 'key-down'; now?: number }
  | { type: 'key-up'; now?: number }
  | { type: 'mouse-move'; now?: number }
  | { type: 'mouse-down-global'; now?: number }
  | { type: 'pet-click'; now?: number }
  | { type: 'tick'; now: number }
  | { type: 'short-anim-done'; now?: number }

export interface StateMachineConfig {
  /** ms after last key before leaving typing */
  typingIdleMs: number
  /** ms with no activity before sleep */
  sleepAfterMs: number
  /** short reaction duration for click / pet */
  shortAnimMs: number
}

export const DEFAULT_CONFIG: StateMachineConfig = {
  typingIdleMs: 400,
  sleepAfterMs: 60_000,
  shortAnimMs: 600
}

export interface MachineSnapshot {
  state: PetState
  /** underlying state under a short overlay (click/pet) */
  baseState: PetState
  lastActivityAt: number
  lastKeyAt: number
  shortAnimEndsAt: number | null
  typingPaw: 'left' | 'right'
}

/**
 * Priority (high → low): pet / click > typing > sleep > idle
 * Short anims finish then return to current base.
 */
export class PetStateMachine {
  private cfg: StateMachineConfig
  private snap: MachineSnapshot

  constructor(cfg: Partial<StateMachineConfig> = {}, now = Date.now()) {
    this.cfg = { ...DEFAULT_CONFIG, ...cfg }
    this.snap = {
      state: 'idle',
      baseState: 'idle',
      lastActivityAt: now,
      lastKeyAt: 0,
      shortAnimEndsAt: null,
      typingPaw: 'left'
    }
  }

  get snapshot(): Readonly<MachineSnapshot> {
    return this.snap
  }

  get state(): PetState {
    return this.snap.state
  }

  dispatch(ev: PetEvent): MachineSnapshot {
    const now = ev.now ?? Date.now()

    switch (ev.type) {
      case 'key-down':
        this.noteActivity(now)
        this.snap.lastKeyAt = now
        this.snap.typingPaw = this.snap.typingPaw === 'left' ? 'right' : 'left'
        this.enterBase('typing', now)
        break
      case 'key-up':
        this.noteActivity(now)
        break
      case 'mouse-move':
        this.noteActivity(now)
        if (this.snap.baseState === 'sleep' || this.snap.state === 'sleep') {
          this.enterBase('idle', now)
        }
        break
      case 'mouse-down-global':
        this.noteActivity(now)
        this.startShort('click', now)
        break
      case 'pet-click':
        this.noteActivity(now)
        this.startShort('pet', now)
        break
      case 'short-anim-done':
        this.snap.shortAnimEndsAt = null
        this.snap.state = this.snap.baseState
        break
      case 'tick':
        this.onTick(now)
        break
    }

    return this.snapshot as MachineSnapshot
  }

  private noteActivity(now: number): void {
    this.snap.lastActivityAt = now
  }

  private enterBase(base: PetState, now: number): void {
    if (base === 'sleep') {
      this.snap.baseState = 'sleep'
      if (!this.isShort(this.snap.state)) this.snap.state = 'sleep'
      return
    }
    this.snap.baseState = base
    if (!this.isShort(this.snap.state)) {
      this.snap.state = base
    }
    void now
  }

  private startShort(kind: 'click' | 'pet', now: number): void {
    // Wake from sleep
    if (this.snap.baseState === 'sleep') {
      this.snap.baseState = 'idle'
    }
    this.snap.state = kind
    this.snap.shortAnimEndsAt = now + this.cfg.shortAnimMs
  }

  private isShort(s: PetState): boolean {
    return s === 'click' || s === 'pet'
  }

  private onTick(now: number): void {
    if (
      this.snap.shortAnimEndsAt != null &&
      now >= this.snap.shortAnimEndsAt
    ) {
      this.snap.shortAnimEndsAt = null
      this.snap.state = this.snap.baseState
    }

    if (this.snap.baseState === 'typing') {
      if (now - this.snap.lastKeyAt >= this.cfg.typingIdleMs) {
        this.enterBase('idle', now)
      }
    }

    if (
      this.snap.baseState !== 'sleep' &&
      !this.isShort(this.snap.state) &&
      now - this.snap.lastActivityAt >= this.cfg.sleepAfterMs
    ) {
      this.enterBase('sleep', now)
    }
  }
}
