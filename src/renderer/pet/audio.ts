/** Lightweight synthesized SFX — no external files required; optional WAV override. */

export class PetAudio {
  private muted = false
  private ctx: AudioContext | null = null

  setMuted(muted: boolean): void {
    this.muted = muted
  }

  get isMuted(): boolean {
    return this.muted
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AC()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  playKey(): void {
    const ctx = this.ensureCtx()
    if (!ctx) return
    this.beep(ctx, 780 + Math.random() * 80, 0.035, 0.08)
  }

  playClick(): void {
    const ctx = this.ensureCtx()
    if (!ctx) return
    this.beep(ctx, 420, 0.05, 0.12)
  }

  playPet(): void {
    const ctx = this.ensureCtx()
    if (!ctx) return
    this.beep(ctx, 620, 0.06, 0.1)
    setTimeout(() => this.beep(ctx, 820, 0.04, 0.08), 80)
  }

  private beep(
    ctx: AudioContext,
    freq: number,
    duration: number,
    gainValue: number
  ): void {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(gainValue, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration + 0.02)
  }
}
