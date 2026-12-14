import { describe, it, expect } from 'vitest'
import { PetStateMachine } from '../src/renderer/pet/stateMachine'

describe('PetStateMachine', () => {
  it('enters typing on key-down and returns to idle after typingIdleMs', () => {
    const t0 = 1_000_000
    const m = new PetStateMachine({ typingIdleMs: 400, sleepAfterMs: 60_000 }, t0)
    m.dispatch({ type: 'key-down', now: t0 })
    expect(m.state).toBe('typing')
    m.dispatch({ type: 'tick', now: t0 + 399 })
    expect(m.state).toBe('typing')
    m.dispatch({ type: 'tick', now: t0 + 401 })
    expect(m.state).toBe('idle')
  })

  it('alternates typing paw', () => {
    const m = new PetStateMachine({}, 1000)
    m.dispatch({ type: 'key-down', now: 1000 })
    const first = m.snapshot.typingPaw
    m.dispatch({ type: 'key-down', now: 1010 })
    expect(m.snapshot.typingPaw).not.toBe(first)
  })

  it('pet/click overrides typing then restores base', () => {
    const t0 = 5000
    const m = new PetStateMachine({ shortAnimMs: 200, typingIdleMs: 400 }, t0)
    m.dispatch({ type: 'key-down', now: t0 })
    expect(m.state).toBe('typing')
    m.dispatch({ type: 'pet-click', now: t0 + 10 })
    expect(m.state).toBe('pet')
    // short ends before typing idle expires → back to typing
    m.dispatch({ type: 'tick', now: t0 + 10 + 201 })
    expect(m.state).toBe('typing')
  })

  it('sleeps after idle timeout and wakes on activity', () => {
    const t0 = 10_000
    const m = new PetStateMachine({ sleepAfterMs: 60_000 }, t0)
    m.dispatch({ type: 'tick', now: t0 + 60_000 })
    expect(m.state).toBe('sleep')
    m.dispatch({ type: 'mouse-move', now: t0 + 60_100 })
    expect(m.state).toBe('idle')
  })

  it('global click starts short click anim', () => {
    const t0 = 2000
    const m = new PetStateMachine({ shortAnimMs: 600 }, t0)
    m.dispatch({ type: 'mouse-down-global', now: t0 })
    expect(m.state).toBe('click')
    m.dispatch({ type: 'tick', now: t0 + 700 })
    expect(m.state).toBe('idle')
  })
})
