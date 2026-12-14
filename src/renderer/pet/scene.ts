import type { PetState, MachineSnapshot } from './stateMachine'

export interface EyeLook {
  /** -1..1 relative */
  x: number
  y: number
}

/**
 * Layered half-body typewriter scene for 菲菲.
 * Drawn with Canvas 2D (SVG-like vectors) so assets are self-contained and replaceable.
 * Live2D backend can swap this module later without changing the state machine.
 */
export class PetScene {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private look: EyeLook = { x: 0, y: 0 }
  private blinkT = 0
  private earTwitch = 0
  private time = 0
  private pawPhase: 'left' | 'right' | 'none' = 'none'
  private pawLift = 0

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d context unavailable')
    this.ctx = ctx
    this.resize()
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = 320
    const h = 280
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  setLookFromScreen(pointerX: number, pointerY: number, winX: number, winY: number): void {
    const cx = winX + 160
    const cy = winY + 110
    const dx = (pointerX - cx) / 400
    const dy = (pointerY - cy) / 300
    this.look.x = Math.max(-1, Math.min(1, dx))
    this.look.y = Math.max(-1, Math.min(1, dy))
  }

  setPaw(paw: 'left' | 'right' | 'none'): void {
    this.pawPhase = paw
    if (paw !== 'none') this.pawLift = 1
  }

  /** Hit-test head area in local canvas coords */
  isHeadHit(localX: number, localY: number): boolean {
    const dx = localX - 160
    const dy = localY - 100
    return dx * dx + dy * dy < 70 * 70
  }

  render(snap: MachineSnapshot, dt: number): void {
    this.time += dt
    this.blinkT += dt
    if (this.pawLift > 0) this.pawLift = Math.max(0, this.pawLift - dt * 4)
    if (this.earTwitch > 0) this.earTwitch = Math.max(0, this.earTwitch - dt * 3)

    const state = snap.state
    if (state === 'pet') this.earTwitch = Math.max(this.earTwitch, 0.9)
    if (state === 'typing') {
      this.pawPhase = snap.typingPaw
      this.pawLift = Math.max(this.pawLift, 0.85)
    }

    const ctx = this.ctx
    ctx.clearRect(0, 0, 320, 280)

    // soft ground shadow
    ctx.fillStyle = 'rgba(40, 28, 18, 0.18)'
    ctx.beginPath()
    ctx.ellipse(160, 262, 92, 10, 0, 0, Math.PI * 2)
    ctx.fill()

    this.drawKeyboard(ctx)
    this.drawBody(ctx, state)
    this.drawHead(ctx, state)
    this.drawEars(ctx, state)
    this.drawEyes(ctx, state)
    this.drawPaws(ctx, state)
  }

  private drawKeyboard(ctx: CanvasRenderingContext2D): void {
    const x = 48
    const y = 208
    const w = 224
    const h = 48
    // case
    roundRect(ctx, x, y, w, h, 8)
    ctx.fillStyle = '#2a2e36'
    ctx.fill()
    // keys grid
    const colors = ['#f4f1ea', '#c8e7f0', '#f2c6d8', '#d5d0f5', '#c8edd8']
    const cols = 10
    const rows = 3
    const pad = 6
    const kw = (w - pad * 2) / cols - 2
    const kh = (h - pad * 2) / rows - 2
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const kx = x + pad + c * (kw + 2)
        const ky = y + pad + r * (kh + 2)
        roundRect(ctx, kx, ky, kw, kh, 2)
        ctx.fillStyle = colors[(c + r) % colors.length]
        ctx.fill()
      }
    }
    // glow line
    ctx.strokeStyle = 'rgba(100, 180, 255, 0.35)'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6)
  }

  private drawBody(ctx: CanvasRenderingContext2D, state: PetState): void {
    const droop = state === 'sleep' ? 8 : 0
    ctx.save()
    ctx.translate(0, droop)

    // fluffy chest / neck ruff
    ctx.fillStyle = '#c49a6c'
    ctx.beginPath()
    ctx.ellipse(160, 175, 78, 58, 0, 0, Math.PI * 2)
    ctx.fill()

    // darker tabby patches
    ctx.fillStyle = '#8b5a2b'
    ctx.beginPath()
    ctx.ellipse(120, 170, 28, 36, -0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(200, 168, 26, 34, 0.25, 0, Math.PI * 2)
    ctx.fill()

    // lighter belly fluff
    ctx.fillStyle = '#e8d3b0'
    ctx.beginPath()
    ctx.ellipse(160, 188, 36, 28, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }

  private drawHead(ctx: CanvasRenderingContext2D, state: PetState): void {
    const droop = state === 'sleep' ? 10 : state === 'pet' ? 2 : 0
    ctx.save()
    ctx.translate(160, 108 + droop)

    // head
    ctx.fillStyle = '#c9a074'
    ctx.beginPath()
    ctx.ellipse(0, 0, 62, 54, 0, 0, Math.PI * 2)
    ctx.fill()

    // M mark
    ctx.strokeStyle = '#5c3a1e'
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-18, -28)
    ctx.lineTo(-10, -14)
    ctx.lineTo(0, -26)
    ctx.lineTo(10, -14)
    ctx.lineTo(18, -28)
    ctx.stroke()

    // cheek stripes
    ctx.strokeStyle = '#7a4a24'
    ctx.lineWidth = 2.2
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * 28, -4)
      ctx.lineTo(side * 48, -2)
      ctx.moveTo(side * 28, 8)
      ctx.lineTo(side * 46, 12)
      ctx.stroke()
    }

    // muzzle
    ctx.fillStyle = '#f0e2c8'
    ctx.beginPath()
    ctx.ellipse(0, 18, 22, 16, 0, 0, Math.PI * 2)
    ctx.fill()

    // nose
    ctx.fillStyle = '#e89aa8'
    ctx.beginPath()
    ctx.moveTo(0, 10)
    ctx.lineTo(-5, 16)
    ctx.lineTo(5, 16)
    ctx.closePath()
    ctx.fill()

    // mouth
    ctx.strokeStyle = '#8a5a4a'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    if (state === 'pet') {
      ctx.arc(0, 20, 6, 0.1, Math.PI - 0.1)
    } else if (state === 'sleep') {
      ctx.moveTo(-4, 22)
      ctx.quadraticCurveTo(0, 24, 4, 22)
    } else {
      ctx.moveTo(0, 16)
      ctx.lineTo(0, 22)
      ctx.moveTo(0, 22)
      ctx.quadraticCurveTo(-6, 26, -10, 22)
      ctx.moveTo(0, 22)
      ctx.quadraticCurveTo(6, 26, 10, 22)
    }
    ctx.stroke()

    // whiskers
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 1.2
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * 18, 16)
      ctx.quadraticCurveTo(side * 40, 12, side * 58, 14)
      ctx.moveTo(side * 18, 20)
      ctx.quadraticCurveTo(side * 42, 22, side * 58, 26)
      ctx.stroke()
    }

    ctx.restore()
  }

  private drawEars(ctx: CanvasRenderingContext2D, state: PetState): void {
    const droop = state === 'sleep' ? 10 : 0
    const twitch = state === 'pet' || this.earTwitch > 0 ? this.earTwitch * 12 : 0
    ctx.save()
    ctx.translate(0, droop)

    const drawEar = (cx: number, cy: number, flip: number, rot: number): void => {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate((rot + flip * twitch * 0.02) * flip)
      ctx.scale(flip, 1)
      ctx.fillStyle = '#b88858'
      ctx.beginPath()
      ctx.moveTo(0, 18)
      ctx.lineTo(-22, -28)
      ctx.lineTo(18, -10)
      ctx.closePath()
      ctx.fill()
      // inner
      ctx.fillStyle = '#f0c4b0'
      ctx.beginPath()
      ctx.moveTo(0, 10)
      ctx.lineTo(-12, -16)
      ctx.lineTo(10, -4)
      ctx.closePath()
      ctx.fill()
      // tuft
      ctx.strokeStyle = '#e8d8c0'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(-18, -24)
      ctx.lineTo(-26, -36)
      ctx.stroke()
      ctx.restore()
    }

    drawEar(112, 62, -1, -0.15)
    drawEar(208, 62, 1, -0.15)
    ctx.restore()
  }

  private drawEyes(ctx: CanvasRenderingContext2D, state: PetState): void {
    const droop = state === 'sleep' ? 10 : 0
    const blinkCycle = this.blinkT % 4.2
    const blinking = blinkCycle > 4.0
    const closed =
      state === 'sleep' ||
      (state === 'pet' && this.earTwitch > 0.3) ||
      blinking ||
      state === 'click'

    const lx = this.look.x * 5
    const ly = this.look.y * 3

    const drawEye = (cx: number, cy: number): void => {
      ctx.save()
      ctx.translate(cx, cy + droop)
      if (closed) {
        ctx.strokeStyle = '#5c3a1e'
        ctx.lineWidth = 2.5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(-10, 0)
        ctx.quadraticCurveTo(0, 4, 10, 0)
        ctx.stroke()
        // eyeliner flick
        ctx.beginPath()
        ctx.moveTo(10, 0)
        ctx.quadraticCurveTo(14, -2, 16, -4)
        ctx.stroke()
      } else {
        // white
        ctx.fillStyle = '#fff8ee'
        ctx.beginPath()
        ctx.ellipse(0, 0, 13, 14, 0, 0, Math.PI * 2)
        ctx.fill()
        // iris
        ctx.fillStyle = '#e8a020'
        ctx.beginPath()
        ctx.ellipse(lx, ly, 8, 9, 0, 0, Math.PI * 2)
        ctx.fill()
        // pupil
        ctx.fillStyle = '#2a1810'
        ctx.beginPath()
        ctx.ellipse(lx, ly, 3.2, 5.5, 0, 0, Math.PI * 2)
        ctx.fill()
        // highlight
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.beginPath()
        ctx.arc(lx - 2.5, ly - 3, 2.2, 0, Math.PI * 2)
        ctx.fill()
        // dark eyeliner
        ctx.strokeStyle = '#3a2414'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(0, 0, 13, 14, 0, Math.PI * 1.05, Math.PI * 1.95)
        ctx.stroke()
      }
      ctx.restore()
    }

    drawEye(138, 102)
    drawEye(182, 102)

    // zzz when sleeping
    if (state === 'sleep') {
      ctx.fillStyle = 'rgba(90, 70, 50, 0.55)'
      ctx.font = '16px "Segoe UI", sans-serif'
      const bob = Math.sin(this.time * 2) * 2
      ctx.fillText('z', 220, 70 + bob)
      ctx.font = '12px "Segoe UI", sans-serif'
      ctx.fillText('z', 232, 58 + bob)
    }
  }

  private drawPaws(ctx: CanvasRenderingContext2D, state: PetState): void {
    const leftLift =
      state === 'typing' && this.pawPhase === 'left' ? 14 * this.pawLift : 0
    const rightLift =
      state === 'typing' && this.pawPhase === 'right' ? 14 * this.pawLift : 0

    const drawPaw = (cx: number, cy: number, lift: number): void => {
      ctx.save()
      ctx.translate(cx, cy - lift)
      ctx.fillStyle = '#6b4423'
      ctx.beginPath()
      ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2)
      ctx.fill()
      // toe beans hint
      ctx.fillStyle = '#e8a0a8'
      ctx.beginPath()
      ctx.ellipse(-8, 2, 4, 3, 0, 0, Math.PI * 2)
      ctx.ellipse(0, 4, 4.5, 3.2, 0, 0, Math.PI * 2)
      ctx.ellipse(8, 2, 4, 3, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    drawPaw(118, 214, leftLift)
    drawPaw(202, 214, rightLift)
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
